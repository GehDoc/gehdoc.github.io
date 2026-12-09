import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";

/** @type {string[]} */
const errors = [];

/**
 * Validate JSON-LD structured data blocks inside index.html.
 */
async function validateHtmlJsonLd() {
  const html = await readFile("index.html", "utf8");
  const jsonLdPattern = /<script\s+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi;
  const matches = [...html.matchAll(jsonLdPattern)];

  if (matches.length === 0) {
    errors.push('index.html: expected at least one <script type="application/ld+json"> block');
    return;
  }

  for (const [index, match] of matches.entries()) {
    try {
      const parsed = JSON.parse(match[1]);
      if (!parsed["@context"]) {
        errors.push(`index.html: JSON-LD block #${index + 1} is missing "@context"`);
      }
      if (!parsed["@type"] && !Array.isArray(parsed["@graph"])) {
        errors.push(`index.html: JSON-LD block #${index + 1} needs "@type" or "@graph"`);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`index.html: invalid JSON-LD block #${index + 1}: ${message}`);
    }
  }
}

/**
 * Validate sitemap.xml structure, URLs, and lastmod ISO dates.
 */
async function validateSitemap() {
  if (!existsSync("sitemap.xml")) {
    errors.push("sitemap.xml: file is missing");
    return;
  }

  const xml = await readFile("sitemap.xml", "utf8");
  if (!xml.includes("<urlset") || !xml.includes("</urlset>")) {
    errors.push("sitemap.xml: missing <urlset> root element");
    return;
  }

  const urls = [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)];
  if (urls.length === 0) {
    errors.push("sitemap.xml: expected at least one <url> entry");
    return;
  }

  for (const [index, entry] of urls.entries()) {
    const body = entry[1];
    const locMatch = body.match(/<loc>\s*(.*?)\s*<\/loc>/);
    if (!locMatch) {
      errors.push(`sitemap.xml: <url> #${index + 1} is missing <loc>`);
    } else {
      try {
        const parsedUrl = new URL(locMatch[1]);
        if (parsedUrl.protocol !== "https:") {
          errors.push(`sitemap.xml: <loc> #${index + 1} must use https:// (${locMatch[1]})`);
        }
      } catch {
        errors.push(`sitemap.xml: <loc> #${index + 1} is not a valid URL (${locMatch[1]})`);
      }
    }

    const lastmodMatch = body.match(/<lastmod>\s*(.*?)\s*<\/lastmod>/);
    if (lastmodMatch && !/^\d{4}-\d{2}-\d{2}$/.test(lastmodMatch[1])) {
      errors.push(`sitemap.xml: <lastmod> #${index + 1} must be YYYY-MM-DD (${lastmodMatch[1]})`);
    }
  }
}

/**
 * Verify Google Search Console verification file remains unmodified.
 */
async function validateSiteVerification() {
  const filename = "googleccacb5bf30ac42a1.html";
  if (!existsSync(filename)) {
    errors.push(`${filename}: verification file is missing`);
    return;
  }
  const content = await readFile(filename, "utf8");
  const expected = `google-site-verification: ${filename}`;
  if (content.trim() !== expected) {
    errors.push(`${filename}: unexpected content (must stay "${expected}")`);
  }
}

/**
 * Validate data/history.json structure, weeks, dates, and URLs.
 */
async function validateHistory() {
  const filename = "data/history.json";
  if (!existsSync(filename)) {
    errors.push(`${filename}: file is missing`);
    return;
  }

  /** @type {any} */
  let parsed;
  try {
    parsed = JSON.parse(await readFile(filename, "utf8"));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    errors.push(`${filename}: invalid JSON (${message})`);
    return;
  }

  if (!Array.isArray(parsed.entries) || parsed.entries.length === 0) {
    errors.push(`${filename}: expected non-empty "entries" array`);
    return;
  }

  const seenWeeks = new Set();
  for (const [index, entry] of parsed.entries.entries()) {
    if (!/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(entry.week || "")) {
      errors.push(`${filename}: entry #${index + 1} has invalid ISO week (${entry.week})`);
    } else if (seenWeeks.has(entry.week)) {
      errors.push(`${filename}: duplicate week (${entry.week})`);
    } else {
      seenWeeks.add(entry.week);
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(entry.date || "")) {
      errors.push(`${filename}: entry #${index + 1} must have YYYY-MM-DD date (${entry.date})`);
    }

    if (typeof entry.punchline !== "string" || entry.punchline.trim().length === 0) {
      errors.push(`${filename}: entry #${index + 1} is missing non-empty punchline`);
    }

    if (!Array.isArray(entry.projects) || entry.projects.length === 0) {
      errors.push(`${filename}: entry #${index + 1} must have at least one active project`);
    } else {
      for (const [pIndex, project] of entry.projects.entries()) {
        if (typeof project.repo !== "string" || !project.repo.trim()) {
          errors.push(`${filename}: entry #${index + 1} project #${pIndex + 1} missing repo`);
        }
        if (typeof project.summary !== "string" || !project.summary.trim()) {
          errors.push(`${filename}: entry #${index + 1} project #${pIndex + 1} missing summary`);
        }
        if (!Array.isArray(project.releases)) {
          errors.push(
            `${filename}: entry #${index + 1} project #${pIndex + 1} must have a releases array`
          );
        } else {
          for (const [rIndex, rel] of project.releases.entries()) {
            if (typeof rel.version !== "string" || !rel.version.trim()) {
              errors.push(
                `${filename}: entry #${index + 1} project #${pIndex + 1} release #${rIndex + 1} missing version`
              );
            }
            if (typeof rel.title !== "string" || !rel.title.trim()) {
              errors.push(
                `${filename}: entry #${index + 1} project #${pIndex + 1} release #${rIndex + 1} missing title`
              );
            }
            try {
              const url = new URL(rel.url);
              if (url.protocol !== "https:") {
                errors.push(
                  `${filename}: entry #${index + 1} project #${pIndex + 1} release #${rIndex + 1} must use https://`
                );
              }
            } catch {
              errors.push(
                `${filename}: entry #${index + 1} project #${pIndex + 1} release #${rIndex + 1} has invalid url`
              );
            }
          }
        }
      }
    }
  }
}

await Promise.all([
  validateHtmlJsonLd(),
  validateSitemap(),
  validateSiteVerification(),
  validateHistory(),
]);

if (errors.length > 0) {
  console.error("Site validation failed:");
  for (const error of errors) {
    console.error(` - ${error}`);
  }
  process.exit(1);
}

console.log("Site validation passed (JSON-LD, sitemap.xml, history.json, verification file).");
