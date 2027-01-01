import { describe, expect, test } from "bun:test";
import {
  HAND_CHECK_HOSTS,
  checkListingUrl,
  classifyListingCheck,
  extractListingUrls,
  findParkedMarker,
  formatReviewMarkdown,
  isHandCheckHost,
  isParkedHtml,
  loadListingUrls,
  normalizeListingUrl,
  parseCliArgs,
  parseSqlInsertRows,
  parseWranglerD1Json,
  rowsToListings,
  // @ts-expect-error plain JS script without declaration file
} from "./check-listings.mjs";

describe("dumpster listing URL extraction", () => {
  test("extracts real published operators from seed/*.sql and skips placeholders/comments", () => {
    const listings = extractListingUrls();
    expect(listings.length).toBeGreaterThanOrEqual(80);
    // All URLs are valid http(s) and exclude example.com placeholders from seed/seed.sql
    for (const item of listings) {
      expect(item.url).toMatch(/^https?:\/\//);
      expect(item.url).not.toContain("example.com");
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.sources.length).toBeGreaterThan(0);
    }
    // Known operators from both priority and listicle seed files are present
    const urls = new Set(listings.map((l: { url: string }) => l.url));
    expect(urls.has("https://paradawaste.com/")).toBe(true);
    expect(urls.has("https://envirodispose.com/")).toBe(true);
    expect(urls.has("https://ddtdumpster.com/")).toBe(true);
  });

  test("parseSqlInsertRows handles escaped quotes, NULLs, nested functions, and multi-row inserts", () => {
    const sql = `
      -- https://commented-out.example.net/ should be ignored
      INSERT OR REPLACE INTO operators (id, name, slug, website, hq_city, hq_state, last_verified_at, is_published, is_demo) VALUES
      ('op-1', 'Smiley''s Dumpster Rental', 'smileys-dumpster', 'https://smileys-dumpsters.com/', 'Tampa', 'FL', datetime('now'), 1, 0),
      ('op-2', 'Demo Hauler', 'demo-hauler', 'https://demo.example.com/', 'Austin', 'TX', NULL, 1, 1),
      ('op-3', 'Draft Hauler', 'draft-hauler', 'https://drafthauler.com/', 'Dallas', 'TX', NULL, 0, 0),
      ('op-4', 'Placeholder Hauler', 'placeholder', 'https://example.com/fake', 'Houston', 'TX', NULL, 1, 0);
    `;
    const rows = parseSqlInsertRows(sql, "operators");
    expect(rows).toHaveLength(4);
    expect(rows[0].name).toBe("Smiley's Dumpster Rental");

    const listings = rowsToListings(rows, "seed/test.sql");
    expect(listings).toHaveLength(1);
    expect(listings[0]).toMatchObject({
      name: "Smiley's Dumpster Rental",
      slug: "smileys-dumpster",
      url: "https://smileys-dumpsters.com/",
      location: "Tampa, FL",
      sources: ["seed/test.sql"],
    });
  });

  test("parseWranglerD1Json parses wrangler --json payloads and loadListingUrls falls back cleanly", () => {
    const stdout = `⛅️ wrangler 4.171.0\n[{"results":[{"id":"op-1","name":"Acme Roll-Off","slug":"acme-roll-off","website":"https://acmerolloff.com","hq_city":"Denver","hq_state":"CO"}],"success":true}]`;
    const rows = parseWranglerD1Json(stdout);
    expect(rows).toHaveLength(1);
    expect(rows[0].slug).toBe("acme-roll-off");

    // Without CLOUDFLARE_API_TOKEN, uses repo seed files without calling queryD1
    let d1Called = false;
    const fromFiles = loadListingUrls({
      env: {},
      queryD1: () => {
        d1Called = true;
        return [];
      },
      extractFiles: () => [{ url: "https://local-seed.test/", name: "Local Seed", slug: "local-seed", location: null, sources: ["seed/test.sql"] }],
    });
    expect(d1Called).toBe(false);
    expect(fromFiles.listings).toHaveLength(1);
    expect(fromFiles.sourceKind).toContain("seed");

    // With CLOUDFLARE_API_TOKEN but D1 failure (non-forced), falls back cleanly with warning
    const fallback = loadListingUrls({
      env: { CLOUDFLARE_API_TOKEN: "tok" },
      queryD1: () => {
        throw new Error("network blocked");
      },
      extractFiles: () => [{ url: "https://fallback.test/", name: "Fallback", slug: "fallback", location: null, sources: ["seed/test.sql"] }],
    });
    expect(fallback.listings).toHaveLength(1);
    expect(fallback.warning).toContain("fell back");

    // With forceD1: true, errors propagate
    expect(() =>
      loadListingUrls({
        forceD1: true,
        env: {},
        queryD1: () => {
          throw new Error("missing credentials");
        },
      }),
    ).toThrow("missing credentials");
  });

  test("normalizeListingUrl filters invalid and placeholder URLs", () => {
    expect(normalizeListingUrl(" https://paradawaste.com/ ")).toBe("https://paradawaste.com/");
    expect(normalizeListingUrl("https://example.com/foo")).toBeNull();
    expect(normalizeListingUrl("https://foo.example/bar")).toBeNull();
    expect(normalizeListingUrl("mailto:test@test.com")).toBeNull();
    expect(normalizeListingUrl("")).toBeNull();
  });
});

describe("HAND_CHECK_HOSTS detection", () => {
  test("matches listed social/aggregator hosts and their subdomains", () => {
    expect(HAND_CHECK_HOSTS).toContain("yelp.com");
    expect(HAND_CHECK_HOSTS).toContain("facebook.com");
    expect(HAND_CHECK_HOSTS).toContain("bbb.org");
    expect(HAND_CHECK_HOSTS).toContain("angi.com");
    expect(HAND_CHECK_HOSTS).toContain("homeadvisor.com");
    expect(HAND_CHECK_HOSTS).toContain("thumbtack.com");
    expect(HAND_CHECK_HOSTS).toContain("instagram.com");

    expect(isHandCheckHost("https://www.yelp.com/biz/ej-dumpster-services-orlando")).toBe(true);
    expect(isHandCheckHost("https://m.facebook.com/localhauler")).toBe(true);
    expect(isHandCheckHost("https://www.bbb.org/us/tx/dallas/profile/example")).toBe(true);
    expect(isHandCheckHost("https://paradawaste.com/")).toBe(false);
    expect(isHandCheckHost("https://myyelpclone.com/")).toBe(false);
  });
});

describe("parked domain HTML detection", () => {
  test("detects sedoparking, hugedomains, dan.com, afternic, and for-sale phrases", () => {
    expect(isParkedHtml("<html><script src='https://img.sedoparking.com/js/app.js'></script></html>")).toBe(true);
    expect(findParkedMarker("https://www.hugedomains.com/domain_profile.cfm?d=foo.com")).toBe("hugedomains");
    expect(isParkedHtml("<html><a href='https://dan.com/buy-domain/foo.com'>Buy</a></html>")).toBe(true);
    expect(isParkedHtml("<html><body>Listed on Afternic DLS</body></html>")).toBe(true);
    expect(isParkedHtml("<html><h1>This domain is for sale</h1></html>")).toBe(true);
    expect(isParkedHtml("<html><button>Buy this domain today</button></html>")).toBe(true);
  });

  test("does not false-positive on normal business sites or words containing dan.com substring", () => {
    expect(isParkedHtml("<html><title>Jordan Dumpster Rentals</title><a href='https://jordan.com'>Home</a></html>")).toBe(false);
    expect(isParkedHtml("<html><body>Same-day 20-yard roll-off dumpster rentals in Houston.</body></html>")).toBe(false);
    expect(isParkedHtml("")).toBe(false);
    expect(isParkedHtml(null)).toBe(false);
  });
});

describe("listing check probing and classification", () => {
  test("classifies 200 ok, 403 blocked (not flagged), 404/410 dead (flagged), ENOTFOUND dead (flagged), and parked (flagged)", () => {
    expect(classifyListingCheck({ httpStatus: 200, finalUrl: "https://ok.test/" })).toEqual({
      status: "ok",
      flag: false,
      reason: "HTTP 200",
    });

    expect(classifyListingCheck({ httpStatus: 403, finalUrl: "https://waf.test/", error: "HTTP 403" })).toEqual({
      status: "blocked",
      flag: false,
      reason: "HTTP 403 (bot-blocked)",
    });

    expect(classifyListingCheck({ httpStatus: 404, finalUrl: "https://gone.test/", error: "HTTP 404" })).toEqual({
      status: "dead",
      flag: true,
      reason: "HTTP 404",
    });

    expect(classifyListingCheck({ httpStatus: 410, finalUrl: "https://gone.test/", error: "HTTP 410" })).toEqual({
      status: "dead",
      flag: true,
      reason: "HTTP 410",
    });

    expect(
      classifyListingCheck({
        httpStatus: null,
        errorCode: "ENOTFOUND",
        error: "ENOTFOUND: getaddrinfo ENOTFOUND dead-domain.test",
      }),
    ).toEqual({
      status: "dead",
      flag: true,
      reason: "DNS not found (ENOTFOUND)",
    });

    expect(
      classifyListingCheck({
        httpStatus: 200,
        finalUrl: "https://oldsite.test/",
        html: "<html><body>This domain is for sale</body></html>",
      }),
    ).toEqual({
      status: "parked",
      flag: true,
      reason: "parked/for-sale domain (domain is for sale)",
    });

    expect(classifyListingCheck({ handCheck: true })).toEqual({
      status: "hand-check",
      flag: false,
      reason: "bot-walled/social host (manual check)",
    });

    expect(classifyListingCheck({ httpStatus: 503, error: "HTTP 503" })).toEqual({
      status: "error",
      flag: false,
      reason: "HTTP 503",
    });
  });

  test("checkListingUrl falls back from HEAD 405/403/404 to GET and retries transient 503 once", async () => {
    const calls: Array<{ method: string; url: string }> = [];
    const mockFetch = async (url: string, init?: RequestInit) => {
      calls.push({ method: init?.method ?? "GET", url });
      if (init?.method === "HEAD") {
        return new Response(null, { status: 405 });
      }
      return new Response("<html><body>Live Roll-Off Hauler</body></html>", {
        status: 200,
        headers: { "content-type": "text/html" },
      });
    };

    const probe = await checkListingUrl("https://hauler.test/", mockFetch as typeof fetch, { retryDelayMs: 0 });
    expect(calls.map((c) => c.method)).toEqual(["HEAD", "GET"]);
    expect(classifyListingCheck(probe)).toMatchObject({ status: "ok", flag: false });

    // Transient 503 retries once and succeeds on attempt 2
    let attempts = 0;
    const retryFetch = async () => {
      attempts++;
      return new Response(null, { status: attempts === 1 ? 503 : 200 });
    };
    const retried = await checkListingUrl("https://flaky.test/", retryFetch as typeof fetch, { retryDelayMs: 0 });
    expect(attempts).toBe(2);
    expect(classifyListingCheck(retried)).toMatchObject({ status: "ok", flag: false });

    // HAND_CHECK_HOSTS skips fetch entirely
    let handCalled = false;
    const handProbe = await checkListingUrl(
      "https://www.yelp.com/biz/example",
      (async () => {
        handCalled = true;
        return new Response(null, { status: 403 });
      }) as typeof fetch,
      { retryDelayMs: 0 },
    );
    expect(handCalled).toBe(false);
    expect(classifyListingCheck(handProbe)).toMatchObject({ status: "hand-check", flag: false });
  });
});

describe("review markdown formatting & CLI parsing", () => {
  test("returns empty string when nothing is flagged and formatted markdown when items are flagged", () => {
    expect(
      formatReviewMarkdown([], { checkedOn: "2027-01-01", totalChecked: 90, sourceKind: "repo seed files" }),
    ).toBe("");

    const md = formatReviewMarkdown(
      [
        {
          name: "Zeta Hauling",
          slug: "zeta-hauling",
          location: "Denver, CO",
          url: "https://zetahauling.test/",
          status: "dead",
          reason: "HTTP 404",
          sources: ["seed/listicle-operators-metros-2026-08-15.sql"],
        },
        {
          name: "Alpha Roll-Off",
          slug: "alpha-roll-off",
          location: "Houston, TX",
          url: "https://alpharolloff.test/",
          status: "parked",
          reason: "parked/for-sale domain (hugedomains)",
          sources: ["seed/real-operators-priority-metros-2026-08-11.sql"],
        },
      ],
      { checkedOn: "2027-01-01", totalChecked: 90, sourceKind: "live D1 (dumpsterlocal)" },
    );

    expect(md).toContain("2027-01-01");
    expect(md).toContain("**2** of 90");
    expect(md).toContain("Nothing was changed automatically");
    // Sorted alphabetically by name: Alpha before Zeta
    expect(md.indexOf("Alpha Roll-Off")).toBeLessThan(md.indexOf("Zeta Hauling"));
    expect(md).toContain("`parked` (parked/for-sale domain (hugedomains))");
    expect(md).toContain("`dead` (HTTP 404)");
  });

  test("parseCliArgs supports --limit, --d1, --files, and --concurrency", () => {
    expect(parseCliArgs(["--limit", "10", "--d1", "--concurrency=4"])).toEqual({
      limit: 10,
      concurrency: 4,
      forceD1: true,
      forceFiles: false,
    });
    expect(parseCliArgs(["--limit=5", "--files"])).toEqual({
      limit: 5,
      concurrency: 8,
      forceD1: false,
      forceFiles: true,
    });
  });
});
