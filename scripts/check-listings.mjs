#!/usr/bin/env node
/**
 * Monthly deterministic listing website liveness checker for Find A Dumpster.
 *
 *   bun run listings:check                  check live D1 if CLOUDFLARE_API_TOKEN is set, else seed/*.sql
 *   bun run listings:check -- --limit 10    fast smoke check of the first 10 listings
 *   bun run listings:check -- --d1          force querying live D1 (dumpsterlocal)
 *   bun run listings:check -- --files       force reading seed/*.sql repo files
 *
 * Never mutates D1 or repo files. Writes only hard-dead signals (DNS ENOTFOUND/NXDOMAIN,
 * hard HTTP 404/410, or obvious parked/for-sale domain markers) to REVIEW_FILE when set.
 * Bot-block HTTP 403s and transient network/5xx errors are logged in stdout/summary only.
 */
import { spawnSync } from "node:child_process";
import { lookup as defaultDnsLookup } from "node:dns/promises";
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, "..");

export const SITE_NAME = "Find A Dumpster";
export const D1_DATABASE_NAME = "dumpsterlocal";
export const D1_LISTINGS_SQL =
  "SELECT id, name, slug, website, hq_city, hq_state FROM operators WHERE is_published = 1 AND is_demo = 0 AND website IS NOT NULL AND TRIM(website) != '' ORDER BY slug";

export const USER_AGENT =
  "Mozilla/5.0 (compatible; FindADumpsterListingCheck/1.0; +https://findadumpster.net)";

export const DEFAULT_CONCURRENCY = 8;
export const REQUEST_TIMEOUT_MS = 15_000;
export const RETRY_DELAY_MS = 2_000;
export const MAX_HTML_BYTES = 65_536;

/**
 * Social media and aggregator hosts that routinely block automated bots or require
 * login/WAF challenges. Skipped by automated HTTP checks and noted for manual review.
 */
export const HAND_CHECK_HOSTS = [
  "facebook.com",
  "instagram.com",
  "yelp.com",
  "bbb.org",
  "angi.com",
  "homeadvisor.com",
  "thumbtack.com",
];

/**
 * Obvious parked / for-sale domain markers (matched case-insensitively against
 * final redirected URLs and fetched HTML snippets).
 */
export const PARKED_DOMAIN_MARKERS = [
  { label: "sedoparking", pattern: /\bsedoparking\b/i },
  { label: "hugedomains", pattern: /\bhugedomains\b/i },
  { label: "dan.com", pattern: /(?:^|[^a-z0-9-])dan\.com\b/i },
  { label: "afternic", pattern: /\bafternic\b/i },
  { label: "domain is for sale", pattern: /\bdomain\s+is\s+for\s+sale\b/i },
  { label: "buy this domain", pattern: /\bbuy\s+this\s+domain\b/i },
];

const PLACEHOLDER_HOSTS = new Set(["example.com", "example.org", "example.net", "localhost", "127.0.0.1"]);

export function isPlaceholderHost(hostname) {
  const lower = hostname.toLowerCase();
  return (
    PLACEHOLDER_HOSTS.has(lower) ||
    lower.endsWith(".example") ||
    lower.endsWith(".example.com") ||
    lower.endsWith(".localhost")
  );
}

/** Normalizes and validates an http(s) listing URL, returning null for blanks/placeholders/invalid URLs. */
export function normalizeListingUrl(raw) {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
  if (!parsed.hostname || isPlaceholderHost(parsed.hostname)) return null;
  return parsed.toString();
}

export function isHandCheckHost(url, hosts = HAND_CHECK_HOSTS) {
  let hostname;
  try {
    hostname = new URL(url).hostname.toLowerCase();
  } catch {
    return false;
  }
  return hosts.some((host) => {
    const h = host.toLowerCase();
    return hostname === h || hostname.endsWith(`.${h}`);
  });
}

/** Returns the first matched parked/for-sale marker label, or null if none match. */
export function findParkedMarker(text) {
  if (typeof text !== "string" || !text) return null;
  for (const { label, pattern } of PARKED_DOMAIN_MARKERS) {
    if (pattern.test(text)) return label;
  }
  return null;
}

/** Returns true when HTML (or URL text) contains obvious parked/for-sale domain markers. */
export function isParkedHtml(html) {
  return findParkedMarker(html) !== null;
}

/** Strips `--` SQL line comments while preserving single-quoted string literals. */
function stripSqlLineComments(sql) {
  let out = "";
  let inString = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (inString) {
      out += ch;
      if (ch === "'") {
        if (sql[i + 1] === "'") {
          out += sql[++i];
        } else {
          inString = false;
        }
      }
      continue;
    }
    if (ch === "'") {
      inString = true;
      out += ch;
      continue;
    }
    if (ch === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
      if (i < sql.length) out += "\n";
      continue;
    }
    out += ch;
  }
  return out;
}

function unquoteSqlLiteral(token) {
  const trimmed = token.trim();
  if (!trimmed || /^null$/i.test(trimmed)) return null;
  if (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2) {
    return trimmed.slice(1, -1).replace(/''/g, "'");
  }
  return trimmed;
}

function splitSqlTupleFields(tupleText) {
  const fields = [];
  let current = "";
  let inString = false;
  let depth = 0;

  for (let i = 0; i < tupleText.length; i++) {
    const ch = tupleText[i];
    if (inString) {
      current += ch;
      if (ch === "'") {
        if (tupleText[i + 1] === "'") {
          current += tupleText[++i];
        } else {
          inString = false;
        }
      }
      continue;
    }
    if (ch === "'") {
      inString = true;
      current += ch;
      continue;
    }
    if (ch === "(") {
      depth++;
      current += ch;
      continue;
    }
    if (ch === ")") {
      depth--;
      current += ch;
      continue;
    }
    if (ch === "," && depth === 0) {
      fields.push(unquoteSqlLiteral(current));
      current = "";
      continue;
    }
    current += ch;
  }

  if (current.trim().length > 0 || fields.length > 0) {
    fields.push(unquoteSqlLiteral(current));
  }
  return fields;
}

/** Parses `INSERT [OR IGNORE|OR REPLACE] INTO <table> (cols...) VALUES (...), (...);` rows. */
export function parseSqlInsertRows(sql, tableName) {
  const clean = stripSqlLineComments(sql);
  const headerRe = new RegExp(
    `INSERT\\s+(?:OR\\s+(?:IGNORE|REPLACE)\\s+)?INTO\\s+[\\\`"]?${tableName}[\\\`"]?\\s*\\(([^)]+)\\)\\s*VALUES\\s*`,
    "gi",
  );
  const rows = [];

  for (const match of clean.matchAll(headerRe)) {
    const columns = match[1]
      .split(",")
      .map((c) => c.trim().replace(/^[`"]|[`"]$/g, "").toLowerCase());
    let i = (match.index ?? 0) + match[0].length;

    while (i < clean.length) {
      while (i < clean.length && /[\s,]/.test(clean[i])) i++;
      if (clean[i] !== "(") break;

      const start = i + 1;
      let depth = 1;
      let inString = false;
      i++;

      while (i < clean.length && depth > 0) {
        const ch = clean[i];
        if (inString) {
          if (ch === "'") {
            if (clean[i + 1] === "'") i++;
            else inString = false;
          }
        } else if (ch === "'") {
          inString = true;
        } else if (ch === "(") {
          depth++;
        } else if (ch === ")") {
          depth--;
        }
        i++;
      }

      if (depth !== 0) break;
      const tupleBody = clean.slice(start, i - 1);
      const values = splitSqlTupleFields(tupleBody);
      if (values.length === columns.length) {
        const row = {};
        for (let c = 0; c < columns.length; c++) {
          row[columns[c]] = values[c];
        }
        rows.push(row);
      }

      while (i < clean.length && /\s/.test(clean[i])) i++;
      if (clean[i] === ";") break;
    }
  }

  return rows;
}

/** Converts operator rows (from SQL seed files or D1) into deduplicated, sorted listing targets. */
export function rowsToListings(rows, defaultSource = "d1:operators") {
  /** @type {Map<string, { url: string, name: string, slug: string | null, location: string | null, names: Set<string>, slugs: Set<string>, sources: Set<string> }>} */
  const byUrl = new Map();

  for (const row of rows) {
    if (String(row.is_published ?? "1") === "0") continue;
    if (String(row.is_demo ?? "0") === "1") continue;

    const url = normalizeListingUrl(row.website);
    if (!url) continue;

    const name = String(row.name ?? "").trim() || new URL(url).hostname;
    const slug = row.slug ? String(row.slug).trim() : null;
    const city = row.hq_city ? String(row.hq_city).trim() : "";
    const state = row.hq_state ? String(row.hq_state).trim() : "";
    const location = [city, state].filter(Boolean).join(", ") || null;
    const source = row._source ? String(row._source) : defaultSource;

    if (!byUrl.has(url)) {
      byUrl.set(url, {
        url,
        name,
        slug,
        location,
        names: new Set([name]),
        slugs: new Set(slug ? [slug] : []),
        sources: new Set([source]),
      });
    } else {
      const existing = byUrl.get(url);
      existing.names.add(name);
      if (slug) existing.slugs.add(slug);
      existing.sources.add(source);
    }
  }

  return [...byUrl.values()]
    .sort((a, b) => a.url.localeCompare(b.url))
    .map((item) => ({
      url: item.url,
      name: item.name,
      slug: item.slug,
      location: item.location,
      names: [...item.names].sort(),
      slugs: [...item.slugs].sort(),
      sources: [...item.sources].sort(),
    }));
}

/** Extracts published, non-demo operator website URLs from `seed/*.sql` files. */
export function extractListingUrls(rootDir = ROOT) {
  const seedDir = path.join(rootDir, "seed");
  if (!existsSync(seedDir)) return [];

  const sqlFiles = readdirSync(seedDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();

  const allRows = [];
  for (const file of sqlFiles) {
    const relPath = path.posix.join("seed", file);
    const content = readFileSync(path.join(seedDir, file), "utf8");
    const parsed = parseSqlInsertRows(content, "operators");
    for (const row of parsed) {
      allRows.push({ ...row, _source: relPath });
    }
  }

  return rowsToListings(allRows, "seed");
}

/** Parses `wrangler d1 execute ... --json` stdout into its result rows array. */
export function parseWranglerD1Json(stdout) {
  const start = stdout.indexOf("[");
  if (start === -1) {
    throw new Error("wrangler d1 execute returned unexpected non-JSON output");
  }
  const parsed = JSON.parse(stdout.slice(start));
  if (!Array.isArray(parsed)) {
    throw new Error("wrangler d1 execute JSON payload was not an array");
  }
  return parsed[0]?.results ?? [];
}

function wranglerBin(rootDir) {
  const local = path.join(rootDir, "node_modules", ".bin", "wrangler");
  return existsSync(local) ? local : "wrangler";
}

/** Queries live Cloudflare D1 via `wrangler d1 execute <db> --remote --json --command ...`. */
export function queryD1Listings(rootDir = ROOT, env = process.env) {
  const args = [
    "d1",
    "execute",
    D1_DATABASE_NAME,
    "--remote",
    "--json",
    "--command",
    D1_LISTINGS_SQL,
  ];
  const res = spawnSync(wranglerBin(rootDir), args, {
    cwd: rootDir,
    env,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (res.status !== 0) {
    const detail = `${res.stderr ?? ""}${res.stdout ?? ""}`.trim().slice(0, 1000);
    throw new Error(`wrangler d1 execute ${D1_DATABASE_NAME} --remote failed (exit ${res.status}): ${detail}`);
  }
  const rows = parseWranglerD1Json(res.stdout ?? "");
  return rowsToListings(rows, `d1:${D1_DATABASE_NAME}`);
}

/** Loads listings from live D1 when requested or when CLOUDFLARE_API_TOKEN is configured, falling back to repo seed files. */
export function loadListingUrls({
  rootDir = ROOT,
  forceD1 = false,
  forceFiles = false,
  env = process.env,
  queryD1 = queryD1Listings,
  extractFiles = extractListingUrls,
} = {}) {
  const hasCfToken = Boolean(env?.CLOUDFLARE_API_TOKEN?.trim());
  const shouldTryD1 = !forceFiles && (forceD1 || hasCfToken);

  if (shouldTryD1) {
    try {
      const listings = queryD1(rootDir, env);
      return {
        listings,
        sourceKind: `live D1 (${D1_DATABASE_NAME})`,
        warning: null,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (forceD1) throw err;
      return {
        listings: extractFiles(rootDir),
        sourceKind: "repo seed files (fallback after D1 error)",
        warning: `Live D1 query failed (${msg}); fell back to seed/*.sql.`,
      };
    }
  }

  return {
    listings: extractFiles(rootDir),
    sourceKind: "repo seed files (seed/*.sql)",
    warning: null,
  };
}

function normalizeHost(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

async function readHtmlSnippet(res, maxBytes = MAX_HTML_BYTES) {
  const contentType = res.headers?.get?.("content-type") ?? "";
  if (contentType && !/html|xhtml|text\/plain/i.test(contentType)) {
    await res.body?.cancel?.().catch(() => {});
    return null;
  }

  if (!res.body || typeof res.body.getReader !== "function") {
    if (typeof res.text === "function") {
      const text = await res.text();
      return text.slice(0, maxBytes);
    }
    return null;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: false });
  let text = "";
  let totalBytes = 0;

  try {
    while (totalBytes < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }
  return text.slice(0, maxBytes);
}

function extractErrorDetails(err) {
  const code = err?.cause?.code || err?.code || err?.name || "Error";
  const msg = err?.cause?.message || (err instanceof Error ? err.message : String(err));
  return { code: String(code), message: String(msg) };
}

function isDnsNotFoundError(errorCode, errorMessage) {
  const code = String(errorCode ?? "").toUpperCase();
  const msg = String(errorMessage ?? "");
  return (
    code === "ENOTFOUND" ||
    code === "EAI_NONAME" ||
    code === "NXDOMAIN" ||
    /\b(ENOTFOUND|EAI_NONAME|NXDOMAIN)\b/i.test(msg)
  );
}

/**
 * Polite listing URL probe:
 * - Skips HAND_CHECK_HOSTS immediately.
 * - Tries HEAD first (15s timeout), falling back to GET on 403/404/405/501 (or cross-host redirect on 2xx).
 * - Retries once on transient 429/5xx/network errors.
 * - Verifies DNS ENOTFOUND via node:dns/promises on real network failure so Bun & Node behave identically.
 */
export async function checkListingUrl(
  url,
  fetchImpl = fetch,
  {
    retryDelayMs = RETRY_DELAY_MS,
    timeoutMs = REQUEST_TIMEOUT_MS,
    hosts = HAND_CHECK_HOSTS,
    dnsLookup = fetchImpl === fetch ? defaultDnsLookup : null,
  } = {},
) {
  if (isHandCheckHost(url, hosts)) {
    return {
      handCheck: true,
      method: null,
      httpStatus: null,
      finalUrl: url,
      html: null,
      error: null,
      errorCode: null,
    };
  }

  for (let attempt = 1; ; attempt++) {
    try {
      let method = "HEAD";
      let res = await fetchImpl(url, {
        method: "HEAD",
        redirect: "follow",
        headers: { "user-agent": USER_AGENT },
        signal: AbortSignal.timeout(timeoutMs),
      });
      await res.body?.cancel?.().catch(() => {});

      const headFinalUrl = res.url || url;
      const headStatus = res.status;
      const needsGetFallback =
        headStatus === 403 || headStatus === 404 || headStatus === 405 || headStatus === 501;
      const crossHostRedirect =
        res.ok && normalizeHost(headFinalUrl) && normalizeHost(headFinalUrl) !== normalizeHost(url);

      let html = null;
      if (needsGetFallback || (crossHostRedirect && !findParkedMarker(headFinalUrl))) {
        method = "GET";
        res = await fetchImpl(url, {
          method: "GET",
          redirect: "follow",
          headers: {
            "user-agent": USER_AGENT,
            accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
          },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (res.ok) {
          html = await readHtmlSnippet(res);
        } else {
          await res.body?.cancel?.().catch(() => {});
        }
      }

      const finalUrl = res.url || headFinalUrl;
      const retriable = res.status === 429 || res.status >= 500;
      if (retriable && attempt === 1) {
        await new Promise((r) => setTimeout(r, retryDelayMs));
        continue;
      }

      return {
        handCheck: false,
        method,
        httpStatus: res.status,
        finalUrl,
        html,
        error: res.ok ? null : `HTTP ${res.status}`,
        errorCode: null,
      };
    } catch (err) {
      if (attempt === 1) {
        await new Promise((r) => setTimeout(r, retryDelayMs));
        continue;
      }

      let { code, message } = extractErrorDetails(err);
      if (!isDnsNotFoundError(code, message) && typeof dnsLookup === "function") {
        try {
          await dnsLookup(new URL(url).hostname);
        } catch (dnsErr) {
          const dnsDetails = extractErrorDetails(dnsErr);
          if (isDnsNotFoundError(dnsDetails.code, dnsDetails.message)) {
            code = "ENOTFOUND";
            message = `DNS lookup ENOTFOUND for ${new URL(url).hostname}`;
          }
        }
      }

      return {
        handCheck: false,
        method: null,
        httpStatus: null,
        finalUrl: url,
        html: null,
        error: code !== "Error" && !message.includes(code) ? `${code}: ${message}` : message,
        errorCode: code,
      };
    }
  }
}

/**
 * Classifies one listing probe.
 * Flags ONLY hard-dead signals (`dead` or `parked`) for human review:
 * - DNS ENOTFOUND / NXDOMAIN -> dead (flag: true)
 * - HTTP 404 or 410          -> dead (flag: true)
 * - Parked/for-sale marker   -> parked (flag: true)
 * - HTTP 403                 -> blocked (flag: false, logged only)
 * - HAND_CHECK_HOSTS         -> hand-check (flag: false, logged only)
 * - HTTP 2xx/3xx             -> ok (flag: false)
 * - 429/5xx/timeouts/etc.    -> error (flag: false, logged only)
 */
export function classifyListingCheck(probe) {
  if (probe?.handCheck) {
    return {
      status: "hand-check",
      flag: false,
      reason: "bot-walled/social host (manual check)",
    };
  }

  if (isDnsNotFoundError(probe?.errorCode, probe?.error)) {
    return {
      status: "dead",
      flag: true,
      reason: "DNS not found (ENOTFOUND)",
    };
  }

  if (probe?.httpStatus === 404 || probe?.httpStatus === 410) {
    return {
      status: "dead",
      flag: true,
      reason: `HTTP ${probe.httpStatus}`,
    };
  }

  const parkedMarker = findParkedMarker(probe?.finalUrl) || findParkedMarker(probe?.html);
  if (parkedMarker) {
    return {
      status: "parked",
      flag: true,
      reason: `parked/for-sale domain (${parkedMarker})`,
    };
  }

  if (probe?.httpStatus === 403) {
    return {
      status: "blocked",
      flag: false,
      reason: "HTTP 403 (bot-blocked)",
    };
  }

  if (typeof probe?.httpStatus === "number" && probe.httpStatus >= 200 && probe.httpStatus < 400) {
    return {
      status: "ok",
      flag: false,
      reason: `HTTP ${probe.httpStatus}`,
    };
  }

  return {
    status: "error",
    flag: false,
    reason: probe?.error || (probe?.httpStatus ? `HTTP ${probe.httpStatus}` : "unknown error"),
  };
}

/** Formats flagged dead/parked listings for REVIEW_FILE / GitHub Issue body. Returns "" if none flagged. */
export function formatReviewMarkdown(
  flaggedItems,
  { checkedOn, totalChecked, sourceKind = "repo seed files", siteName = SITE_NAME } = {},
) {
  if (!flaggedItems || flaggedItems.length === 0) return "";

  const sorted = [...flaggedItems].sort((a, b) =>
    (a.name || a.url).localeCompare(b.name || b.url) || a.url.localeCompare(b.url),
  );

  const lines = [
    `The monthly ${siteName} listing website check (${checkedOn}) flagged **${sorted.length}** of ${totalChecked} checked listings from ${sourceKind}.`,
    "",
    "Nothing was changed automatically in D1 or repo files. Verify each website below and update or unpublish the listing if the business has closed or moved domains:",
    "",
  ];

  for (const item of sorted) {
    const label = item.name || item.slug || item.url;
    const meta = [item.slug ? `\`${item.slug}\`` : null, item.location || null].filter(Boolean).join(" · ");
    const sources = item.sources?.length ? ` (${item.sources.map((s) => `\`${s}\``).join(", ")})` : "";
    lines.push(
      `- **${label}**${meta ? ` (${meta})` : ""} — \`${item.status}\` (${item.reason}): ${item.url}${sources}`,
    );
  }

  lines.push("");
  return lines.join("\n");
}

export function parseCliArgs(argv) {
  let limit = null;
  let concurrency = DEFAULT_CONCURRENCY;
  let forceD1 = false;
  let forceFiles = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--d1") {
      forceD1 = true;
    } else if (arg === "--files") {
      forceFiles = true;
    } else if (arg === "--limit" && argv[i + 1]) {
      const parsed = Number.parseInt(argv[++i], 10);
      if (Number.isFinite(parsed) && parsed > 0) limit = parsed;
    } else if (arg.startsWith("--limit=")) {
      const parsed = Number.parseInt(arg.slice("--limit=".length), 10);
      if (Number.isFinite(parsed) && parsed > 0) limit = parsed;
    } else if (arg === "--concurrency" && argv[i + 1]) {
      const parsed = Number.parseInt(argv[++i], 10);
      if (Number.isFinite(parsed) && parsed > 0) concurrency = parsed;
    } else if (arg.startsWith("--concurrency=")) {
      const parsed = Number.parseInt(arg.slice("--concurrency=".length), 10);
      if (Number.isFinite(parsed) && parsed > 0) concurrency = parsed;
    }
  }

  return { limit, concurrency, forceD1, forceFiles };
}

export async function runWithConcurrency(items, concurrency, fn) {
  const results = new Array(items.length);
  let nextIdx = 0;

  async function worker() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await fn(items[idx], idx);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, worker));
  return results;
}

async function main() {
  const { limit, concurrency, forceD1, forceFiles } = parseCliArgs(process.argv.slice(2));
  const today = new Date().toISOString().slice(0, 10);

  const { listings: allListings, sourceKind, warning } = loadListingUrls({
    rootDir: ROOT,
    forceD1,
    forceFiles,
  });
  const listings = limit ? allListings.slice(0, limit) : allListings;

  const probes = await runWithConcurrency(listings, concurrency, (item) => checkListingUrl(item.url));

  const counts = {
    ok: 0,
    "hand-check": 0,
    blocked: 0,
    dead: 0,
    parked: 0,
    error: 0,
  };
  const flagged = [];
  const detailLines = [];

  listings.forEach((item, i) => {
    const classification = classifyListingCheck(probes[i]);
    counts[classification.status]++;

    if (classification.flag) {
      flagged.push({
        ...item,
        status: classification.status,
        reason: classification.reason,
      });
    }

    if (classification.status !== "ok") {
      detailLines.push(
        `- ${classification.status.padEnd(10)} ${item.name} — ${item.url} (${classification.reason})`,
      );
    }
  });

  const summaryLines = [
    `Checked ${listings.length} of ${allListings.length} ${SITE_NAME} listing websites from ${sourceKind}.`,
    `Summary: ${counts.ok} ok, ${counts["hand-check"]} hand-check, ${counts.blocked} blocked, ${counts.dead} dead, ${counts.parked} parked, ${counts.error} transient/other errors.`,
  ];
  if (warning) summaryLines.push(`Note: ${warning}`);
  if (detailLines.length > 0) {
    summaryLines.push("", ...detailLines);
  }

  const reviewMarkdown = formatReviewMarkdown(flagged, {
    checkedOn: today,
    totalChecked: listings.length,
    sourceKind,
    siteName: SITE_NAME,
  });

  console.log(summaryLines.join("\n"));
  if (reviewMarkdown) {
    console.log(`\nFlagged for review:\n${reviewMarkdown}`);
  }

  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Listing Website Check (${today})\n\n${summaryLines.join("\n")}\n`);
  }

  if (process.env.REVIEW_FILE) {
    writeFileSync(process.env.REVIEW_FILE, reviewMarkdown);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
