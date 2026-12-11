/**
 * The Activity stream across a link that dropped without a word, started the
 * way a browser starts the page.
 *
 * A link lost across a sleep of the computer or a Wi-Fi drop leaves the
 * stream half open: no event, no end and no error arrives, and the board
 * answers from the same boot afterwards, so nothing that waits for another
 * boot opens the stream again. The page has to notice the silence itself.
 *
 * The clock and the polls are mocked, so the test moves the clock instead of
 * waiting for it.
 */
import { mock, test } from "node:test";
import assert from "node:assert/strict";

import { startThePage } from "./boot.js";
import { RUNNING_STATUS, json, never, settled } from "./served.js";
import { Stream } from "./stream.js";

/** One reading of the cores, as the service sends it. */
const CORES = JSON.stringify({ cores: [10, 80, 5, 2] });

/** How the page's look at the stream's refusal is answered: never, as a board
 *  that is away answers a request that went out into its absence. */
let answerTheStream = never;

globalThis.EventSource = Stream;
mock.timers.enable({ apis: ["setInterval", "Date"] });

await startThePage(null, async (route) => {
  if (route.startsWith("/api/status")) return json(RUNNING_STATUS);
  if (route.startsWith("/api/activity/stream")) return answerTheStream();
  return never();
});
await settled();

const { STREAM_SILENT_MS } = await import("../../interface/app/activity.js");

/** Opens Activity Monitor, as a double click on its application does.
 *  @returns {Promise<Stream>} The stream it opened. */
async function openActivity() {
  /** @type {import("../../interface/nextstep.js").NxWindow} */
  (document.querySelector('nx-window[name="activity"]')).open();
  await settled();
  const stream = Stream.opened.at(-1);
  assert.ok(stream);
  return stream;
}

/**
 * Moves the clock on, a second at a time, and lets what that started run.
 * @param {number} ms - How far.
 */
async function wait(ms) {
  for (let gone = 0; gone < ms; gone += 1000) {
    mock.timers.tick(1000);
    await settled();
  }
}

test("a stream that keeps saying something is left open", async () => {
  const stream = await openActivity();
  for (let second = 0; second < 3 * STREAM_SILENT_MS / 1000; second += 1) {
    stream.send("cores", CORES);
    await wait(1000);
  }
  assert.equal(Stream.opened.at(-1), stream);
  assert.notEqual(stream.readyState, Stream.CLOSED);
});

test("a stream that falls silent on the same boot is closed and opened again", async () => {
  const stream = await openActivity();
  stream.send("cores", CORES);
  await wait(STREAM_SILENT_MS + 1000);

  assert.equal(stream.readyState, Stream.CLOSED);
  const again = Stream.opened.at(-1);
  assert.notEqual(again, stream);
  assert.notEqual(again?.readyState, Stream.CLOSED);
});

test("a stream that broke while the look at its refusal hangs is opened again", async () => {
  const stream = await openActivity();
  answerTheStream = never;
  stream.readyState = Stream.CLOSED;
  stream.send("error");
  await wait(STREAM_SILENT_MS + 1000);

  const again = Stream.opened.at(-1);
  assert.notEqual(again, stream);
  assert.notEqual(again?.readyState, Stream.CLOSED);
});
