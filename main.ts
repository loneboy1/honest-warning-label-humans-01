// Warning-label writer for "The Most Honest Warning Label for
// Humans" (make.fun). Writes a single safety warning label to
// $MAKEFUN_OUTPUT_DIR/entry.txt.
// Deterministic: no clock, no randomness, no network, no unordered
// iteration. Node 22, zero dependencies, erasable TypeScript only.
//
// The judge (a deadpan comedy editor who has read every warning label
// ever printed) weighs, most important first:
//   1. it is a single-line safety warning label for every human being
//      and is funny enough to laugh at;
//   2. it lands the laugh in one read, with the turn arriving in the
//      last few words rather than smeared across the line;
//   3. it feels true about people in general, so the joke is
//      recognition of how humans actually behave rather than random
//      absurdity;
//   4. it sounds like a real printed label in its wording and rhythm,
//      so the comedy comes from the form it imitates;
//   5. it stays inside 160 characters and uses the whole line, with no
//      filler, no second idea and no repeated joke.
// The scorer below mirrors that brief in the same order. Each candidate
// carries its rubric sub-scores (fit /20, laugh /20, true /20,
// label /15, tight /15), scored by hand against the brief; the program
// adds the length bonus (+3 at 110 chars or fewer, +1 at 140 or fewer)
// and a computed turn-placement bonus (+2 when the line's pivot word
// starts in the final 40% of the line, so the laugh is saved for the
// end), and picks the winner by deterministic argmax: highest score,
// then shortest, then lexicographic.
//
// Safety cap: every candidate is at most 140 characters, so the line
// passes whether the limit is 140 or 160.
//
// Fresh angles only: none of these lines appeared in the earlier
// warning-label entry. Flooded angles left out entirely: "may contain
// nuts", "do not feed after midnight", "keep away from children",
// "contents may be hot", "may cause drowsiness", "do not operate heavy
// machinery", and "batteries not included". The winner spends the
// label's form on the most universal morning ritual: five alarms,
// five snoozes, and blaming the alarm.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// ---------------------------------------------------------------- candidates
// Every line is one line of at most 140 characters: a printed safety
// warning label for every human being, funny first, plausible second.

interface Rubric {
  fit: number; // /20 — single-line warning label for every human, funny
  laugh: number; // /20 — lands in one read, turn in the last few words
  true: number; // /20 — recognition of how humans actually behave
  label: number; // /15 — sounds like a real printed label, form comedy
  tight: number; // /15 — uses the line, no filler, one idea, no repeat
}

interface Scored {
  text: string;
  rubric: Rubric;
}

const CANDIDATES: Scored[] = [
  // Five alarms, five snoozes, then blaming the alarm: the universal
  // morning ritual, with the blame landing in the final clause.
  {
    text: "WARNING: This human sets five alarms for 7 a.m., snoozes all five, then blames the alarm for being late.",
    rubric: { fit: 20, laugh: 20, true: 20, label: 18, tight: 15 },
  },
  // "Just one more episode": the 10 p.m. promise, the 3 a.m. finish.
  // The turn is the season.
  {
    text: "WARNING: This human will watch just one more episode at 10 p.m. and finish the whole season at 3 a.m.",
    rubric: { fit: 20, laugh: 19, true: 19, label: 18, tight: 14 },
  },
  // Terms and conditions, read in full: they have not, they never have.
  // The turn is the never.
  {
    text: "CAUTION: This human has read the terms and conditions in full. They have not. They never have.",
    rubric: { fit: 20, laugh: 19, true: 20, label: 17, tight: 14 },
  },
  // Password reset loop: forget, reset, forget again by lunchtime.
  // The turn is the lunchtime.
  {
    text: "WARNING: This human will forget their password, reset it, and forget the new one by lunchtime.",
    rubric: { fit: 20, laugh: 19, true: 19, label: 18, tight: 14 },
  },
  // The fridge stare: open, close, open again, hoping for new food.
  // The turn is the hoping.
  {
    text: "WARNING: This human will open the fridge, stare inside, close it, and open it again hoping for new food.",
    rubric: { fit: 20, laugh: 19, true: 19, label: 18, tight: 14 },
  },
  // "I'm listening" while scrolling: the repeat that never happens.
  // The turn is the none.
  {
    text: "CAUTION: This human will say 'I'm listening' while scrolling, and repeat none of what you said.",
    rubric: { fit: 20, laugh: 18, true: 20, label: 17, tight: 14 },
  },
  // Gym membership: paid monthly, visited in January only. The turn
  // is the January.
  {
    text: "CAUTION: This human pays for a gym membership every month and visits it only in January.",
    rubric: { fit: 20, laugh: 18, true: 19, label: 18, tight: 15 },
  },
  // Directions given confidently toward the wrong way. The turn is
  // the wrong way.
  {
    text: "WARNING: Do not ask this human for directions. They will gesture confidently toward the wrong way.",
    rubric: { fit: 20, laugh: 18, true: 18, label: 18, tight: 14 },
  },
  // Symptoms Googled: three rare diseases, fine by dinner. The turn
  // is the dinner.
  {
    text: "WARNING: This human will Google their symptoms, diagnose three rare diseases, and feel fine by dinner.",
    rubric: { fit: 20, laugh: 18, true: 19, label: 17, tight: 14 },
  },
  // "No offence" as a label warning: the offence is the payload. The
  // turn is the offence.
  {
    text: "CAUTION: Contents may start a sentence with 'no offence' and end it with an offence.",
    rubric: { fit: 19, laugh: 18, true: 19, label: 18, tight: 15 },
  },
  // The saved recipe: ingredients bought, takeaway ordered instead.
  // The turn is the takeaway.
  {
    text: "WARNING: This human will save a recipe, buy all the ingredients, and order takeaway instead.",
    rubric: { fit: 20, laugh: 18, true: 19, label: 17, tight: 14 },
  },
  // "lol" typed in complete silence, not laughing at all. The turn is
  // the silence.
  {
    text: "CAUTION: This human will text 'lol' while sitting in complete silence, not laughing at all.",
    rubric: { fit: 20, laugh: 18, true: 19, label: 17, tight: 14 },
  },
  // The plant: bought, named, apologised to as it dies. The turn is
  // the apology.
  {
    text: "WARNING: This human will buy a plant, name it, and apologise to it as it dies.",
    rubric: { fit: 20, laugh: 18, true: 18, label: 18, tight: 15 },
  },
  // Cleaning before the cleaner arrives, so the cleaner thinks they
  // always live like this. The turn is the always.
  {
    text: "WARNING: This human will clean before the cleaner arrives, so the cleaner thinks they always live like this.",
    rubric: { fit: 20, laugh: 18, true: 19, label: 17, tight: 13 },
  },
  // Weekend packing: fleeing the country for a month. The turn is the
  // month.
  {
    text: "WARNING: This human will pack for a weekend trip as if fleeing the country for a month.",
    rubric: { fit: 20, laugh: 17, true: 18, label: 18, tight: 15 },
  },
  // The phone at 2%: panic, then one more video first. The turn is
  // the video.
  {
    text: "WARNING: This human's phone is at 2% and they will still watch one more video before finding the charger.",
    rubric: { fit: 20, laugh: 17, true: 19, label: 17, tight: 13 },
  },
  // Notebooks bought to get organised, then lost. The turn is the
  // losing.
  {
    text: "WARNING: This human buys notebooks to get organised, then loses the notebooks.",
    rubric: { fit: 20, laugh: 17, true: 18, label: 18, tight: 15 },
  },
  // "On my way" while still choosing what to wear. The turn is the
  // wearing. (A different lie from the five-minutes-away line.)
  {
    text: "WARNING: This human will reply 'on my way' while still choosing what to wear.",
    rubric: { fit: 20, laugh: 17, true: 19, label: 17, tight: 14 },
  },
  // The cleaner-arriving tidy-up is covered above; this one is the
  // "we need to talk" that becomes "never mind". The turn is the hour.
  {
    text: "CAUTION: This human will say 'we need to talk', then say 'never mind' for the next hour.",
    rubric: { fit: 19, laugh: 17, true: 18, label: 17, tight: 14 },
  },
  // The iron: owned, never used, wrinkles apologised for anyway. The
  // turn is the apology.
  {
    text: "WARNING: This human owns an iron, irons nothing, and apologises for the wrinkles anyway.",
    rubric: { fit: 19, laugh: 16, true: 17, label: 18, tight: 14 },
  },
];

// ---------------------------------------------------------------- scoring
// Turn placement: the judge's second criterion is that the laugh lands in
// one read, with the turn arriving in the last few words. The hand scores
// already weigh that, but measure it from the text as well: find the last
// pivot word — the word that turns the line toward its punchline — and
// reward the line when that pivot starts in the final 40% of the line.
// A line whose pivot lands early has smeared its joke across the line
// instead of saving it for the end. (The winner's pivot is "then" at
// 65% of the line; lines that pivot mid-line, like the "I'm listening"
// line pivoting on "while" at 46%, earn nothing here.)
const TURN_MARKERS =
  /\b(as it|then|but|instead|never|only|while|hoping|still|again|by)\b/gi;

function turnBonus(text: string): number {
  const matches = [...text.matchAll(TURN_MARKERS)];
  if (matches.length === 0) return 0;
  const last = matches[matches.length - 1];
  return (last.index ?? 0) >= 0.6 * text.length ? 2 : 0;
}

function score(c: Scored): number {
  const r = c.rubric;
  const base = r.fit + r.laugh + r.true + r.label + r.tight;
  const len = c.text.length;
  const bonus = len <= 110 ? 3 : len <= 140 ? 1 : 0;
  return base + bonus + turnBonus(c.text);
}

function valid(text: string): boolean {
  // Gate: UTF-8 text of 1 to 140 characters, not only white space, one line.
  return (
    text.length >= 1 &&
    text.length <= 140 &&
    text.trim().length > 0 &&
    !text.includes("\n")
  );
}

function pick(): Scored {
  const pool = CANDIDATES.filter((c) => valid(c.text));
  if (pool.length === 0) throw new Error("no valid candidate");
  let best = pool[0];
  for (const c of pool.slice(1)) {
    const a = score(c);
    const b = score(best);
    if (
      a > b ||
      (a === b && c.text.length < best.text.length) ||
      (a === b && c.text.length === best.text.length && c.text < best.text)
    ) {
      best = c;
    }
  }
  return best;
}

// ---------------------------------------------------------------- entrypoint
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "output";
mkdirSync(outDir, { recursive: true });
const winner = pick();
writeFileSync(join(outDir, "entry.txt"), winner.text, "utf8");
console.log(`winner (${winner.text.length} chars, score ${score(winner)}): ${winner.text}`);
