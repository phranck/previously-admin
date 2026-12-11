/**
 * The look at a replacement under way, started the way a browser starts the
 * page, while the board does not answer.
 *
 * A replacement restarts the board, and the page looks at it every
 * `WATCHING_MS` meanwhile. A look that waits for a board that is away must not
 * gather another every half second, because a browser holds only a few
 * connections to one address, and the looks would take them from the status
 * poll that notices the board coming back.
 */
import { mock, test } from "node:test";
import assert from "node:assert/strict";

import { startThePage } from "./boot.js";
import { RUNNING_STATUS, json, never, settled } from "./served.js";

/** How many times the page has asked `/api/update`. */
let updateReads = 0;

/** A replacement under way, as the helper writes it: the second of three
 *  steps, not finished. */
const RUNNING_REPLACEMENT = {
  installed: "0.2.1",
  published: "0.2.2",
  newer: true,
  automatic: false,
  progress: {
    do: "update", system: null, machine: null, started_at: 1791800000,
    done: 2, of: 3, finished_at: null, ok: null, failed: null, step: "install", part: null,
  },
};

mock.timers.enable({ apis: ["setInterval"] });

await startThePage(null, async (route) => {
  if (route.startsWith("/api/status")) return json(RUNNING_STATUS);
  if (route.startsWith("/api/update")) {
    updateReads += 1;
    return never();
  }
  return never();
});
await settled();

const { WATCHING_MS, drawTheUpdate } = await import("../../interface/app/update.js");

test("a look at the replacement waits for the one before it", async () => {
  drawTheUpdate(/** @type {any} */ (RUNNING_REPLACEMENT));
  const before = updateReads;
  for (let look = 0; look < 10; look += 1) {
    mock.timers.tick(WATCHING_MS);
    await settled();
  }
  assert.equal(updateReads, before + 1);
});
