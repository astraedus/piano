// Verified facts for the list pages ("free apps like X") and for the "other free
// options" section on a comparison page.
//
// The rules of `data/compareData.ts` hold here too, and one more:
//
//  1. No invented numbers, ours or theirs. Music Practice's skill counts come from
//     `SKILL_NODE_COUNTS`; every competitor fact was read on that product's OWN pages
//     (site, pricing page, help centre, or official app-store listing) on
//     LIST_CHECKED_ON, and the pages read are kept in each entry's `sources` and shown
//     under the entry. A fact we could not read on a first-party page is left out,
//     not remembered: Fender Play's site refused every fetch on the day, so it is not
//     listed, and prices an app only shows inside itself are described, not quoted.
//  2. Honest and neutral. Each entry says what that app does well and who it suits,
//     and Music Practice is one entry among several, labelled as ours, with its own
//     gaps stated. A list that is really an ad for us earns neither the click nor the
//     trust, and is not who we are.
//  3. Prices are shown with the currency sign the page showed. Several pages print a
//     bare "$" with no currency code (and vary by region), so the copy says "as shown
//     on its pricing page on <date>" rather than guessing US or Australian dollars.
//
// The voice rules of the public site cover this file (`seo.test.ts`): no "AI", no
// em dashes or ellipses, and none of the upsell vocabulary, which means a
// competitor's paid plan is called "the paid plan" here even where its own name for
// it is a word we do not use.

import { REPO_URL, SITE_URL, SKILL_NODE_COUNTS, reviewLadderPhrase } from "@/lib/seo";
import type { CompareFaq, CompareLink } from "@/data/compareData";

/** The day every competitor fact on the list pages was read off its own pages. */
export const LIST_CHECKED_ON = "19 December 2026";

/** One app in a list. */
export interface ListedApp {
  /** Brand name exactly as the product writes it. */
  name: string;
  /** The product's own site; also the `url` in the ItemList JSON-LD. */
  url: string;
  /** True for the one entry we make. Rendered with a plain "We make this one" label. */
  ours?: true;
  /** One or two sentences: what it is and how it teaches. */
  summary: string;
  instruments: string;
  /** A few words for the summary table. */
  instrumentsShort: string;
  /** What you get without paying, concretely. */
  free: string;
  /** A few words for the summary table. */
  freeShort: string;
  /** What paying adds, and the price as shown on its own page, or how pricing works. */
  paid: string;
  /** Who it suits, including the honest "not for you if". */
  suits: string;
  /** First-party pages the facts above were read from on LIST_CHECKED_ON. */
  sources: readonly string[];
}

/** A list section embedded in a comparison page (experiment 27, arm B). */
export interface OtherOptionsSection {
  title: string;
  intro: string;
  apps: readonly ListedApp[];
}

/** A standalone list page (experiment 27, arm A). */
export interface AppListPageData {
  slug: string;
  path: string;
  /** What the list is like, e.g. "Yousician". Drives the title. */
  like: string;
  description: string;
  keywords: readonly string[];
  eyebrow: string;
  h1: string;
  lede: string;
  /** Opens the "At a glance" section: how the list was built and ordered. */
  intro: string;
  tableCaption: string;
  listTitle: string;
  apps: readonly ListedApp[];
  choosing: readonly string[];
  /** The cross-link to the matching head-to-head comparison page. */
  headToHead: { title: string; text: string; href: string; label: string };
  faqs: readonly CompareFaq[];
  related: readonly CompareLink[];
}

/**
 * The page title, built from the real entry count so the number in a search result
 * is always the number on the page. The layout template appends the brand.
 */
export function appListTitle(data: AppListPageData): string {
  return `Free Apps Like ${data.like}: ${data.apps.length} Options Compared`;
}

// ── The flowkey page's "other free flowkey alternatives" section (arm B) ──

const PIANO_MARVEL: ListedApp = {
  name: "Piano Marvel",
  url: "https://www.pianomarvel.com",
  summary:
    "A piano method built from lesson exercises, video lessons and a song library, with your playing scored as you go. Of the apps here that teach you and score you, its free plan is the largest.",
  instruments: "Piano.",
  instrumentsShort: "Piano",
  free: "A free plan with 150+ songs, 200+ lesson exercises, 25 video lessons, and performance feedback and scoring.",
  freeShort: "150+ songs, 200+ exercises, scoring",
  paid: "The paid plan widens that to 25,000+ songs, 1,200+ exercises and 200+ video lessons, and lets you upload your own music. Its pricing page showed $17.99 a month, or $129.99 billed yearly.",
  suits:
    "Someone who wants feedback on real pieces and would rather start on a large free plan than on a trial. Its FAQ asks for a MIDI keyboard and a computer, while its home page says it works with digital and acoustic pianos, so check what your piano needs first.",
  sources: ["https://www.pianomarvel.com/pricing", "https://www.pianomarvel.com/faq", "https://www.pianomarvel.com"],
};

const SIMPLY_PIANO_LISTED: ListedApp = {
  name: "Simply Piano",
  url: "https://www.hellosimply.com/simply-piano",
  summary:
    "Short lessons that listen to you play a real piano or keyboard and move you on when the notes are right, from the same company as Simply Guitar.",
  instruments: "Piano, on any acoustic or digital piano or keyboard.",
  instrumentsShort: "Piano",
  free: "The Piano Basics course, plus a short Touch Intro course played on an on-screen keyboard.",
  freeShort: "The Piano Basics course",
  paid: "A subscription opens the song library, tailored courses and the more advanced skills. Prices vary by country and are shown in the app, with monthly and yearly plans; the 7-day trial comes only with the yearly plan.",
  suits:
    "A beginner who wants instant feedback on every note from a phone or tablet propped on the music stand.",
  sources: [
    "https://piano-help.hellosimply.com/en/articles/11056528-what-can-i-access-for-free-in-simply-piano",
    "https://www.hellosimply.com/simply-piano",
    "https://piano-help.hellosimply.com/en/articles/2728030-subscribe-to-simply-piano",
  ],
};

const SKOOVE: ListedApp = {
  name: "Skoove",
  url: "https://www.skoove.com",
  summary:
    "Structured piano courses taken lesson by lesson, with support for a MIDI keyboard connected over USB or Bluetooth.",
  instruments: "Piano.",
  instrumentsShort: "Piano",
  free: "A free account (Skoove Basic) opens selected lessons from its courses.",
  freeShort: "Selected lessons, free account",
  paid: "The paid plan opens every course, over 400 lessons, and 1-on-1 support from its piano instructors. Its help centre lists 29.99 a month, 59.99 every three months or 149.99 a year (the same number in euros, dollars or pounds). A lifetime plan is offered through its support team.",
  suits:
    "Someone who wants a course to follow in order, and who likes the idea of asking a real instructor a question along the way.",
  sources: [
    "https://help.skoove.com/en/articles/5417607",
    "https://www.skoove.com/en/ios-faq",
  ],
};

const SYNTHESIA: ListedApp = {
  name: "Synthesia",
  url: "https://synthesiagame.com",
  summary:
    "Falling-note piano practice: the notes drop towards an on-screen keyboard as you play along. It plays any MIDI file, so almost any piece you can find as MIDI becomes something to practise.",
  instruments: "Piano or keyboard, with support for MIDI devices and lighted keyboards.",
  instrumentsShort: "Piano",
  free: "The free download is a demo. It plays some of the included songs, and songs you load from elsewhere carry a time limit until you unlock.",
  freeShort: "A demo with limits",
  paid: "A one-time unlock opens all the included songs, removes the demo limits and adds simple multi-track recording. No subscription. Its unlock page showed $39, on sale at $29.",
  suits:
    "Someone who reads falling notes more easily than sheet music, or who would rather pay once than every month. It runs on Windows, macOS, Android and iPad.",
  sources: [
    "https://synthesiagame.com/unlock",
    "https://synthesiagame.com/download",
    "https://synthesiagame.com/faq",
  ],
};

const MUSESCORE_STUDIO: ListedApp = {
  name: "MuseScore Studio",
  url: "https://musescore.org/en",
  summary:
    "Not a course: free, open source notation software. Open a score, hear it played back, slow the tempo down and loop the hard bars while you learn them.",
  instruments: "Any instrument you have a score for.",
  instrumentsShort: "Any, from a score",
  free: "All of it. MuseScore Studio is completely free with no limitations, under the GNU GPL open source licence.",
  freeShort: "Everything",
  paid: "Nothing to unlock in the notation app.",
  suits:
    "Someone learning from sheet music who wants a free way to hear a piece and practise it slowly on a computer. It is desktop only (Windows, macOS and Linux) and will not tell you what to learn.",
  sources: [
    "https://musescore.org/en",
    "https://musescore.org/en/download",
    "https://handbook.musescore.org/sound-and-playback/playback-controls",
  ],
};

/** Arm B: the section added to /compare/flowkey-alternative. */
export const FLOWKEY_OTHER_OPTIONS: OtherOptionsSection = {
  title: "Other free flowkey alternatives",
  intro: `Besides ours, these piano apps all have a free version or a free part, though some are limited. Facts were read on each app's own pages on ${LIST_CHECKED_ON}; prices are shown as those pages showed them and vary by region.`,
  apps: [PIANO_MARVEL, SIMPLY_PIANO_LISTED, SKOOVE, SYNTHESIA, MUSESCORE_STUDIO],
};

// ── /compare/apps-like-yousician (arm A) ──
//
// Ordered from the closest match to Yousician (teaches you and responds to your
// playing) to song tools. Yousician's own free account is not an entry: its pages
// did not state the free limits on the day, so the FAQ answers "is there a free
// Yousician" with only what its help centre says (free accounts exist; the paid
// plans are the ones with unlimited lessons; a 7-day trial of the top plan for new
// customers). Read on LIST_CHECKED_ON:
//   https://www.yousician.com
//   https://support.yousician.com/hc/en-us/articles/115005189525-Yousician-Premium-plans
//   https://support.yousician.com/hc/en-us/articles/360000336137
// Left out for want of a first-party fact: Fender Play (every page refused the
// fetch), Melodics (a 7-day trial, not a free plan), Musicca and Perfect Ear (theory
// and ear training, not an instrument course).

const PIANO_MARVEL_FOR_YOUSICIAN: ListedApp = {
  ...PIANO_MARVEL,
  summary:
    "The closest free match to Yousician for piano: lessons and songs that give feedback on your playing and score it, with much of that on the free plan.",
  free: "Its free plan includes 150+ songs, 200+ lesson exercises and 25 video lessons, and performance feedback and scoring come with it.",
  freeShort: "150+ songs, with scoring",
  paid: "Paying adds 25,000+ songs, 1,200+ exercises, 200+ video lessons and uploading your own music, at $17.99 a month or $129.99 a year as shown on its pricing page.",
  suits:
    "A piano learner who likes Yousician's play-and-get-scored loop and wants as much of it as possible without a subscription. Its pages differ on the setup (the FAQ asks for a MIDI keyboard and a computer, the home page mentions acoustic pianos too), so check yours is supported.",
};

const SIMPLY_GUITAR: ListedApp = {
  name: "Simply Guitar",
  url: "https://www.hellosimply.com/simply-guitar",
  summary:
    "Step-by-step guitar lessons and songs. Set your phone in front of you and play, and it recognises what you played and responds straight away, much as Yousician does.",
  instruments: "Acoustic or electric guitar. Its sister app, Simply Piano, covers piano.",
  instrumentsShort: "Guitar",
  free: "The first part of its Guitar Basics I course, which gets you comfortable with your first chords.",
  freeShort: "First part of Guitar Basics I",
  paid: "A subscription opens the rest of the lessons, the song library and the chord library. Its website did not list a price on the day we checked; the app shows it.",
  suits:
    "A beginner guitarist who wants the app to hear what they play and tell them when it is right, and who expects to pay once the free part runs out.",
  sources: [
    "https://guitar-help.hellosimply.com/en/articles/5849114-what-can-i-access-for-free-in-simply-guitar",
    "https://apps.apple.com/au/app/simply-guitar-learn-guitar/id1476695335",
  ],
};

const JUSTINGUITAR: ListedApp = {
  name: "JustinGuitar",
  url: "https://www.justinguitar.com",
  summary:
    "A complete guitar course taught on video by one teacher, plus hundreds of song tutorials. The website and the JustinGuitar app are separate, with separate pricing.",
  instruments: "Guitar, with some ukulele song lessons on the website.",
  instrumentsShort: "Guitar",
  free: "On the website, the beginner guitar course and many others: over 1,300 free lessons and over 800 song tutorials, with new free lessons added every week.",
  freeShort: "Over 1,300 lessons on the website",
  paid: "The app is free to download, and its Full Access subscription unlocks the whole song collection and the Guitar Learning Path. App prices are shown in the app stores.",
  suits:
    "Someone who learns best from a good teacher explaining things on video, and does not need the app to listen to them play.",
  sources: [
    "https://www.justinguitar.com/",
    "https://www.justinguitar.com/store/apps",
    "https://apps.apple.com/au/app/id1176125504",
  ],
};

const MUSIC_PRACTICE_LISTED: ListedApp = {
  name: "Music Practice",
  url: SITE_URL,
  ours: true,
  summary: `A practice plan rather than a song game. It picks the one skill you are ready for next, explains why it matters, has you practise it at gradually faster speeds, then brings it back after ${reviewLadderPhrase()} so it sticks.`,
  instruments: `Piano (${SKILL_NODE_COUNTS.piano} skills), electric guitar (${SKILL_NODE_COUNTS.guitar}) and drums (${SKILL_NODE_COUNTS.drums}).`,
  instrumentsShort: "Piano, electric guitar, drums",
  free: "All of it. It runs in the browser with no account, no ads and no daily limit, and its source is public under the MIT licence.",
  freeShort: "Everything, no account",
  paid: "There is no paid plan.",
  suits:
    "Someone who keeps asking what to practise tonight and wants the fundamentals in a sensible order. Not for you if you want a song library or an app that listens to you play: it has neither, and it is newer and smaller than everything else here.",
  sources: [REPO_URL],
};

const SONGSTERR: ListedApp = {
  name: "Songsterr",
  url: "https://www.songsterr.com",
  summary:
    "Not lessons: over a million guitar, bass and drum tabs (a simple diagram of which string and fret to play, or which drum to hit), with a player that scrolls and plays each one so you hear the part as you read it.",
  instruments: "Guitar, bass and drums.",
  instrumentsShort: "Guitar, bass, drums",
  free: "You can view and play back every tab. Playing along with the original recording pauses every 10 bars.",
  freeShort: "Every tab, with playback",
  paid: "Songsterr Plus adds unbroken play-along with the original recording, slowing a song down, looping a section, and printing and downloading tabs. The price sits behind sign-in on its website.",
  suits:
    "Someone who already plays a little and wants to learn particular songs note for note, including drummers.",
  sources: [
    "https://www.songsterr.com/plus",
    "https://apps.apple.com/au/app/id399211291",
  ],
};

const ULTIMATE_GUITAR: ListedApp = {
  name: "Ultimate Guitar",
  url: "https://www.ultimate-guitar.com",
  summary:
    "A huge library of chords and tabs, mostly written by its users, with official versions, courses and practice tools sold on top.",
  instruments: "Guitar, bass and ukulele.",
  instrumentsShort: "Guitar, bass, ukulele",
  free: "Over 2 million tabs and chords, with playlists, offline access and a left-handed mode.",
  freeShort: "2 million+ tabs and chords",
  paid: "Its paid plans add official tabs, auto-scroll, transposing, a chord library, and an in-app Practice Mode that listens to you play and shows the notes you missed. Its help centre did not list a price.",
  suits: "Someone who wants the chords to a song they already know, quickly, on any device.",
  sources: [
    "https://help.ultimate-guitar.com/en/articles/6741293-unlocking-musical-potential-a-guide-to-ultimate-guitar-s-subscription-options",
    "https://www.ultimate-guitar.com/pro/",
  ],
};

const CHORDIFY: ListedApp = {
  name: "Chordify",
  url: "https://chordify.net",
  summary:
    "The chords for almost any song, worked out for you and shown in time with the music, so you can play along from the first listen.",
  instruments: "Chords for guitar, piano, ukulele and mandolin.",
  instrumentsShort: "Guitar, piano, ukulele, mandolin",
  free: "Up to 2 songs a day on the website as a visitor, or 4 with a free account, with ads.",
  freeShort: "2 to 4 songs a day",
  paid: "A paid plan adds extras the free version lacks, such as uploading your own songs. Prices are on its website.",
  suits:
    "Someone who mostly wants to strum or play chords along to songs they like, and will learn the technique somewhere else.",
  sources: [
    "https://support.chordify.net/hc/en-us/articles/360020111898-How-do-I-get-my-free-songs",
    "https://support.chordify.net/hc/en-us/articles/360001945038-Is-Chordify-free",
  ],
};

const YOUSICIAN_LIST_APPS: readonly ListedApp[] = [
  PIANO_MARVEL_FOR_YOUSICIAN,
  SIMPLY_GUITAR,
  JUSTINGUITAR,
  MUSIC_PRACTICE_LISTED,
  SONGSTERR,
  ULTIMATE_GUITAR,
  CHORDIFY,
];

export const APPS_LIKE_YOUSICIAN: AppListPageData = {
  slug: "apps-like-yousician",
  path: "/compare/apps-like-yousician",
  like: "Yousician",
  description: `${YOUSICIAN_LIST_APPS.length} apps like Yousician for piano, guitar, bass and drums: what each teaches, what is actually free, and what costs money. Checked December 2026.`,
  keywords: [
    "apps like yousician",
    "free apps like yousician",
    "apps like yousician but free",
    "yousician alternatives",
    "apps similar to yousician",
    "free yousician alternatives",
  ],
  eyebrow: "Apps like Yousician",
  h1: "Free apps like Yousician",
  lede: `${YOUSICIAN_LIST_APPS.length} apps that do some of what Yousician does, with what each gives you without paying and what costs money. One of them, Music Practice, is ours, and it is labelled.`,
  intro: `Ordered from apps that teach you and listen to your playing, to apps that give you songs to play along with. JustinGuitar and Music Practice sit in the middle: they teach, but do not listen. Every fact was read on the app's own site, help centre or store listing on ${LIST_CHECKED_ON}, and prices are shown as those pages showed them; they vary by region. We make Music Practice. Nobody paid to be on this list.`,
  tableCaption: "Free apps like Yousician: the instruments each covers and what it gives you without paying.",
  listTitle: "The list",
  apps: YOUSICIAN_LIST_APPS,
  choosing: [
    "If what you like about Yousician is being told when you got a note right, start with the apps that listen: Piano Marvel for piano, Simply Guitar for guitar.",
    "The free part of Simply Guitar runs out early, after the first part of its beginner course. Piano Marvel's free plan lasts much longer.",
    "If you want to be taught rather than scored, JustinGuitar's free website course is where many guitarists start. Music Practice gives you a practice plan for piano, guitar or drums that keeps track of what to review, and it does not listen to you play.",
    "If you already play a little and want songs, Songsterr, Ultimate Guitar and Chordify all have a useful free version. None of them teaches technique in order, so they pair well with one of the courses above.",
  ],
  headToHead: {
    title: "Music Practice vs Yousician, head to head",
    text: "If it is down to Music Practice or Yousician, the comparison page puts the two side by side: price, instruments, how each decides what you learn next, and where Yousician is stronger.",
    href: "/compare/yousician-alternative",
    label: "Read Music Practice vs Yousician",
  },
  faqs: [
    {
      question: "Is there a free version of Yousician?",
      answer:
        "In a limited form. Yousician has free accounts, and its own help centre describes the paid plans as the ones with unlimited lessons for guitar, piano, bass, ukulele and singing. New customers can also try its top plan for 7 days. Its own pages did not state the free limits when we checked, so we have not listed them. If the free account covers what you need, you may not need anything on this list.",
    },
    {
      question: "Which free app is most like Yousician?",
      answer:
        "For piano, Piano Marvel: its free plan gives feedback on your playing and scores it, much as Yousician does. For guitar, Simply Guitar listens to you play too, but only the first part of its beginner course is free. Nothing here matches Yousician's mix of instruments, scoring and songs entirely for free.",
    },
    {
      question: "Do any of these listen to me play?",
      answer:
        "Piano Marvel and Simply Guitar give feedback on your playing in their free parts. Ultimate Guitar's Practice Mode listens too, but only on a paid plan and only in its app. Music Practice does not listen to you at all; it tells you what to practise and why.",
    },
    {
      question: "Is Music Practice really free?",
      answer:
        "Yes. We make it, so weigh that, but it has no paid plan, no ads and no account, and its source is public on GitHub under the MIT licence. What it does not have is a song library or any way of hearing you play.",
    },
  ],
  related: [
    { href: "/guitar", label: "The free electric guitar curriculum" },
    { href: "/piano", label: "The free piano curriculum" },
    { href: "/drums", label: "The free drums curriculum" },
    { href: "/compare/flowkey-alternative", label: "Music Practice vs flowkey, with other free piano options" },
    { href: "/about", label: "Why this app exists" },
  ],
};

/** Every list page, keyed by slug. Its routes are `COMPARE_LIST_ROUTES` in `lib/seo.ts`. */
export const APP_LISTS: Record<string, AppListPageData> = {
  [APPS_LIKE_YOUSICIAN.slug]: APPS_LIKE_YOUSICIAN,
};
