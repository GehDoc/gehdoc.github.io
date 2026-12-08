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

await Promise.all([validateHtmlJsonLd(), validateSitemap(), validateSiteVerification()]);

if (errors.length > 0) {
  console.error("Site validation failed:");
  for (const error of errors) {
    console.error(` - ${error}`);
  }
  process.exit(1);
}

console.log("Site validation passed (JSON-LD, sitemap.xml, verification file).");
