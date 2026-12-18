#!/usr/bin/env bun
/**
 * Submit canonical site URLs to IndexNow (https://api.indexnow.org/indexnow).
 *
 * Usage:
 *   bun run indexnow:submit                         # Verify key file & submit live /sitemap.xml
 *   bun run indexnow:submit --dry-run               # Print URLs without posting
 *   bun run indexnow:submit /guides/dumpster-size-guide /about
 *   bun run indexnow:submit --urls "/about,/sizes"
 *   bun run indexnow:submit --git-diff HEAD~1..HEAD --wait-for-key 180
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  buildKeyLocation,
  extractSitemapUrls,
  mapChangedFilesToPaths,
  normalizeIndexNowKey,
  normalizeIndexNowUrls,
  submitIndexNow,
} from '../src/lib/indexnow';
import { getAllServiceSpecs } from '../src/lib/services';
import { getAllSizeSpecs } from '../src/lib/sizes';

type CliOptions = {
  siteUrl: string;
  key: string | null;
  sitemapUrl: string | null;
  explicitUrls: string[];
  gitDiff: string | null;
  dryRun: boolean;
  skipKeyCheck: boolean;
  waitForKeySeconds: number;
};

function readWranglerDefaults(): { siteUrl: string; key: string | null } {
  try {
    const wranglerPath = join(import.meta.dir, '..', 'wrangler.jsonc');
    const raw = readFileSync(wranglerPath, 'utf8');
    const siteMatch = raw.match(/"PUBLIC_SITE_URL"\s*:\s*"([^"]+)"/);
    const keyMatch = raw.match(/"INDEXNOW_KEY"\s*:\s*"([^"]+)"/);
    return {
      siteUrl: siteMatch?.[1] ?? 'https://findadumpster.net',
      key: keyMatch?.[1] ?? null,
    };
  } catch {
    return { siteUrl: 'https://findadumpster.net', key: null };
  }
}

function parseArgs(argv: string[]): CliOptions {
  const defaults = readWranglerDefaults();
  let siteUrl = process.env.PUBLIC_SITE_URL || defaults.siteUrl;
  let key: string | null = process.env.INDEXNOW_KEY || defaults.key;
  let sitemapUrl: string | null = null;
  const explicitUrls: string[] = [];
  let gitDiff: string | null = null;
  let dryRun = false;
  let skipKeyCheck = false;
  let waitForKeySeconds = 0;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--skip-key-check') {
      skipKeyCheck = true;
    } else if (arg === '--site' && argv[i + 1]) {
      siteUrl = argv[++i];
    } else if (arg === '--key' && argv[i + 1]) {
      key = argv[++i];
    } else if (arg === '--sitemap' && argv[i + 1]) {
      sitemapUrl = argv[++i];
    } else if (arg === '--git-diff' && argv[i + 1]) {
      gitDiff = argv[++i];
    } else if (arg === '--wait-for-key' && argv[i + 1]) {
      waitForKeySeconds = Math.max(0, Number(argv[++i]) || 0);
    } else if (arg === '--urls' && argv[i + 1]) {
      const raw = argv[++i];
      for (const item of raw.split(/[\r\n,]+/)) {
        if (item.trim()) explicitUrls.push(item.trim());
      }
    } else if (arg === '-h' || arg === '--help') {
      console.log(`Usage: bun run scripts/submit-indexnow.ts [options] [url-or-path...]

Options:
  --site <url>              Canonical site base URL (default from wrangler.jsonc)
  --key <key>               IndexNow key (default from INDEXNOW_KEY or wrangler.jsonc)
  --sitemap <url>           Sitemap XML URL (default <site>/sitemap.xml)
  --urls <list>             Comma/newline-separated URLs or relative paths
  --git-diff <base..head>   Only submit URLs affected by changed files in git diff
  --wait-for-key <seconds>  Poll <site>/<key>.txt until live (useful post-deploy)
  --skip-key-check          Do not verify live /<key>.txt before submitting
  --dry-run                 Resolve and print URLs without sending to IndexNow`);
      process.exit(0);
    } else if (!arg.startsWith('-')) {
      explicitUrls.push(arg);
    } else {
      console.error(`Unknown option: ${arg}`);
      process.exit(1);
    }
  }

  return {
    siteUrl: siteUrl.replace(/\/$/, ''),
    key: normalizeIndexNowKey(key),
    sitemapUrl,
    explicitUrls,
    gitDiff,
    dryRun,
    skipKeyCheck,
    waitForKeySeconds,
  };
}

async function fetchSitemapUrls(sitemapUrl: string): Promise<string[]> {
  const res = await fetch(sitemapUrl, {
    headers: { 'User-Agent': 'FindADumpster-IndexNow/1.0' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch sitemap ${sitemapUrl}: HTTP ${res.status}`);
  }
  const xml = await res.text();
  return extractSitemapUrls(xml);
}

async function verifyLiveKeyFile(
  keyLocation: string,
  expectedKey: string,
  waitSeconds: number,
): Promise<void> {
  const deadline = Date.now() + waitSeconds * 1000;
  let attempt = 0;

  while (true) {
    attempt++;
    try {
      const res = await fetch(keyLocation, {
        redirect: 'manual',
        headers: { 'User-Agent': 'FindADumpster-IndexNow/1.0' },
      });
      if (res.status === 200) {
        const body = (await res.text()).trim();
        if (body === expectedKey) {
          console.log(`Verified live key file: ${keyLocation}`);
          return;
        }
        throw new Error(
          `Key file at ${keyLocation} returned unexpected contents (${body.slice(0, 64)})`,
        );
      }
      throw new Error(`Key file ${keyLocation} returned HTTP ${res.status}`);
    } catch (err) {
      if (Date.now() >= deadline) {
        throw err instanceof Error ? err : new Error(String(err));
      }
      console.log(
        `Waiting for live key file (attempt ${attempt}): ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      await new Promise((r) => setTimeout(r, 5_000));
    }
  }
}

function getChangedFiles(diffSpec: string): string[] {
  const zeroSha = /^0+\.\./;
  const range = zeroSha.test(diffSpec) ? 'HEAD~1..HEAD' : diffSpec;
  try {
    const out = execFileSync('git', ['diff', '--name-only', range], {
      encoding: 'utf8',
    });
    return out
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  } catch {
    const out = execFileSync('git', ['show', '--pretty=', '--name-only', 'HEAD'], {
      encoding: 'utf8',
    });
    return out
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.key) {
    console.error('Error: INDEXNOW_KEY is missing or invalid.');
    process.exit(1);
  }

  const keyLocation = buildKeyLocation(opts.siteUrl, opts.key);
  const sitemapUrl = opts.sitemapUrl ?? `${opts.siteUrl}/sitemap.xml`;
  let rawUrls: string[] = [];

  if (opts.explicitUrls.length > 0) {
    rawUrls = opts.explicitUrls;
  } else if (opts.gitDiff) {
    const changed = getChangedFiles(opts.gitDiff);
    const mapped = mapChangedFilesToPaths(changed);
    if (mapped.includeFullSitemap) {
      console.log('Broad content/schema change detected — loading full sitemap.');
      rawUrls = await fetchSitemapUrls(sitemapUrl);
    } else {
      const set = new Set<string>(mapped.paths);
      if (mapped.includeAllSizes) {
        for (const s of getAllSizeSpecs()) set.add(`/sizes/${s.slug}`);
      }
      if (mapped.includeAllServices) {
        for (const svc of getAllServiceSpecs()) set.add(`/services/${svc.slug}`);
      }
      rawUrls = [...set];
      if (rawUrls.length === 0) {
        console.log('No public content URLs changed in git diff; skipping IndexNow submission.');
        return;
      }
    }
  } else {
    console.log(`Fetching sitemap: ${sitemapUrl}`);
    rawUrls = await fetchSitemapUrls(sitemapUrl);
  }

  const urls = normalizeIndexNowUrls(opts.siteUrl, rawUrls);
  if (urls.length === 0) {
    console.log('No indexable same-host URLs to submit.');
    return;
  }

  console.log(`Site:         ${opts.siteUrl}`);
  console.log(`Key location: ${keyLocation}`);
  console.log(`URL count:    ${urls.length}`);

  if (opts.dryRun) {
    console.log('\n[dry-run] URLs that would be submitted:');
    for (const u of urls.slice(0, 50)) console.log(`  - ${u}`);
    if (urls.length > 50) console.log(`  ... and ${urls.length - 50} more`);
    return;
  }

  if (!opts.skipKeyCheck) {
    await verifyLiveKeyFile(keyLocation, opts.key, opts.waitForKeySeconds);
  }

  const result = await submitIndexNow({
    siteBaseUrl: opts.siteUrl,
    key: opts.key,
    urls,
  });

  for (const [i, batch] of result.batches.entries()) {
    console.log(
      `Batch ${i + 1}: HTTP ${batch.status} (${batch.label}) — ${batch.urlCount} URL(s)${
        batch.responseText ? ` · ${batch.responseText}` : ''
      }`,
    );
  }

  if (!result.ok) {
    console.error(`IndexNow submission failed: ${result.skippedReason ?? 'see batch errors above'}`);
    process.exit(1);
  }

  console.log(`Done: submitted ${result.submittedCount} URL(s) to ${result.endpoint}.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
