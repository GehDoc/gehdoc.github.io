import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  toIsoWeek,
  isoWeekBounds,
  parseOptions,
  cleanReleaseTitle,
  truncateText,
  collectRepoActivity,
  summarizeWithModels,
  escapeHtml,
  replaceWhatsNewBlock,
} from "../scripts/update-history.mjs";

describe("ISO week helpers", () => {
  it("computes ISO week strings across dates", () => {
    assert.equal(toIsoWeek(new Date("2026-12-07T12:00:00Z")), "2026-W50");
    assert.equal(toIsoWeek(new Date("2026-12-06T23:59:59Z")), "2026-W49");
    assert.equal(toIsoWeek(new Date("2026-01-01T00:00:00Z")), "2026-W01");
  });

  it("computes Monday..Sunday UTC bounds for an ISO week", () => {
    const bounds = isoWeekBounds("2026-W50");
    assert.equal(bounds.start.toISOString(), "2026-12-07T00:00:00.000Z");
    assert.equal(bounds.end.toISOString(), "2026-12-13T23:59:59.999Z");
  });

  it("rejects malformed ISO week strings", () => {
    assert.throws(() => isoWeekBounds("2026-W99"), /Invalid ISO week/);
    assert.throws(() => isoWeekBounds("2026-12-07"), /Invalid ISO week/);
  });
});

describe("parseOptions", () => {
  it("defaults to current week and default repos", () => {
    const opts = parseOptions([], {}, new Date("2026-12-08T10:00:00Z"));
    assert.equal(opts.week, "2026-W50");
    assert.deepEqual(opts.repos, ["GehDoc/svg-to-video", "GehDoc/quick-tripper"]);
    assert.equal(opts.dryRun, false);
  });

  it("supports --previous-week, --week, --repos, and --dry-run", () => {
    const prev = parseOptions(["--previous-week"], {}, new Date("2026-12-08T10:00:00Z"));
    assert.equal(prev.week, "2026-W49");

    const custom = parseOptions([
      "--week",
      "2026-W47",
      "--repos",
      "svg-to-video, OtherOrg/demo",
      "--dry-run",
    ]);
    assert.equal(custom.week, "2026-W47");
    assert.deepEqual(custom.repos, ["GehDoc/svg-to-video", "OtherOrg/demo"]);
    assert.equal(custom.dryRun, true);
  });
});

describe("string & HTML helpers", () => {
  it("cleans version prefixes from release titles", () => {
    assert.equal(cleanReleaseTitle("0.47.0 - Lottie Support", "v0.47.0"), "Lottie Support");
    assert.equal(cleanReleaseTitle("v0.47.0: Lottie Support", "v0.47.0"), "Lottie Support");
  });

  it("truncates long strings and escapes HTML safely", () => {
    assert.equal(truncateText("hello\r\nworld", 20), "hello\nworld");
    assert.equal(truncateText("abcdef", 4), "abc…");
    assert.equal(escapeHtml('<a & "b">'), "&lt;a &amp; &quot;b&quot;&gt;");
  });

  it("replaces the What's New marker block with escaped content", () => {
    const sample = "<section><!-- whats-new:start -->old<!-- whats-new:end --></section>";
    const updated = replaceWhatsNewBlock(sample, {
      week: "2026-W50",
      date: "2026-12-07",
      punchline: "SVG & Lottie <ready>",
      projects: [],
    });
    assert.match(updated, /Dec 7, 2026 · 2026-W50/);
    assert.match(updated, /SVG &amp; Lottie &lt;ready&gt;/);
  });
});

describe("collectRepoActivity", () => {
  it("filters out bot PRs/dependency bumps and keeps releases + feature PRs", async () => {
    const bounds = isoWeekBounds("2026-W50");
    /** @type {typeof fetch} */
    const mockFetch = async (url) => {
      const target = String(url);
      if (target.includes("/releases")) {
        return new Response(
          JSON.stringify([
            {
              tag_name: "v0.47.0",
              name: "0.47.0 - Lottie Support",
              html_url: "https://github.com/GehDoc/svg-to-video/releases/tag/v0.47.0",
              published_at: "2026-12-07T22:00:00Z",
              draft: false,
              body: "Added Lottie conversion.",
            },
            {
              tag_name: "v0.48.0-draft",
              name: "Draft",
              html_url: "https://github.com/GehDoc/svg-to-video/releases/tag/draft",
              published_at: "2026-12-08T00:00:00Z",
              draft: true,
              body: "Ignore",
            },
          ]),
          { status: 200 }
        );
      }
      return new Response(
        JSON.stringify([
          {
            number: 300,
            title: "feat: support Lottie",
            merged_at: "2026-12-07T21:00:00Z",
            user: { login: "GehDoc" },
            body: "Full Lottie support.",
          },
          {
            number: 299,
            title: "build(deps): bump foo",
            merged_at: "2026-12-07T12:00:00Z",
            user: { login: "dependabot[bot]" },
            body: "",
          },
        ]),
        { status: 200 }
      );
    };

    const result = await collectRepoActivity("GehDoc/svg-to-video", bounds, "", mockFetch);
    assert.ok(result);
    if (!result) throw new Error("Expected activity result");
    assert.equal(result.repo, "svg-to-video");
    assert.equal(result.releases.length, 1);
    assert.equal(result.releases[0].title, "Lottie Support");
    assert.equal(result.pullRequests.length, 1);
    assert.equal(result.pullRequests[0].number, 300);
  });

  it("returns null when no activity occurred in the week", async () => {
    const bounds = isoWeekBounds("2026-W50");
    /** @type {typeof fetch} */
    const mockFetch = async () => new Response(JSON.stringify([]), { status: 200 });
    const result = await collectRepoActivity("GehDoc/quick-tripper", bounds, "", mockFetch);
    assert.equal(result, null);
  });
});

describe("summarizeWithModels", () => {
  const sampleActivity = [
    {
      repo: "svg-to-video",
      latestDate: "2026-12-07",
      releases: [
        {
          version: "v0.47.0",
          title: "Lottie Support",
          url: "https://github.com/GehDoc/svg-to-video/releases/tag/v0.47.0",
          publishedAt: "2026-12-07T22:00:00Z",
          notes: "Added Lottie (.json) rendering across Web Studio, CLI, and MCP.",
        },
      ],
      pullRequests: [],
      commits: [],
    },
  ];

  it("uses GitHub Models response and attaches verified release links", async () => {
    /** @type {typeof fetch} */
    const mockFetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  punchline: "SVG to Video adds native Lottie (.json) conversion.",
                  projects: [
                    {
                      repo: "svg-to-video",
                      summary:
                        "Introduced end-to-end Lottie (.json) support across Web Studio, CLI, and MCP.",
                    },
                  ],
                }),
              },
            },
          ],
        }),
        { status: 200 }
      );

    const digest = await summarizeWithModels("2026-W50", sampleActivity, "token", {
      fetchImpl: mockFetch,
    });
    assert.equal(digest.punchline, "SVG to Video adds native Lottie (.json) conversion.");
    assert.equal(digest.projects.length, 1);
    assert.equal(digest.projects[0].releases[0].version, "v0.47.0");
  });

  it("falls back cleanly when GitHub Models errors", async () => {
    /** @type {typeof fetch} */
    const mockFetch = async () => new Response("rate limited", { status: 429 });
    const digest = await summarizeWithModels("2026-W50", sampleActivity, "token", {
      fetchImpl: mockFetch,
    });
    assert.match(digest.punchline, /v0\.47\.0/);
    assert.equal(digest.projects[0].repo, "svg-to-video");
  });
});
