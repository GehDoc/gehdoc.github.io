import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const DEFAULT_OWNER = "GehDoc";
const DEFAULT_REPOS = ["svg-to-video", "quick-tripper"];
const HISTORY_PATH = "data/history.json";
const INDEX_PATH = "index.html";
const SITEMAP_PATH = "sitemap.xml";
const MODELS_ENDPOINT = "https://models.github.ai/inference/chat/completions";
const DEFAULT_MODEL = "openai/gpt-4o-mini";

const BOT_LOGINS = new Set(["dependabot[bot]", "renovate[bot]", "github-actions[bot]"]);
const NOISE_TITLE_RE = /^(build|chore)\(deps(-dev)?\)|^bump\s/i;

/**
 * @typedef {Object} ReleaseActivity
 * @property {string} version
 * @property {string} title
 * @property {string} url
 * @property {string} publishedAt
 * @property {string} notes
 */

/**
 * @typedef {Object} PullRequestActivity
 * @property {number} number
 * @property {string} title
 * @property {string} mergedAt
 * @property {string} notes
 */

/**
 * @typedef {Object} CommitActivity
 * @property {string} message
 * @property {string | undefined} date
 */

/**
 * @typedef {Object} RepoActivity
 * @property {string} repo
 * @property {string} latestDate
 * @property {ReleaseActivity[]} releases
 * @property {PullRequestActivity[]} pullRequests
 * @property {CommitActivity[]} commits
 */

/**
 * @typedef {Object} HistoryReleaseLink
 * @property {string} version
 * @property {string} title
 * @property {string} url
 */

/**
 * @typedef {Object} HistoryProjectEntry
 * @property {string} repo
 * @property {string} summary
 * @property {HistoryReleaseLink[]} releases
 */

/**
 * @typedef {Object} HistoryEntry
 * @property {string} week
 * @property {string} date
 * @property {string} punchline
 * @property {HistoryProjectEntry[]} projects
 */

/**
 * Compute ISO-8601 week string (YYYY-Www) for a given Date in UTC.
 * @param {Date} date
 * @returns {string}
 */
export function toIsoWeek(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/**
 * Convert an ISO-8601 week string (YYYY-Www) into UTC start/end Date bounds.
 * @param {string} weekStr
 * @returns {{ start: Date, end: Date }}
 */
export function isoWeekBounds(weekStr) {
  const match = weekStr.match(/^(\d{4})-W(0[1-9]|[1-4]\d|5[0-3])$/);
  if (!match) {
    throw new Error(`Invalid ISO week "${weekStr}". Expected format YYYY-Www (e.g. 2026-W50).`);
  }
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const week1Monday = new Date(jan4);
  week1Monday.setUTCDate(jan4.getUTCDate() - (jan4Day - 1));

  const start = new Date(week1Monday);
  start.setUTCDate(week1Monday.getUTCDate() + (week - 1) * 7);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 7);
  end.setUTCMilliseconds(-1);

  return { start, end };
}

/**
 * Parse CLI flags and environment defaults.
 * @param {string[]} argv
 * @param {NodeJS.ProcessEnv} [env]
 * @param {Date} [nowDate]
 * @returns {{ week: string, repos: string[], dryRun: boolean }}
 */
export function parseOptions(argv, env = process.env, nowDate = new Date()) {
  let week = (env.HISTORY_WEEK || "").trim();
  let reposRaw = (env.HISTORY_REPOS || "").trim();
  let previousWeek = false;
  let dryRun = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--week" && argv[i + 1]) {
      week = argv[++i].trim();
    } else if (arg === "--repos" && argv[i + 1]) {
      reposRaw = argv[++i].trim();
    } else if (arg === "--previous-week") {
      previousWeek = true;
    } else if (arg === "--dry-run") {
      dryRun = true;
    }
  }

  if (!week) {
    const targetDate = new Date(nowDate.getTime());
    if (previousWeek) {
      targetDate.setUTCDate(targetDate.getUTCDate() - 7);
    }
    week = toIsoWeek(targetDate);
  }

  const repos = (reposRaw ? reposRaw.split(",") : DEFAULT_REPOS)
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => (entry.includes("/") ? entry : `${DEFAULT_OWNER}/${entry}`));

  if (repos.length === 0) {
    throw new Error("At least one repository must be specified.");
  }

  return { week, repos, dryRun };
}

/**
 * Perform an authenticated GitHub REST API GET request.
 * @param {string} url
 * @param {string} token
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<any>}
 */
export async function githubGet(url, token, fetchImpl = fetch) {
  /** @type {Record<string, string>} */
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "gehdoc-portfolio-history-updater",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const res = await fetchImpl(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}: ${await res.text()}`);
  }
  return res.json();
}

/**
 * Check whether an ISO timestamp falls within inclusive UTC bounds.
 * @param {string | null | undefined} isoString
 * @param {Date} start
 * @param {Date} end
 * @returns {boolean}
 */
export function inRange(isoString, start, end) {
  if (!isoString) return false;
  const ts = Date.parse(isoString);
  return ts >= start.getTime() && ts <= end.getTime();
}

/**
 * Normalize line endings and truncate long text cleanly.
 * @param {string | null | undefined} value
 * @param {number} maxChars
 * @returns {string}
 */
export function truncateText(value, maxChars) {
  const normalized = (value || "").replace(/\r\n/g, "\n").trim();
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars - 1)}…`;
}

/**
 * Strip redundant leading tag prefixes from release titles.
 * @param {string | null | undefined} name
 * @param {string | null | undefined} tag
 * @returns {string}
 */
export function cleanReleaseTitle(name, tag) {
  const raw = (name || tag || "").trim();
  const bareTag = (tag || "").replace(/^v/i, "");
  return (
    raw.replace(new RegExp(`^v?${bareTag.replace(/\./g, "\\.")}\\s*[-:—]\\s*`, "i"), "").trim() ||
    raw
  );
}

/**
 * Collect rich per-repo releases, merged PRs, and fallback commits within a week.
 * Returns null if the repo had no meaningful activity that week.
 * @param {string} fullRepo
 * @param {{ start: Date, end: Date }} bounds
 * @param {string} token
 * @param {typeof fetch} [fetchImpl]
 * @returns {Promise<RepoActivity | null>}
 */
export async function collectRepoActivity(fullRepo, bounds, token, fetchImpl = fetch) {
  const { start, end } = bounds;
  const repoShort = fullRepo.split("/")[1];
  const baseUrl = `https://api.github.com/repos/${fullRepo}`;

  /** @type {[any[], any[]]} */
  const [releasesRaw, pullsRaw] = await Promise.all([
    githubGet(`${baseUrl}/releases?per_page=20`, token, fetchImpl),
    githubGet(
      `${baseUrl}/pulls?state=closed&sort=updated&direction=desc&per_page=50`,
      token,
      fetchImpl
    ),
  ]);

  /** @type {ReleaseActivity[]} */
  const releases = releasesRaw
    .filter((r) => !r.draft && inRange(r.published_at, start, end))
    .map((r) => ({
      version: String(r.tag_name),
      title: cleanReleaseTitle(r.name, r.tag_name),
      url: String(r.html_url),
      publishedAt: String(r.published_at),
      notes: truncateText(r.body, 1600),
    }));

  /** @type {PullRequestActivity[]} */
  const pullRequests = pullsRaw
    .filter((pr) => {
      if (!inRange(pr.merged_at, start, end)) return false;
      const login = pr.user?.login || "";
      if (BOT_LOGINS.has(login)) return false;
      if (NOISE_TITLE_RE.test(pr.title || "")) return false;
      return true;
    })
    .map((pr) => ({
      number: Number(pr.number),
      title: String(pr.title),
      mergedAt: String(pr.merged_at),
      notes: truncateText(pr.body, 500),
    }));

  /** @type {CommitActivity[]} */
  let commits = [];
  if (releases.length === 0 && pullRequests.length === 0) {
    /** @type {any[]} */
    const commitsRaw = await githubGet(
      `${baseUrl}/commits?since=${encodeURIComponent(start.toISOString())}&until=${encodeURIComponent(end.toISOString())}&per_page=30`,
      token,
      fetchImpl
    );
    commits = commitsRaw
      .filter((c) => {
        const login = c.author?.login || "";
        const message = c.commit?.message?.split("\n")[0] || "";
        if (BOT_LOGINS.has(login)) return false;
        if (/^Merge pull request #/i.test(message)) return false;
        if (NOISE_TITLE_RE.test(message)) return false;
        return Boolean(message);
      })
      .map((c) => ({
        message: truncateText(c.commit?.message, 300),
        date: c.commit?.author?.date || c.commit?.committer?.date,
      }));
  }

  if (releases.length === 0 && pullRequests.length === 0 && commits.length === 0) {
    return null;
  }

  const dates = [
    ...releases.map((r) => r.publishedAt),
    ...pullRequests.map((p) => p.mergedAt),
    ...commits.map((c) => c.date),
  ].filter(/** @returns {value is string} */ (value) => Boolean(value));

  const latestDate = (dates.sort().pop() || start.toISOString()).slice(0, 10);

  return {
    repo: repoShort,
    latestDate,
    releases,
    pullRequests,
    commits,
  };
}

/**
 * Build a deterministic summary when GitHub Models is unavailable.
 * @param {RepoActivity[]} repoActivities
 * @returns {{ punchline: string, projects: HistoryProjectEntry[] }}
 */
export function buildFallbackSummary(repoActivities) {
  const lead = repoActivities[0];
  const punchline =
    lead.releases.length > 0
      ? `${lead.repo} ${lead.releases[0].version}: ${lead.releases[0].title}`
      : lead.pullRequests.length > 0
        ? `${lead.repo}: ${lead.pullRequests[0].title}`
        : `${lead.repo}: ${lead.commits[0].message.split("\n")[0]}`;

  const projects = repoActivities.map((item) => {
    /** @type {string[]} */
    const parts = [];
    if (item.releases.length > 0) {
      parts.push(`Shipped ${item.releases.map((r) => `${r.version} (${r.title})`).join(", ")}.`);
    } else if (item.pullRequests.length > 0) {
      parts.push(
        `Merged ${item.pullRequests
          .slice(0, 3)
          .map((p) => p.title)
          .join("; ")}.`
      );
    } else {
      parts.push(
        `Updated repository with: ${item.commits
          .slice(0, 3)
          .map((c) => c.message.split("\n")[0])
          .join("; ")}.`
      );
    }

    return {
      repo: item.repo,
      summary: parts.join(" "),
      releases: item.releases.map(({ version, title, url }) => ({ version, title, url })),
    };
  });

  return {
    punchline: punchline.slice(0, 115),
    projects,
  };
}

/**
 * Generate an AI punchline and 2-3 sentence per-project summaries via GitHub Models.
 * @param {string} week
 * @param {RepoActivity[]} repoActivities
 * @param {string} token
 * @param {{ fetchImpl?: typeof fetch, model?: string }} [options]
 * @returns {Promise<{ punchline: string, projects: HistoryProjectEntry[] }>}
 */
export async function summarizeWithModels(week, repoActivities, token, options = {}) {
  if (!token) {
    console.log("No GITHUB_TOKEN/GITHUB_MODELS_TOKEN found; using deterministic fallback.");
    return buildFallbackSummary(repoActivities);
  }

  const fetchImpl = options.fetchImpl || fetch;
  const model = options.model || process.env.GITHUB_MODELS_MODEL || DEFAULT_MODEL;
  const activeRepos = repoActivities.map((r) => r.repo);
  const promptPayload = repoActivities.map((r) => ({
    repo: r.repo,
    releases: r.releases.map(({ version, title, notes }) => ({ version, title, notes })),
    pullRequests: r.pullRequests.map(({ number, title, notes }) => ({ number, title, notes })),
    commits: r.commits.map(({ message }) => message),
  }));

  const prompt = [
    `Write a weekly engineering digest for ISO week ${week} across active repositories: ${activeRepos.join(", ")}.`,
    "Return ONLY valid JSON matching:",
    '{ "punchline": "string (1 sharp, high-impact sentence for the most important change across the week, max 115 chars)", "projects": [{ "repo": "exact-repo-name", "summary": "2 to 3 crisp sentences synthesizing the actual technical changes, user impact, and direction based on the release notes and PR descriptions." }] }',
    "Rules:",
    "- Only include repositories present in the input.",
    "- Do NOT just list or copy release titles; synthesize the substance from release notes and PR descriptions.",
    "- Keep punchline specific and punchy (no generic filler).",
    "",
    "Input:",
    JSON.stringify(promptPayload, null, 2),
  ].join("\n");

  try {
    const res = await fetchImpl(MODELS_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({
        model,
        temperature: 0.25,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "You write sharp, authentic software release summaries for a senior engineer's portfolio in strict JSON.",
          },
          { role: "user", content: prompt },
        ],
      }),
    });

    if (!res.ok) {
      throw new Error(`Models API ${res.status}: ${await res.text()}`);
    }

    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content;
    const parsed = JSON.parse(raw);

    if (typeof parsed?.punchline !== "string" || !Array.isArray(parsed?.projects)) {
      throw new Error("Models API returned unexpected JSON structure.");
    }

    /** @type {Map<string, string>} */
    const summaryByRepo = new Map(
      parsed.projects
        .filter(
          (/** @type {any} */ p) => typeof p?.repo === "string" && typeof p?.summary === "string"
        )
        .map((/** @type {{ repo: string, summary: string }} */ p) => [
          p.repo.trim(),
          p.summary.trim(),
        ])
    );

    const fallback = buildFallbackSummary(repoActivities);
    const projects = repoActivities.map((item, idx) => ({
      repo: item.repo,
      summary: summaryByRepo.get(item.repo) || fallback.projects[idx].summary,
      releases: item.releases.map(({ version, title, url }) => ({ version, title, url })),
    }));

    return {
      punchline: parsed.punchline.trim().slice(0, 120) || fallback.punchline,
      projects,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`GitHub Models fallback (${message})`);
    return buildFallbackSummary(repoActivities);
  }
}

/**
 * Escape HTML special characters for safe interpolation.
 * @param {string} value
 * @returns {string}
 */
export function escapeHtml(value) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Format YYYY-MM-DD into short English display date (UTC).
 * @param {string} isoDate
 * @returns {string}
 */
export function formatDisplayDate(isoDate) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Replace the What's New snapshot block in index.html.
 * @param {string} html
 * @param {HistoryEntry} latestEntry
 * @returns {string}
 */
export function replaceWhatsNewBlock(html, latestEntry) {
  const startMarker = "<!-- whats-new:start -->";
  const endMarker = "<!-- whats-new:end -->";
  const pattern = new RegExp(`${startMarker}[\\s\\S]*?${endMarker}`);

  if (!pattern.test(html)) {
    throw new Error(`Missing ${startMarker} / ${endMarker} markers in ${INDEX_PATH}`);
  }

  const displayDate = formatDisplayDate(latestEntry.date);
  const replacement = [
    startMarker,
    `        <div class="whats-new-content">`,
    `          <div class="whats-new-meta">`,
    `            <h2 id="whats-new-heading" class="whats-new-label">What's New</h2>`,
    `            <time class="whats-new-date" datetime="${escapeHtml(latestEntry.date)}">${escapeHtml(displayDate)} · ${escapeHtml(latestEntry.week)}</time>`,
    `          </div>`,
    `          <p class="whats-new-punchline">${escapeHtml(latestEntry.punchline)}</p>`,
    `        </div>`,
    `        ${endMarker}`,
  ].join("\n");

  return html.replace(pattern, replacement);
}

/**
 * Update index.html with the newest history entry.
 * @param {HistoryEntry} latestEntry
 */
async function updateIndexHtml(latestEntry) {
  const html = await readFile(INDEX_PATH, "utf8");
  await writeFile(INDEX_PATH, replaceWhatsNewBlock(html, latestEntry), "utf8");
}

/**
 * Update homepage <lastmod> inside sitemap.xml.
 * @param {string} todayIso
 */
async function updateSitemapDate(todayIso) {
  if (!existsSync(SITEMAP_PATH)) return;
  const xml = await readFile(SITEMAP_PATH, "utf8");
  const updated = xml.replace(
    /(<loc>https:\/\/gehdoc\.github\.io\/<\/loc>\s*<lastmod>)\d{4}-\d{2}-\d{2}(<\/lastmod>)/,
    `$1${todayIso}$2`
  );
  await writeFile(SITEMAP_PATH, updated, "utf8");
}

/**
 * CLI entry point for generating/backfilling a weekly history entry.
 */
export async function main() {
  const { week, repos, dryRun } = parseOptions(process.argv.slice(2));
  const bounds = isoWeekBounds(week);
  const token =
    process.env.GITHUB_MODELS_TOKEN || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || "";

  console.log(
    `Collecting activity for ${week} (${bounds.start.toISOString().slice(0, 10)}..${bounds.end.toISOString().slice(0, 10)})`
  );
  console.log(`Repositories: ${repos.join(", ")}`);

  const results = await Promise.all(repos.map((repo) => collectRepoActivity(repo, bounds, token)));
  const activeRepos = results.filter(
    /** @returns {value is RepoActivity} */ (value) => value !== null
  );

  if (activeRepos.length === 0) {
    console.log(`No meaningful activity found for ${week}; skipping update.`);
    return;
  }

  const summary = await summarizeWithModels(week, activeRepos, token);
  const latestDate =
    activeRepos
      .map((r) => r.latestDate)
      .sort()
      .pop() || bounds.start.toISOString().slice(0, 10);

  /** @type {HistoryEntry} */
  const newEntry = {
    week,
    date: latestDate,
    punchline: summary.punchline,
    projects: summary.projects,
  };

  /** @type {{ repos?: string[], entries?: HistoryEntry[] }} */
  let history = { repos: repos.map((r) => r.split("/")[1]), entries: [] };
  if (existsSync(HISTORY_PATH)) {
    history = JSON.parse(await readFile(HISTORY_PATH, "utf8"));
  }

  const remaining = (history.entries || []).filter((entry) => entry.week !== week);
  const entries = [newEntry, ...remaining].sort((a, b) => b.week.localeCompare(a.week));
  const nextHistory = {
    repos: repos.map((r) => r.split("/")[1]),
    entries,
  };

  if (dryRun) {
    console.log("Dry run result:", JSON.stringify(newEntry, null, 2));
    return;
  }

  await mkdir(path.dirname(HISTORY_PATH), { recursive: true });
  await writeFile(HISTORY_PATH, `${JSON.stringify(nextHistory, null, 2)}\n`, "utf8");
  await updateIndexHtml(entries[0]);
  await updateSitemapDate(new Date().toISOString().slice(0, 10));

  console.log(`Updated ${HISTORY_PATH}, ${INDEX_PATH}, and ${SITEMAP_PATH} for ${week}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
