// Guards for the "alternative to X" comparison cluster.
//
// The cluster only works if every layer agrees: a slug has a data entry, a static
// page on disk, a sitemap row, a social card, and a footer link back into it, and
// the page it renders actually contains the honest comparison it promises. Each of
// those is silent when it breaks, so each is tested. Voice rules (no "AI", no em
// dashes, no upsell vocabulary) are enforced over the compare prose in `seo.test.ts`
// alongside the rest of the public site; this file owns the structure and honesty.

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import sitemap from "@/app/sitemap";
import { ComparePage, buildCompareMetadata } from "@/components/marketing/ComparePage";
import { AppListPage, buildAppListMetadata } from "@/components/marketing/AppListPage";
import {
  APP_LISTS,
  appListTitle,
  type AppListPageData,
  type ListedApp,
} from "@/data/appListData";
import {
  COMPARE_DATA,
  COMPARE_FEATURES,
  COMPARE_SLUGS,
  MUSIC_PRACTICE_CELLS,
  resolveComparePlaceholders,
  type CompetitorComparison,
} from "@/data/compareData";
import {
  APP_ROUTES,
  COMPARE_LIST_ROUTES,
  COMPARE_ROUTES,
  MARKETING_ROUTES,
  REPO_URL,
  SITE_URL,
  SKILL_NODE_COUNTS,
  faqPageJsonLd,
  itemListJsonLd,
  jsonLdScriptProps,
} from "@/lib/seo";

const ROOT = process.cwd();
const COMPARE_APP_DIR = join(ROOT, "src", "app", "compare");
const entries = Object.entries(COMPARE_DATA) as [string, CompetitorComparison][];

/** Render one comparison page to static HTML, the way a crawler first sees it. */
function markupFor(data: CompetitorComparison): string {
  return renderToStaticMarkup(createElement(ComparePage, { data }));
}
/**
 * The visible text of that markup, as a reader sees it. Entities are decoded
 * because React escapes apostrophes and ampersands on the way out, so a cell
 * reading "a pianist's hands" arrives as "a pianist&#x27;s hands" and a raw
 * `toContain` against the source string fails on punctuation rather than on
 * anything real. Decoding here keeps the assertions about copy, not about markup.
 */
const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#x27;": "'",
  "&#39;": "'",
  "&#x2F;": "/",
};
function textOf(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:amp|lt|gt|quot|#x27|#39|#x2F);/g, (e) => ENTITIES[e] ?? e)
    .replace(/\s+/g, " ");
}

describe("every layer of the cluster lines up", () => {
  it("has one data entry per route, keyed by its own slug", () => {
    expect(COMPARE_SLUGS.map((slug) => `/compare/${slug}`)).toEqual([...COMPARE_ROUTES]);
    expect(Object.keys(COMPARE_DATA).sort()).toEqual([...COMPARE_SLUGS].sort());
    for (const [slug, data] of entries) {
      expect(data.slug).toBe(slug);
      expect(data.path).toBe(`/compare/${slug}`);
    }
  });

  it.each(COMPARE_ROUTES)("%s has a static page on disk", (route) => {
    const slug = route.replace("/compare/", "");
    expect(existsSync(join(COMPARE_APP_DIR, slug, "page.tsx"))).toBe(true);
  });

  it.each(COMPARE_ROUTES)("%s is listed in the sitemap", (route) => {
    const urls = sitemap().map((e) => e.url);
    expect(urls).toContain(`${SITE_URL}${route}`);
  });

  it("is linked back into from the site-wide footer, so a rename cannot orphan it", () => {
    const footer = readFileSync(join(ROOT, "src", "components", "SiteFooter.tsx"), "utf8");
    for (const route of COMPARE_ROUTES) expect(footer).toContain(route);
  });

  // The reverse of the check above. A footer link to a slug that no longer exists
  // is a 404 on every page of the site at once, which is worse than the orphan the
  // previous test catches, and just as silent.
  it("links to no compare route the footer has invented", () => {
    const footer = readFileSync(join(ROOT, "src", "components", "SiteFooter.tsx"), "utf8");
    const linked = [...footer.matchAll(/href="(\/compare\/[^"]*)"/g)].map((m) => m[1]);
    expect(linked.sort()).toEqual([...COMPARE_ROUTES].sort());
  });

  it("names every slug as an alternative, which is the query the page targets", () => {
    for (const slug of COMPARE_SLUGS) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*-alternative$/);
  });

  // Deliberately a hard number. Growing the cluster should be a decision someone
  // makes and records, not something a stray export does on the way past.
  it("is the size we think it is", () => {
    expect(COMPARE_SLUGS).toHaveLength(6);
  });

  it("covers each instrument with at least one page", () => {
    const accents = new Set(entries.map(([, d]) => d.accent).filter(Boolean));
    expect(accents).toEqual(new Set(["piano", "guitar", "drums"]));
  });

  // A typo in a "Keep reading" href is a dead end handed to a crawler mid-crawl,
  // and nothing else in the suite would notice. Every internal link must land on a
  // route we actually publish.
  it.each(entries)("%s links only to routes that exist", (_slug, data) => {
    const known = new Set<string>([...MARKETING_ROUTES, ...COMPARE_ROUTES, ...COMPARE_LIST_ROUTES, ...APP_ROUTES]);
    for (const link of data.related) {
      expect(known.has(link.href), `${link.href} is not a real route`).toBe(true);
      expect(link.href).not.toBe(data.path); // no page links to itself
    }
  });
});

describe("no two pages in the cluster are the same page", () => {
  // Six comparison pages built from one template is the exact shape that gets a
  // cluster collapsed as duplicate content: a search engine keeps one and drops the
  // rest. The table and the FAQ legitimately repeat (the same question about the
  // same app deserves the same answer), but the argument has to be written fresh
  // per competitor, so the body copy is what this guards.
  const BODY_FIELDS = ["lede", "intro"] as const;

  it.each(BODY_FIELDS)("shares no %s between two competitors", (field) => {
    const seen = new Map<string, string>();
    for (const [slug, data] of entries) {
      const value = data[field].trim();
      const clash = seen.get(value);
      expect(clash, `${slug} reuses the ${field} from ${clash}`).toBeUndefined();
      seen.set(value, slug);
    }
  });

  it.each(["stronger", "prefer"] as const)("shares no %s point between two competitors", (field) => {
    const seen = new Map<string, string>();
    for (const [slug, data] of entries) {
      for (const point of data[field]) {
        const clash = seen.get(point.trim());
        expect(clash, `${slug} reuses a ${field} point from ${clash}`).toBeUndefined();
        seen.set(point.trim(), slug);
      }
    }
  });

  it("gives every page its own title, description and lead keyword", () => {
    for (const field of ["title", "description"] as const) {
      const values = entries.map(([, d]) => d[field]);
      expect(new Set(values).size).toBe(values.length);
    }
    const leadKeywords = entries.map(([, d]) => d.keywords[0]);
    expect(new Set(leadKeywords).size).toBe(leadKeywords.length);
  });
});

describe("metadata is complete and canonical", () => {
  it.each(entries)("%s carries a canonical, a description and a social card", (_slug, data) => {
    const m = buildCompareMetadata(data);
    expect(m.alternates?.canonical).toBe(data.path);
    expect(m.title).toBe(data.title);
    expect(typeof m.description).toBe("string");
    expect((m.description as string).length).toBeGreaterThan(50);
    expect(m.keywords).toEqual([...data.keywords]);
    expect(m.openGraph?.images).toEqual([
      { url: "/opengraph-image", width: 1200, height: 630, alt: expect.any(String) },
    ]);
  });

  it("titles every page as a free, open-source alternative", () => {
    for (const [, data] of entries) {
      expect(data.title).toMatch(/free/i);
      expect(data.title).toContain(data.competitor);
      expect(data.title).toMatch(/open source/i);
    }
  });
});

// Title test (started 2026-11-07): melodics and drumeo carry the plural, the other four
// pages keep the original and are the control. Pinned so a stray edit cannot contaminate
// the comparison. Once the result is read out, delete this block and the two "Plural on
// purpose" notes in data/compareData.ts.
describe("the rendered page keeps every promise in the anatomy", () => {
  it.each(entries)("%s leads with the exact H1 and pitches free + open source", (_slug, data) => {
    const html = markupFor(data);
    const h1s = html.match(/<h1[\s\S]*?<\/h1>/g) ?? [];
    expect(h1s).toHaveLength(1);
    expect(textOf(h1s[0] ?? "")).toContain(`A free ${data.competitor} alternative`);
    expect(textOf(html)).toMatch(/open source/i);
  });

  it.each(entries)("%s renders one comparison table with every feature and both apps", (_slug, data) => {
    const html = markupFor(data);
    const text = textOf(html);
    expect((html.match(/<table/g) ?? [])).toHaveLength(1);
    expect(text).toContain(`Feature comparison of Music Practice and ${data.competitor}`);
    for (const { label } of COMPARE_FEATURES) expect(text).toContain(label);
    // Both columns' cells are present.
    expect(text).toContain(MUSIC_PRACTICE_CELLS.instruments);
    expect(text).toContain(data.cells.instruments);
  });

  it.each(entries)("%s states honestly where the competitor is stronger", (_slug, data) => {
    const html = markupFor(data);
    const text = textOf(html);
    expect(text).toContain(`Where ${data.competitor} is stronger`);
    expect(data.stronger.length).toBeGreaterThanOrEqual(3);
    for (const point of data.stronger) expect(text).toContain(point);
  });

  it.each(entries)("%s makes the wedge case and routes to onboarding", (_slug, data) => {
    const html = markupFor(data);
    const text = textOf(html);
    expect(text).toContain("Why you might prefer Music Practice");
    expect(data.prefer.length).toBeGreaterThanOrEqual(2);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    // Hero CTA plus the in-body CTA both land on onboarding.
    expect(hrefs.filter((h) => h === "/onboarding").length).toBeGreaterThanOrEqual(2);
  });

  it.each(entries)("%s renders every FAQ question and answer (3 to 5)", (_slug, data) => {
    const html = markupFor(data);
    const text = textOf(html);
    expect(data.faqs.length).toBeGreaterThanOrEqual(3);
    expect(data.faqs.length).toBeLessThanOrEqual(5);
    for (const faq of data.faqs) {
      expect(text).toContain(faq.question);
      expect(text).toContain(faq.answer);
    }
  });

  it.each(entries)("%s links to its related instrument pages, so the crawl continues", (_slug, data) => {
    const html = markupFor(data);
    const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    for (const link of data.related) expect(hrefs).toContain(link.href);
  });

  it.each(entries)("%s quotes only real curriculum numbers and leaves no placeholder unfilled", (_slug, data) => {
    const text = textOf(markupFor(data));
    for (const count of Object.values(SKILL_NODE_COUNTS)) expect(text).toContain(String(count));
    expect(text).not.toMatch(/\{(piano|guitar|drums|ladder)\}/);
  });
});

describe("structured data", () => {
  it.each(entries)("%s emits a FAQPage node built from its own FAQ", (_slug, data) => {
    const ld = faqPageJsonLd(data.faqs) as {
      "@type": string;
      mainEntity: { name: string; acceptedAnswer: { text: string } }[];
    };
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.mainEntity).toHaveLength(data.faqs.length);
    expect(ld.mainEntity.map((q) => q.name)).toEqual(data.faqs.map((f) => f.question));
    expect(ld.mainEntity.map((q) => q.acceptedAnswer.text)).toEqual(data.faqs.map((f) => f.answer));
  });

  it.each(entries)("%s serializes its FAQ JSON-LD with no script-closing sequence", (_slug, data) => {
    const html = jsonLdScriptProps(faqPageJsonLd(data.faqs)).dangerouslySetInnerHTML.__html;
    expect(html).not.toContain("</script");
    expect(html).not.toContain("<");
    expect(JSON.parse(html.replace(/\\u003c/g, "<"))).toMatchObject({ "@type": "FAQPage" });
  });

  it.each(entries)("%s ships both a FAQPage and a WebApplication script in the page", (_slug, data) => {
    const scripts = markupFor(data).match(/application\/ld\+json/g) ?? [];
    expect(scripts.length).toBe(2);
  });
});

describe("competitor facts are stated durably and honestly", () => {
  it.each(entries)("%s frames price as a dated paid subscription", (_slug, data) => {
    // Lead with the durable structural truth (paid subscription), and date the
    // volatile figures so a stale number reads as stale, not as a lie.
    expect(data.cells.price).toMatch(/subscription/i);
    expect(data.cells.price).toContain("2026");
  });

  // Competitor pricing is researched off their own site, and the gap between
  // "researched" and "written down" is where a draft marker gets left behind. A
  // page that ships "[[FENDER_PRICE]]" to a crawler is worse than one that ships
  // nothing, so every authoring marker is refused at the data layer. `{piano}` and
  // friends are the one legitimate placeholder syntax, and only in wedge prose,
  // where `resolveComparePlaceholders` fills them from the live curriculum.
  it.each(entries)("%s leaves no authoring placeholder behind", (_slug, data) => {
    const preferProse = new Set(data.prefer.map((p) => p.trim()));
    const walk = (value: unknown, path: string): void => {
      if (typeof value === "string") {
        expect(value, `${path} still holds a draft marker`).not.toMatch(/\[\[|\]\]|\bTODO\b|\bTBD\b/);
        if (!preferProse.has(value.trim())) {
          expect(value, `${path} holds an unresolved brace placeholder`).not.toMatch(/\{[a-z]+\}/);
        }
        return;
      }
      if (Array.isArray(value)) return value.forEach((v, i) => walk(v, `${path}[${i}]`));
      if (value && typeof value === "object") {
        for (const [k, v] of Object.entries(value)) walk(v, `${path}.${k}`);
      }
    };
    walk(data, data.slug);
  });

  it.each(entries)("%s fills every comparison cell for both apps", (_slug, data) => {
    for (const { key } of COMPARE_FEATURES) {
      expect(data.cells[key].trim().length).toBeGreaterThan(0);
      expect(MUSIC_PRACTICE_CELLS[key].trim().length).toBeGreaterThan(0);
    }
  });

  it("keeps the shared Music Practice column honest about the real curriculum", () => {
    for (const count of Object.values(SKILL_NODE_COUNTS)) {
      expect(MUSIC_PRACTICE_CELLS.instruments).toContain(String(count));
    }
    expect(MUSIC_PRACTICE_CELLS.price).toMatch(/free/i);
    // We do not claim a song catalogue we do not have.
    expect(MUSIC_PRACTICE_CELLS.songLibrary).toMatch(/no licensed song catalogue/i);
  });

  it("resolves wedge placeholders to the live counts", () => {
    const sample = resolveComparePlaceholders("{piano}/{guitar}/{drums} at {ladder}");
    expect(sample).toContain(`${SKILL_NODE_COUNTS.piano}/${SKILL_NODE_COUNTS.guitar}/${SKILL_NODE_COUNTS.drums}`);
    expect(sample).not.toMatch(/[{}]/);
  });
});

// ── List pages and the "other free options" section (experiment 27, 2026-12-19) ──
//
// Arm A is a standalone "free apps like X" list page; arm B is a list section added
// in place on the flowkey page. Both are only worth running if they are honest
// lists: every entry sourced from the product's own pages, ours labelled as ours,
// and no entry text reused between the two arms (two pages sharing copy is the same
// duplicate-content problem the cluster guards against above).

const listEntries = COMPARE_LIST_ROUTES.map((route) => {
  const slug = route.replace("/compare/", "");
  return [slug, APP_LISTS[slug]] as const;
});
const flowkey = COMPARE_DATA["flowkey-alternative"];

function listMarkupFor(data: AppListPageData): string {
  return renderToStaticMarkup(createElement(AppListPage, { data }));
}

describe("list pages line up with the rest of the cluster", () => {
  it("has one data entry per list route, keyed by its own slug", () => {
    expect(Object.keys(APP_LISTS).sort()).toEqual(
      COMPARE_LIST_ROUTES.map((r) => r.replace("/compare/", "")).sort(),
    );
    for (const [slug, data] of listEntries) {
      expect(data, `${slug} has no data`).toBeDefined();
      expect(data.slug).toBe(slug);
      expect(data.path).toBe(`/compare/${slug}`);
    }
  });

  it.each(COMPARE_LIST_ROUTES)("%s has a static page on disk and a sitemap row", (route) => {
    const slug = route.replace("/compare/", "");
    expect(existsSync(join(COMPARE_APP_DIR, slug, "page.tsx"))).toBe(true);
    expect(sitemap().map((e) => e.url)).toContain(`${SITE_URL}${route}`);
  });

  it.each(listEntries)("%s carries a canonical, a description, a social card and a title with the real count", (_slug, data) => {
    const m = buildAppListMetadata(data);
    expect(m.alternates?.canonical).toBe(data.path);
    expect(m.title).toBe(appListTitle(data));
    expect(m.title).toMatch(/^Free Apps Like /);
    expect(m.title).toContain(`${data.apps.length} Options`);
    expect((m.description as string).length).toBeGreaterThan(50);
    expect(m.openGraph?.images).toEqual([
      { url: "/opengraph-image", width: 1200, height: 630, alt: expect.any(String) },
    ]);
    // Its own title, description and lead keyword: never a clone of a comparison page.
    for (const [, c] of entries) {
      expect(data.description).not.toBe(c.description);
      expect(data.keywords[0]).not.toBe(c.keywords[0]);
    }
  });

  it.each(listEntries)("%s links only to routes that exist, and both ways with its head-to-head page", (_slug, data) => {
    const known = new Set<string>([...MARKETING_ROUTES, ...COMPARE_ROUTES, ...COMPARE_LIST_ROUTES, ...APP_ROUTES]);
    for (const link of [...data.related, data.headToHead]) {
      expect(known.has(link.href), `${link.href} is not a real route`).toBe(true);
      expect(link.href).not.toBe(data.path);
    }
    // The cross-link pair: list -> head-to-head, head-to-head -> list.
    const target = entries.find(([, c]) => c.path === data.headToHead.href);
    expect(target, "headToHead must point at a comparison page").toBeDefined();
    expect(target![1].related.map((l) => l.href)).toContain(data.path);
    const hrefs = [...listMarkupFor(data).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    expect(hrefs).toContain(data.headToHead.href);
    for (const link of data.related) expect(hrefs).toContain(link.href);
  });
});

describe("a list page is an honest list", () => {
  it.each(listEntries)("%s renders one H1, the summary table and every entry in full", (_slug, data) => {
    const html = listMarkupFor(data);
    const text = textOf(html);
    const h1s = html.match(/<h1[\s\S]*?<\/h1>/g) ?? [];
    expect(h1s).toHaveLength(1);
    expect(textOf(h1s[0] ?? "")).toContain(data.h1);
    // One table, inside an overflow wrapper so a 390px screen scrolls the table, not the page.
    expect((html.match(/<table/g) ?? [])).toHaveLength(1);
    expect(html).toMatch(/<div class="[^"]*overflow-x-auto[^"]*"><table/);
    expect(text).toContain(data.tableCaption);
    for (const app of data.apps) {
      for (const field of ["name", "summary", "instruments", "free", "paid", "suits", "instrumentsShort", "freeShort"] as const) {
        expect(text, `${app.name}.${field} is not rendered`).toContain(app[field]);
      }
    }
  });

  it.each(listEntries)("%s lists 6 to 8 apps, with Music Practice exactly once and labelled as ours", (_slug, data) => {
    expect(data.apps.length).toBeGreaterThanOrEqual(6);
    expect(data.apps.length).toBeLessThanOrEqual(8);
    const ours = data.apps.filter((a) => a.ours);
    expect(ours.map((a) => a.name)).toEqual(["Music Practice"]);
    const text = textOf(listMarkupFor(data));
    expect(text.match(/We make this one/g) ?? []).toHaveLength(1);
    // The disclosure is in the prose too, not only in a badge.
    expect(`${data.lede} ${data.intro}`).toMatch(/we make/i);
    // Our own entry names what it does not have; a list that only praises us is an ad.
    expect(ours[0].suits).toMatch(/not for you if/i);
  });

  it.each(listEntries)("%s quotes only the real curriculum numbers in our entry", (_slug, data) => {
    const ours = data.apps.find((a) => a.ours)!;
    for (const count of Object.values(SKILL_NODE_COUNTS)) expect(ours.instruments).toContain(String(count));
  });

  it.each(listEntries)("%s renders every FAQ (3 to 5) and both JSON-LD blocks", (_slug, data) => {
    const html = listMarkupFor(data);
    const text = textOf(html);
    expect(data.faqs.length).toBeGreaterThanOrEqual(3);
    expect(data.faqs.length).toBeLessThanOrEqual(5);
    for (const faq of data.faqs) {
      expect(text).toContain(faq.question);
      expect(text).toContain(faq.answer);
    }
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
      JSON.parse(m[1].replace(/\\u003c/g, "<")) as Record<string, unknown>,
    );
    expect(blocks.map((b) => b["@type"]).sort()).toEqual(["FAQPage", "ItemList"]);
    const list = blocks.find((b) => b["@type"] === "ItemList") as {
      numberOfItems: number;
      itemListElement: { position: number; item: { name: string; url: string } }[];
    };
    // The structured list is the visible list: same entries, same order, same links.
    expect(list.numberOfItems).toBe(data.apps.length);
    expect(list.itemListElement.map((e) => e.position)).toEqual(data.apps.map((_, i) => i + 1));
    expect(list.itemListElement.map((e) => e.item.name)).toEqual(data.apps.map((a) => a.name));
    expect(list.itemListElement.map((e) => e.item.url)).toEqual(data.apps.map((a) => a.url));
  });

  it("serializes the ItemList with no script-closing sequence", () => {
    const html = jsonLdScriptProps(itemListJsonLd("x", [{ name: "</script>", url: "https://e.com" }]))
      .dangerouslySetInnerHTML.__html;
    expect(html).not.toContain("<");
  });
});

describe("arm B: the flowkey page gains a list section and nothing else", () => {
  it("keeps its title, which experiment 21 already tested and closed", () => {
    expect(flowkey.title).toBe("Free flowkey Alternative (Open Source)");
  });

  it("is the only comparison page with an other-options section", () => {
    const withSection = entries.filter(([, d]) => d.otherOptions).map(([slug]) => slug);
    expect(withSection).toEqual(["flowkey-alternative"]);
  });

  it("renders the section with 4 to 5 apps, none of them ours or flowkey itself", () => {
    const section = flowkey.otherOptions!;
    expect(section.apps.length).toBeGreaterThanOrEqual(4);
    expect(section.apps.length).toBeLessThanOrEqual(5);
    for (const app of section.apps) {
      expect(app.ours).toBeUndefined();
      expect(app.name).not.toMatch(/flowkey|Music Practice/i);
    }
    const text = textOf(markupFor(flowkey));
    expect(text).toContain(section.title);
    expect(text).toContain(section.intro);
    for (const app of section.apps) {
      for (const field of ["name", "summary", "free", "paid", "suits"] as const) expect(text).toContain(app[field]);
    }
    // Still one table on the page: the section adds entries, not a second comparison table.
    expect((markupFor(flowkey).match(/<table/g) ?? [])).toHaveLength(1);
  });
});

describe("every listed fact is sourced and no entry text is reused", () => {
  const allApps: [string, ListedApp][] = [
    ...listEntries.flatMap(([slug, d]) => d.apps.map((a) => [slug, a] as [string, ListedApp])),
    ...(flowkey.otherOptions?.apps ?? []).map((a) => ["flowkey-alternative", a] as [string, ListedApp]),
  ];

  it.each(allApps.map(([where, a]) => [`${where}: ${a.name}`, a] as const))(
    "%s links its own site and at least one first-party https source",
    (_label, app) => {
      expect(app.url).toMatch(/^https:\/\//);
      expect(app.sources.length).toBeGreaterThanOrEqual(1);
      for (const src of app.sources) expect(src).toMatch(/^https:\/\//);
      // Our own entry cites its public source code, the one place its claims can be checked.
      if (app.ours) {
        expect(app.sources).toContain(REPO_URL);
        return;
      }
      // A source is the product's own page (site, help centre, or its store listing),
      // never a review site paraphrasing it.
      const own = new URL(app.url).hostname.split(".").slice(-2).join(".");
      for (const src of app.sources) {
        const host = new URL(src).hostname;
        const firstParty = host.endsWith(own) || /^(apps\.apple\.com|play\.google\.com)$/.test(host);
        expect(firstParty, `${app.name} cites ${host}, not its own pages`).toBe(true);
      }
    },
  );

  it.each(allApps.map(([where, a]) => [`${where}: ${a.name}`, a] as const))(
    "%s leaves no authoring marker or unfilled placeholder",
    (_label, app) => {
      for (const value of Object.values(app)) {
        if (typeof value !== "string") continue;
        expect(value).not.toMatch(/\[\[|\]\]|\bTODO\b|\bTBD\b|UNVERIFIED|\{[a-z]+\}/);
      }
    },
  );

  it("shows every source as a link under its entry, so a reader can check the claim", () => {
    const hrefs = new Set(
      [...listEntries.map(([, d]) => listMarkupFor(d)), markupFor(flowkey)].flatMap((html) =>
        [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&")),
      ),
    );
    for (const [where, app] of allApps) {
      for (const src of app.sources) expect(hrefs.has(src), `${where} ${app.name}: ${src} not linked`).toBe(true);
    }
  });

  it("never reuses a summary, free, paid or suits line between two entries", () => {
    for (const field of ["summary", "free", "paid", "suits"] as const) {
      const seen = new Map<string, string>();
      for (const [where, app] of allApps) {
        const clash = seen.get(app[field]);
        expect(clash, `${where} ${app.name} reuses ${field} from ${clash}`).toBeUndefined();
        seen.set(app[field], `${where} ${app.name}`);
      }
    }
  });
});
