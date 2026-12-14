/** Workspace groups follow the visible machine entry and the front window. */
import { test } from "node:test";
import assert from "node:assert/strict";

import { RUNNING_STATUS, answering, layThePage, never } from "./page.js";

answering(never);
layThePage();
const { drawStatus } = await import("../../interface/app/status.js");

/** The visible rows in order, with a bar for each gap. */
function rows(menu) {
  return [...menu.children]
    .filter((row) => !row.hidden && !row.classList.contains("title"))
    .map((row) => row.getAttribute("role") === "separator" ? "|"
      : row.getAttribute("name") ?? row.getAttribute("opens"));
}

test("Workspace keeps both groups apart with or without a machine", () => {
  const menu = document.querySelector('nx-menu[name="menu"]');
  const rest = ["|", "files", "activity", "log", "|", "preferences", "password"];
  drawStatus(RUNNING_STATUS);
  assert.deepEqual(rows(menu), ["about-previously", "pi", "about", ...rest]);

  drawStatus(null);
  assert.deepEqual(rows(menu), ["about-previously", "pi", ...rest]);

  menu.showFor("terminal", "Terminal");
  // Without a file tree the application has no About entry yet.
  assert.deepEqual(rows(menu), ["quit"]);
  menu.showFor("", "Workspace");
  assert.deepEqual(rows(menu), ["about-previously", "pi", ...rest]);
});
