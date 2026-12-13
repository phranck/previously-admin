/* How fast a part of a run goes, read off successive looks at its record.
 *
 * The helper's record (`SetupProgress`) says how much of a part is done and
 * never how fast it goes. Whoever watches a run looks at the record again and
 * again, so the rate is there to be had from two looks and the time between
 * them. This unit works it out and knows nothing of a window: it is handed
 * each look with its time and answers with a number.
 */

/** @typedef {import("../answers.js").SetupProgress} SetupProgress */

/** Over how long the rate is taken, in milliseconds: from the newest look
 *  that is at least this old, or from the first one while none is, to the
 *  newest. Several seconds, because a record is written at most twice a
 *  second and looked at as often, so a shorter stretch holds too few looks
 *  for a steady figure. It is also how long a part may stand still before
 *  the meter knows no rate. */
const RATE_OVER_MS = 5000;

/** The milliseconds in a second, which is what a rate is counted per. */
const MS_IN_A_SECOND = 1000;

/** How many looks a rate needs at the least: one to count from and one to
 *  count to. */
const LOOKS_FOR_A_RATE = 2;

/**
 * One look the meter keeps: a look whose `done` differed from the one before.
 * @typedef {object} Look
 * @property {number} at - When it was taken, in the milliseconds the meter
 *   is handed.
 * @property {number} done - The part's `done` then, in bytes. Below zero
 *   while an archive unpacks on a backend that counts what is written minus
 *   the archive's size, so only the difference of two is ever used.
 */

/**
 * What a meter is handed with every look at a run going on, and what it
 * answers.
 * @callback RateMeter
 * @param {SetupProgress} progress - The record as that look found it.
 * @param {number} at - When the look was taken, in milliseconds on a clock
 *   that only runs forward, such as `performance.now()`.
 * @returns {number | null} The bytes the part gains in a second, over the
 *   last `RATE_OVER_MS`. Null where no rate is known: the step says nothing
 *   of a part, fewer than two looks differ, the two were taken in the same
 *   instant, or the part has stood still for longer than `RATE_OVER_MS`.
 */

/**
 * Says which part of which run a record is about.
 * @param {SetupProgress} progress - The record.
 * @returns {string} The run by the moment it started, the step and what the
 *   part is doing, as one name. Two records with the same name count the
 *   same thing, so their `done` can be compared.
 */
function partOf(progress) {
  return [progress.started_at, progress.step, progress.part?.doing].join(" ");
}

/**
 * Makes a meter for the runs one window watches.
 * @returns {RateMeter} The meter. It keeps the looks it was handed, and it
 *   starts its measurement again with a look at another run, another step or
 *   another `doing`, with a `done` that goes back, and after a step that
 *   says nothing of a part.
 *
 * Only looks whose `done` differs from the one before are kept. A record
 * written twice a second and looked at twice a second is found unchanged
 * every so often, and counting that look as time without bytes would halve
 * the rate for a moment and double it at the next.
 */
function rateMeter() {
  /** The looks kept, oldest first. @type {Look[]} */
  let looks = [];
  /** Which part they are of, as `partOf` names it, or null before the first
   *  look. @type {string | null} */
  let measured = null;

  return (progress, at) => {
    const part = progress.part;
    if (!part) {
      looks = [];
      return null;
    }

    const newest = looks.at(-1);
    if (partOf(progress) !== measured || (newest && part.done < newest.done)) {
      measured = partOf(progress);
      looks = [];
    }
    if (looks.at(-1)?.done !== part.done) looks.push({ at, done: part.done });

    /* The newest look that is old enough becomes the first, and the ones
       before it go. Two stay whatever their age, so a part that moves less
       often than every `RATE_OVER_MS` still has a rate between its moves. */
    while (looks.length > LOOKS_FOR_A_RATE && at - looks[1].at >= RATE_OVER_MS) {
      looks.shift();
    }

    const [first, last] = [looks[0], looks[looks.length - 1]];
    if (looks.length < LOOKS_FOR_A_RATE || last.at <= first.at
        || at - last.at > RATE_OVER_MS) return null;
    return (last.done - first.done) / ((last.at - first.at) / MS_IN_A_SECOND);
  };
}

export { RATE_OVER_MS, rateMeter };
