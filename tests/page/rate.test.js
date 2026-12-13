/**
 * How fast a part of a run goes, as the meter reads it off successive looks
 * at the helper's record.
 *
 * No page is laid: the meter is handed records and times and answers with
 * bytes per second, so every case here is a list of looks and the rate the
 * last of them gives.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { RATE_OVER_MS, rateMeter } from "../../interface/app/rate.js";

/** A megabyte, as the interface counts one. */
const MB = 1e6;

/** A second, in the milliseconds a look is timed in. */
const SECOND = 1000;

/** A run going on, as the helper writes it, at its second step of three. */
const RUNNING = {
  do: "fetch", system: "nextstep-3.3", machine: "nextcube-turbo", started_at: 1791800000,
  done: 2, of: 3, undone: [], changed: [], part: null,
  finished_at: null, ok: null, step: "system", failed: null,
};

/**
 * A look at that run while it unpacks.
 * @param {number} megabytes - How much of the part is done.
 * @param {object} [differs] - What this look says differently, of the run or
 *   of its part.
 * @param {object} [differs.run] - Members of the record.
 * @param {object} [differs.part] - Members of its part.
 * @returns {object} The record.
 */
function unpacking(megabytes, { run = {}, part = {} } = {}) {
  return {
    ...RUNNING, ...run,
    part: { done: megabytes * MB, of: 2000 * MB, doing: "unpacking", ...part },
  };
}

/**
 * Hands a new meter one look after the other.
 * @param {Array<[object, number]>} looks - Each record with the seconds at
 *   which it was looked at.
 * @returns {number | null} What the meter answered to the last of them, in
 *   megabytes per second, or null where it knew no rate.
 */
function rateAfter(looks) {
  const meter = rateMeter();
  let rate = null;
  for (const [progress, seconds] of looks) rate = meter(progress, seconds * SECOND);
  return rate === null ? null : rate / MB;
}

test("one look gives no rate", () => {
  assert.equal(rateAfter([[unpacking(0), 0]]), null);
});

test("two looks whose done differs give the bytes per second between them", () => {
  assert.equal(rateAfter([[unpacking(0), 0], [unpacking(10), 2]]), 5);
});

test("a done below zero counts by what it gained", () => {
  assert.equal(rateAfter([[unpacking(-30), 0], [unpacking(-10), 1]]), 20);
});

test("a look whose done stands still leaves the rate as it was", () => {
  assert.equal(rateAfter([
    [unpacking(0), 0], [unpacking(10), 1], [unpacking(10), 1.5],
  ]), 10);
});

test("the time a done stood still is not lost to the next rate", () => {
  assert.equal(rateAfter([
    [unpacking(0), 0], [unpacking(10), 1], [unpacking(10), 1.5], [unpacking(20), 2],
  ]), 10);
});

test("the rate is taken over the last few seconds, not over the whole part", () => {
  /* A hundred megabytes in the first second, and one a second from there. */
  const looks = [[unpacking(0), 0]];
  for (let second = 1; second <= 2 + RATE_OVER_MS / SECOND; second += 1) {
    looks.push([unpacking(99 + second), second]);
  }

  assert.equal(rateAfter(looks), 1);
});

test("a part that has stood still for longer than that gives no rate", () => {
  const moved = [[unpacking(0), 0], [unpacking(10), 1]];
  const still = 1 + RATE_OVER_MS / SECOND;

  assert.equal(rateAfter([...moved, [unpacking(10), still]]), 10);
  assert.equal(rateAfter([...moved, [unpacking(10), still + 0.001]]), null);
});

test("a part that moves again is measured from its last move", () => {
  const moved = [[unpacking(0), 0], [unpacking(10), 1]];
  const again = 3 + RATE_OVER_MS / SECOND;

  assert.equal(rateAfter([...moved, [unpacking(24), again]]), 14 / (again - 1));
});

test("two looks in the same instant give no rate", () => {
  assert.equal(rateAfter([[unpacking(0), 1], [unpacking(10), 1]]), null);
});

/** What starts the measurement again, each as the look that follows two looks
 *  ten megabytes and one second apart, one second after them. */
const STARTS_AGAIN = [
  { name: "a new run", look: unpacking(20, { run: { started_at: 1791800900 } }) },
  { name: "another step", look: unpacking(20, { run: { done: 3, step: "configuration" } }) },
  { name: "another doing", look: unpacking(20, { part: { doing: "copying" } }) },
  { name: "a done that goes back", look: unpacking(5) },
];

for (const { name, look } of STARTS_AGAIN) {
  test(`${name} starts the measurement again`, () => {
    const before = [[unpacking(0), 0], [unpacking(10), 1]];

    assert.equal(rateAfter([...before, [look, 2]]), null);
    /* And what follows is measured from that look on. */
    const next = { ...look, part: { ...look.part, done: look.part.done + 3 * MB } };
    assert.equal(rateAfter([...before, [look, 2], [next, 3]]), 3);
  });
}

test("a step that says nothing of a part gives no rate and starts it again", () => {
  const before = [[unpacking(0), 0], [unpacking(10), 1]];

  assert.equal(rateAfter([...before, [RUNNING, 2]]), null);
  assert.equal(rateAfter([...before, [RUNNING, 2], [unpacking(20), 3]]), null);
});
