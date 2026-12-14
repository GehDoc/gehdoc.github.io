import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

/** @type {string[]} */
const errors = [];

const SITE_ORIGIN = "https://gehdoc.github.io";
const EXTERNAL_SUBPATHS = ["/svg-to-video/", "/quick-tripper/"];

/**
 * Resolve a root-local or same-origin gehdoc.github.io asset URL to a repository-relative path.
 * Returns null for external URLs or cross-repository subpaths.
 * @param {string} rawUrl
 * @returns {string | null}
 */
function toLocalAssetPath(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!trimmed || /^(?:data|blob|mailto|tel|javascript):/i.test(trimmed)) return null;

  /** @param {string} pathname */
  const normalizeRel = (pathname) => {
    const withSlash = pathname.startsWith("/") ? pathname : `/${pathname}`;
    if (EXTERNAL_SUBPATHS.some((prefix) => withSlash.startsWith(prefix))) return null;
    const clean = withSlash.replace(/^\/+/, "");
    return clean || null;
  };

  if (!/^[a-z][a-z0-9+.-]*:/i.test(trimmed)) {
    const clean = trimmed.split("?")[0].split("#")[0].replace(/^\.\//, "");
    return normalizeRel(clean);
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.origin !== SITE_ORIGIN) return null;
    return normalizeRel(parsed.pathname);
  } catch {
    return null;
  }
}

/**
 * Assert that a local asset referenced by HTML or JSON-LD exists on disk.
 * @param {string} rawUrl
 * @param {string} context
 */
function assertLocalAssetExists(rawUrl, context) {
  const localPath = toLocalAssetPath(rawUrl);
  if (!localPath) return;
  const resolved = path.resolve(process.cwd(), localPath);
  if (!resolved.startsWith(process.cwd() + path.sep) || !existsSync(resolved)) {
    errors.push(`${context}: referenced local asset does not exist (${localPath})`);
  }
}

/**
 * Recursively collect declared `@id`s, `@id` references, and image URLs inside a JSON-LD value.
 * @param {unknown} value
 * @param {Set<string>} declaredIds
 * @param {string[]} refs
 * @param {string[]} assetUrls
 */
function collectJsonLdDetails(value, declaredIds, refs, assetUrls) {
  if (Array.isArray(value)) {
    for (const item of value) collectJsonLdDetails(item, declaredIds, refs, assetUrls);
    return;
  }
  if (!value || typeof value !== "object") return;

  const record = /** @type {Record<string, unknown>} */ (value);
  const keys = Object.keys(record);
  if (keys.length === 1 && keys[0] === "@id" && typeof record["@id"] === "string") {
    refs.push(record["@id"]);
    return;
  }

  if (typeof record["@id"] === "string") {
    declaredIds.add(record["@id"]);
  }

  for (const field of ["url", "contentUrl", "thumbnailUrl"]) {
    const fieldVal = record[field];
    if (typeof fieldVal === "string" && /\.(png|jpe?g|webp|ico|svg)$/i.test(fieldVal)) {
      assetUrls.push(fieldVal);
    }
  }

  for (const [key, nested] of Object.entries(record)) {
    if (key !== "@id") {
      collectJsonLdDetails(nested, declaredIds, refs, assetUrls);
    }
  }
}

/**
 * Validate JSON-LD structured data blocks, `@graph` `@id` references, and local image assets.
 * @param {string} html
 */
function validateHtmlJsonLd(html) {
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

      if (Array.isArray(parsed["@graph"])) {
        /** @type {Set<string>} */
        const declaredIds = new Set();
        /** @type {string[]} */
        const refs = [];
        /** @type {string[]} */
        const assetUrls = [];

        collectJsonLdDetails(parsed["@graph"], declaredIds, refs, assetUrls);

        for (const ref of refs) {
          if (!declaredIds.has(ref)) {
            errors.push(`index.html: JSON-LD @graph reference "${ref}" has no matching @id node`);
          }
        }
        for (const url of assetUrls) {
          assertLocalAssetExists(url, "index.html (JSON-LD)");
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      errors.push(`index.html: invalid JSON-LD block #${index + 1}: ${message}`);
    }
  }
}

/**
 * Validate essential SEO meta tags and same-origin icon/image asset paths inside index.html.
 * @param {string} html
 */
function validateHtmlMetaAndAssets(html) {
  const titleMatch = html.match(/<title>\s*([^<]+?)\s*<\/title>/i);
  if (!titleMatch || !titleMatch[1].trim()) {
    errors.push("index.html: missing non-empty <title>");
  }

  if (!/<link\s[^>]*rel="canonical"[^>]*href="https:\/\/gehdoc\.github\.io\/"/i.test(html)) {
    errors.push("index.html: missing canonical link to https://gehdoc.github.io/");
  }

  const hrefPatterns = [
    /<link\s[^>]*rel="(?:icon|apple-touch-icon)"[^>]*href="([^"]+)"/gi,
    /<img\s[^>]*src="([^"]+)"/gi,
    /<source\s[^>]*srcset="([^"]+)"/gi,
    /<meta\s[^>]*property="og:image"[^>]*content="([^"]+)"/gi,
    /<meta\s[^>]*name="twitter:image"[^>]*content="([^"]+)"/gi,
  ];

  for (const pattern of hrefPatterns) {
    for (const match of html.matchAll(pattern)) {
      const value = match[1].split(",")[0].trim().split(/\s+/)[0];
      assertLocalAssetExists(value, "index.html");
    }
  }
}

/**
 * Validate robots.txt exists and does not block storybook URLs that rely on meta noindex.
 */
async function validateRobotsTxt() {
  if (!existsSync("robots.txt")) {
    errors.push("robots.txt: file is missing");
    return;
  }

  const content = await readFile("robots.txt", "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (/^disallow:\s*\/svg-to-video\/storybook/i.test(trimmed)) {
      errors.push(`robots.txt: must not disallow storybook (${trimmed})`);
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

const indexHtml = await readFile("index.html", "utf8");
validateHtmlJsonLd(indexHtml);
validateHtmlMetaAndAssets(indexHtml);

await Promise.all([validateRobotsTxt(), validateSitemap(), validateSiteVerification()]);

if (errors.length > 0) {
  console.error("Site validation failed:");
  for (const error of errors) {
    console.error(` - ${error}`);
  }
  process.exit(1);
}

console.log(
  "Site validation passed (JSON-LD, local assets, robots.txt, sitemap.xml, verification file)."
);
