/**
 * Every application's menu opens with an entry about it, and that entry puts
 * up its About panel: the application's picture, its name in words, its own
 * version and the copyright. The panel about this tool names the product the
 * backend says it is, the product's version and the interface's own version.
 * An application's picture is an icon in the panel's raised well, and this
 * tool's is the product's mark, which stands on its own with no well round it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import { answering, json, layThePage, never, settled } from "./page.js";

/** The tree as GET /api/files answers it, with two applications whose
 *  versions differ from each other and from this tool's. */
const TREE = {
  name: "Previously", icon: "home", path: "/", kind: "folder", writable: true,
  entries: [{
    name: "Apps", icon: "folder", path: "/Apps", kind: "folder", writable: false,
    entries: [
      {
        name: "Grab.app", label: "app.grab", icon: "Grab", path: "/Apps/Grab.app",
        kind: "application", opens: "grab", version: "2.3.4",
      },
      {
        name: "Terminal.app", label: "app.terminal", icon: "Terminal",
        path: "/Apps/Terminal.app", kind: "application", opens: "terminal", version: "1.0.7",
      },
    ],
  }],
};

/** What GET /api/pi answers with, as far as the panel about this tool reads
 *  it. Changed by a test that needs another backend. */
let pi = { version: "0.2.1+3.gabc1234", product: "Previously BM" };

answering((route) => {
  if (route.startsWith("/api/files")) return Promise.resolve(json(TREE));
  if (route.startsWith("/api/pi")) return Promise.resolve(json(pi));
  return never();
});

layThePage();
const { heardCapabilities } = await import("../../interface/app/capabilities.js");
const { drawMachines } = await import("../../interface/app/viewer.js");
const { drawTheMenu, watchTheFrontWindow } = await import("../../interface/app/menu.js");
const { t } = await import("../../interface/strings.js");
const { showWhatThisIs } = await import("../../interface/app/about.js");
const { INTERFACE_VERSION } = await import("../../interface/version.js");

/* A backend with a terminal, so the Terminal is one
   of the applications the menu knows. */
heardCapabilities({ capabilities: { terminal: true, setup: ["install", "update", "remove", "fetch", "forget"] } });

/**
 * Lays the page, lets the tree arrive, and wires the menu to it.
 * @returns {Promise<void>}
 */
async function loadThePage() {
  layThePage();
  await drawMachines();
  watchTheFrontWindow();
}

/** @returns {Element[]} The main menu's entries that are showing. */
function showing() {
  return [...document.querySelectorAll('nx-menu[name="menu"] > nx-menu-item')]
    .filter((entry) => !entry.hidden);
}

test("the menu of the application in front opens with the entry about it", async () => {
  await loadThePage();

  drawTheMenu("grab");

  const [first] = showing();
  assert.equal(first.getAttribute("name"), "about-app");
  assert.equal(first.getAttribute("for"), "grab");
  assert.match(first.textContent, new RegExp(t("menu.about-app", { app: t("app.grab") })
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
});

/**
 * Puts up an application's About panel through the entry about it.
 * @param {string} owner - Which application, by the window it owns.
 * @returns {Promise<any>} The panel, standing.
 */
async function aboutPanelOf(owner) {
  await loadThePage();
  drawTheMenu(owner);
  const [about] = showing();
  about.click();
  await settled();
  const panel = document.getElementById("ask");
  assert.ok(panel.hasAttribute("data-open"), "no panel came up");
  return panel;
}

/**
 * How the picture beside a panel's name is drawn.
 * @param {Element} panel - A panel that stands.
 * @returns {{image: string, edge: string}} The picture's address, and the edge
 *   drawn round it, which is empty where there is none, both as the kit's
 *   stylesheet computes them.
 */
function pictureOf(panel) {
  const drawn = getComputedStyle(panel.querySelector(".icon"));
  return { image: drawn.backgroundImage, edge: drawn.borderImageSource };
}

test("the entry puts up that application's About panel with its own version", async () => {
  const panel = await aboutPanelOf("terminal");

  assert.equal(panel.querySelector(".name").textContent, t("app.terminal"));
  assert.match(panel.querySelector(".lines").textContent,
               new RegExp(t("about.version", { version: "1.0.7" })));
  panel.close(true);
});

test("an application's About panel carries its icon in the raised well", async () => {
  const panel = await aboutPanelOf("terminal");

  const { image, edge } = pictureOf(panel);

  assert.match(image, /Terminal/);
  assert.match(edge, /edge-raised/);
  panel.close(true);
});

test("the Workspace's menu holds no entry about an application", async () => {
  await loadThePage();

  drawTheMenu("");

  const names = showing().map((entry) => entry.getAttribute("name"));
  assert.ok(!names.includes("about-app"), names.join(", "));
});

/**
 * Puts up the panel about this tool, and reads it before it is answered.
 * @returns {Promise<{name: string, lines: string, picture: {image: string, edge: string}}>}
 *   Its title, the words under its picture, and how `pictureOf()` finds its
 *   picture drawn.
 */
async function readWhatThisIs() {
  layThePage();
  const answered = showWhatThisIs();
  await settled();
  const panel = document.getElementById("ask");
  assert.ok(panel.hasAttribute("data-open"), "no panel came up");
  const read = {
    name: panel.querySelector(".name")?.textContent ?? "",
    lines: panel.querySelector(".lines")?.textContent ?? "",
    picture: pictureOf(panel),
  };
  panel.close(true);
  await answered;
  return read;
}

test("the panel about this tool names the product the backend is, with its release", async () => {
  pi = { version: "0.2.1+3.gabc1234", product: "Previously BM" };

  const { name, lines } = await readWhatThisIs();

  assert.equal(name, "Previously BM");
  assert.ok(lines.includes(t("about.version", { version: "0.2.1" })), lines);
});

test("the panel about this tool names the interface's own version", async () => {
  const { lines } = await readWhatThisIs();

  assert.ok(lines.includes(t("about.interface", { version: INTERFACE_VERSION })), lines);
});

test("the panel about this tool carries the product's mark on its own, with no well round it", async () => {
  const { picture } = await readWhatThisIs();

  assert.match(picture.image, /Previously/);
  assert.equal(picture.edge, "", "an edge is drawn over the mark");
});

test("a backend that names no product is called Previously", async () => {
  pi = { version: "1.12.6" };

  const { name } = await readWhatThisIs();

  assert.equal(name, "Previously");
});
