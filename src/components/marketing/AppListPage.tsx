import type { Metadata } from "next";
import Link from "next/link";
import {
  CtaLink,
  MarketingHero,
  MarketingSection,
  MarketingShell,
} from "@/components/marketing/MarketingShell";
import {
  buildMetadata,
  faqPageJsonLd,
  itemListJsonLd,
  jsonLdScriptProps,
} from "@/lib/seo";
import {
  LIST_CHECKED_ON,
  appListTitle,
  type AppListPageData,
  type ListedApp,
} from "@/data/appListData";

/**
 * Metadata for one list page, through the same `buildMetadata` every public page
 * uses. The title carries the real number of entries (`appListTitle`), so adding or
 * dropping an app cannot leave the title promising a count the page does not hold.
 */
export function buildAppListMetadata(data: AppListPageData): Metadata {
  return buildMetadata({
    path: data.path,
    title: appListTitle(data),
    description: data.description,
    keywords: data.keywords,
  });
}

/**
 * The "free apps like X" list page. The comparison pages argue one head-to-head;
 * this answers the other question people search for, "what else is there", with an
 * honest list in which Music Practice is one entry among several and says so.
 *
 * Server-rendered for the same reason as the comparison cluster: a crawler and a
 * reader with JavaScript off see the whole list in the HTML. Two JSON-LD blocks
 * ship with it: an `ItemList` naming the entries in the order they are shown, and a
 * `FAQPage` built from the questions rendered at the bottom.
 */
export function AppListPage({ data }: { data: AppListPageData }) {
  return (
    <MarketingShell>
      <MarketingHero
        eyebrow={data.eyebrow}
        title={data.h1}
        lede={data.lede}
        ctaHref="#the-list"
        ctaLabel="See the list"
        aside={`Checked against each app's own pages on ${LIST_CHECKED_ON}.`}
      />

      {/* The table comes first: a reader who searched for a list should see the
          names before any explanation of how the list was made. */}
      <MarketingSection title="At a glance" id="at-a-glance">
        <AppSummaryTable apps={data.apps} caption={data.tableCaption} />
        <p className="text-sm text-[color:var(--ink-3)]">{data.intro}</p>
      </MarketingSection>

      <MarketingSection title={data.listTitle} id="the-list">
        <ListedAppEntries apps={data.apps} />
      </MarketingSection>

      <MarketingSection title="How to choose" id="choose">
        {data.choosing.map((para) => (
          <p key={para}>{para}</p>
        ))}
      </MarketingSection>

      <MarketingSection title={data.headToHead.title} id="head-to-head">
        <p>{data.headToHead.text}</p>
        <p>
          <Link
            href={data.headToHead.href}
            className="text-[color:var(--accent-deep)] font-medium hover:underline"
            data-testid="list-head-to-head"
          >
            {data.headToHead.label}
          </Link>
        </p>
      </MarketingSection>

      <MarketingSection title="Frequently asked questions" id="faq">
        <dl className="space-y-6">
          {data.faqs.map((faq) => (
            <div key={faq.question}>
              <dt className="font-medium text-[color:var(--ink)]">{faq.question}</dt>
              <dd className="mt-1.5 text-[color:var(--ink-2)] leading-relaxed">{faq.answer}</dd>
            </div>
          ))}
        </dl>
        <div className="pt-2 flex flex-wrap items-center gap-4">
          <CtaLink href="/onboarding" testId="list-cta">
            Try Music Practice free
          </CtaLink>
          <span className="text-sm text-[color:var(--ink-3)]">No account, no install, no paywall.</span>
        </div>
      </MarketingSection>

      <MarketingSection title="Keep reading" id="related">
        <ul className="space-y-2">
          {data.related.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="text-[color:var(--accent-deep)] hover:underline">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </MarketingSection>

      <script {...jsonLdScriptProps(itemListJsonLd(data.h1, data.apps))} />
      <script {...jsonLdScriptProps(faqPageJsonLd(data.faqs))} />
    </MarketingShell>
  );
}

/**
 * The scan-first summary: one row per app, three columns, so a reader who only
 * wants the shape of each option gets it before scrolling. A real `<table>` in an
 * `overflow-x-auto` wrapper, the same treatment as the comparison table, so a
 * 390px screen scrolls the table rather than the page.
 */
function AppSummaryTable({ apps, caption }: { apps: readonly ListedApp[]; caption: string }) {
  return (
    <div className="mt-2 overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-[color:var(--bg-rule)]">
            <th scope="col" className="py-2 pr-4 text-left font-medium text-[color:var(--ink-3)]">
              App
            </th>
            <th scope="col" className="py-2 px-3 text-left font-medium text-[color:var(--ink-3)]">
              Instruments
            </th>
            <th scope="col" className="py-2 pl-3 text-left font-medium text-[color:var(--ink-3)]">
              Free without paying
            </th>
          </tr>
        </thead>
        <tbody>
          {apps.map((app) => (
            <tr key={app.name} className="border-b border-[color:var(--bg-rule)] align-top">
              <th scope="row" className="py-3 pr-4 text-left font-medium text-[color:var(--ink)]">
                <a href={`#${appAnchor(app)}`} className="hover:underline">
                  {app.name}
                </a>
              </th>
              <td className="py-3 px-3 text-[color:var(--ink-2)] leading-relaxed">{app.instrumentsShort}</td>
              <td className="py-3 pl-3 text-[color:var(--ink-2)] leading-relaxed">{app.freeShort}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A stable in-page anchor for one entry, e.g. "app-justinguitar". */
export function appAnchor(app: ListedApp): string {
  return `app-${app.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

/**
 * The entries themselves. Shared by the list page and by the "other free options"
 * section on a comparison page, so an app is described with the same anatomy
 * wherever it appears: what it teaches, what is free, what paying adds, who it
 * suits, and the pages the facts were checked against.
 */
export function ListedAppEntries({ apps }: { apps: readonly ListedApp[] }) {
  return (
    <ol className="mt-2 space-y-8">
      {apps.map((app, i) => (
        <li key={app.name} id={appAnchor(app)} className="scroll-mt-8 border-l-2 border-[color:var(--bg-rule)] pl-4">
          <h3 className="font-serif text-[length:var(--text-xl)] text-[color:var(--ink)]">
            <span className="text-[color:var(--ink-3)] tabular-nums">{i + 1}. </span>
            {app.name}
            {app.ours ? (
              <span className="ml-2 align-middle text-xs uppercase tracking-[0.12em] text-[color:var(--accent-deep)]">
                We make this one
              </span>
            ) : null}
          </h3>
          <p className="mt-2 text-[color:var(--ink-2)] leading-relaxed">{app.summary}</p>
          <dl className="mt-3 grid gap-x-4 gap-y-2 text-sm sm:grid-cols-[8rem_1fr]">
            <dt className="font-medium text-[color:var(--ink)]">Instruments</dt>
            <dd className="text-[color:var(--ink-2)] leading-relaxed">{app.instruments}</dd>
            <dt className="font-medium text-[color:var(--ink)]">Free</dt>
            <dd className="text-[color:var(--ink-2)] leading-relaxed">{app.free}</dd>
            <dt className="font-medium text-[color:var(--ink)]">Paid</dt>
            <dd className="text-[color:var(--ink-2)] leading-relaxed">{app.paid}</dd>
            <dt className="font-medium text-[color:var(--ink)]">Good for</dt>
            <dd className="text-[color:var(--ink-2)] leading-relaxed">{app.suits}</dd>
          </dl>
          <p className="mt-3 text-xs text-[color:var(--ink-3)] leading-relaxed">
            {"Sources: "}
            {sourceLabels(app.sources).map(({ url, label }, j) => (
              <span key={url}>
                {j > 0 ? ", " : null}
                <a
                  href={url}
                  className="underline decoration-[color:var(--bg-rule)] hover:text-[color:var(--ink-2)]"
                  rel={app.ours ? undefined : "nofollow noopener"}
                >
                  {label}
                </a>
              </span>
            ))}
          </p>
        </li>
      ))}
    </ol>
  );
}

/**
 * Short link text for an entry's sources: the host name, numbered when one app cites
 * several pages on the same host ("synthesiagame.com", "synthesiagame.com (2)").
 * The full URL stays in the href, so the citation is exact without a wall of paths.
 */
export function sourceLabels(urls: readonly string[]): { url: string; label: string }[] {
  const seen = new Map<string, number>();
  return urls.map((url) => {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const n = (seen.get(host) ?? 0) + 1;
    seen.set(host, n);
    return { url, label: n === 1 ? host : `${host} (${n})` };
  });
}
