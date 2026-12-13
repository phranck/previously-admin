/* How far a run of the privileged helper has got, as the Installer and the
 * update both show it while it runs.
 *
 * The helper writes the same record for both (`SetupProgress`): which step of
 * how many, and for a step that knows, how much of how much it has done. Each
 * window says that in the same words and fills its trough the same way, and
 * keeps to itself what it shows around them, such as the step's name and when
 * the trough is there at all. How fast a part goes is not in the record. A
 * window that measures it (`rate.js`) hands the rate over with the record.
 */

import { t } from "../strings.js";
import { perSecond, sized } from "./words.js";

/** @typedef {import("../answers.js").SetupProgress} SetupProgress */

/** A whole in per cent, as a trough's width is written: `100`. */
const WHOLE_PERCENT = 100;

/**
 * How much of a run is done.
 * @param {SetupProgress} progress - What the helper wrote of a run going on.
 * @returns {number} The share of the whole, from 0 to 1: the steps before this
 *   one, and as much of this one as it knows of. A step without a part, or
 *   with a part of no size, counts as just begun, and a part past its size as
 *   done.
 *
 * Two measures in one bar, because a download and an unpack are the steps that
 * take the minutes, and they are the ones that know how far they are.
 */
function shareDone(progress) {
  const through = progress.part?.of ? progress.part.done / progress.part.of : 0;
  return (progress.done - 1 + Math.min(1, through)) / progress.of;
}

/** What a part is doing whose sentence says how fast it goes, as the record's
 *  `part.doing` names it: `"unpacking"`. A part doing anything else is said
 *  without a rate, whatever rate is handed over. */
const RATED_DOING = "unpacking";

/**
 * Says what a step's part is doing and how much of how much, and for a part
 * that is unpacking, how fast where that is known.
 * @param {NonNullable<SetupProgress["part"]>} part - The part of the step
 *   going on.
 * @param {number | null | undefined} rate - The bytes the part gains in a
 *   second, or null or undefined where no rate is known.
 * @returns {string} The sentence `installer.doing.` and `part.doing` name. For
 *   a part doing `RATED_DOING` with a rate it is
 *   `installer.doing.unpacking.rated` instead, the same sentence with the rate
 *   in brackets before its full stop.
 */
function partSaid(part, rate) {
  const amounts = { done: sized(part.done, true), of: sized(part.of, true) };
  return part.doing === RATED_DOING && rate !== null && rate !== undefined
    ? t("installer.doing.unpacking.rated", { ...amounts, rate: perSecond(rate) })
    : t(`installer.doing.${part.doing}`, amounts);
}

/**
 * Says which step of how many, and what that step is doing at this moment,
 * how much of how much, and how fast where that is said (`partSaid`).
 * @param {SetupProgress} progress - What the helper wrote of a run going on.
 * @param {number | null} [rate] - The bytes the part gains in a second, as a
 *   meter of `rate.js` answers, or null where no rate is known, which is also
 *   what leaving it out means.
 * @returns {string} The sentences, parted by a space; the step's alone where
 *   it says nothing of a part.
 *
 * One step can fetch, unpack and then move, and a bar on its own says none of
 * that.
 */
function howFar(progress, rate) {
  return [
    t("installer.step", { done: progress.done, of: progress.of }),
    progress.part ? partSaid(progress.part, rate) : "",
  ].filter(Boolean).join(" ");
}

/**
 * Fills a trough's bar as far as the run has got (`shareDone`).
 * @param {HTMLElement} fill - The bar inside the trough.
 * @param {SetupProgress} progress - What the helper wrote of a run going on.
 */
function fillTheTrough(fill, progress) {
  fill.style.width = `${Math.round(shareDone(progress) * WHOLE_PERCENT)}%`;
}

export { shareDone, howFar, fillTheTrough };
