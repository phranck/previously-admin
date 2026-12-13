/* What this tool and each of its applications are, and what a browser sees the
   first time it arrives. */

import { byId, theWindow } from "./page.js";
import { ask } from "./service.js";
import { appName } from "./viewer.js";
import { Art, released } from "./words.js";
import { NxAsk, deskIsNew } from "../nextstep.js";
import { t } from "../strings.js";
import { INTERFACE_VERSION } from "../version.js";

/** @typedef {import("../answers.js").ApplicationEntry} ApplicationEntry */

/** What the panel about this tool is titled where the backend names no
 *  product of its own. */
const PRODUCT = "Previously";

/** Where whoever holds the copyright can be read about. */
const HOLDER_SITE = "https://layered.work";

/**
 * Puts up an About panel and waits until it has been read.
 * @param {object} about
 * @param {string} [about.icon] - The picture, by the name showArt knows, where
 *   it is an icon: it stands in the panel's raised well.
 * @param {string} [about.mark] - The picture, by the name showArt knows, where
 *   it is a mark of a shape of its own: it stands in the icon's place on its
 *   own, whole and with no well round it. Left out, the panel carries `icon`.
 * @param {string} about.name - What it is called.
 * @param {string | undefined} about.version - Its version, or nothing where
 *   it is not known, which `released` shows as no number rather than a guess.
 * @param {string} [about.subtitle] - A line under the name.
 * @param {string[]} [about.besides] - Lines between the version and the
 *   copyright, each naming another part with its own version; none by
 *   default.
 * @param {string[]} [about.more] - Paragraphs after the version and the
 *   copyright.
 * @returns {Promise<void>}
 *
 * One shape for this tool and for every application in it, which is the shape
 * of NeXTSTEP's Info panel: the name, the icon, the version and the copyright.
 */
async function tellAbout({ icon, mark, name, version, subtitle, besides = [], more = [] }) {
  await byId("ask", NxAsk).tell({
    icon,
    mark,
    name,
    subtitle,
    text: [
      versionAndCopyright([t("about.version", { version: released(version) }), ...besides]),
      ...more,
    ],
    confirm: t("about.ok"),
  });
}

/**
 * Says what this tool is, and waits until that has been read.
 * @returns {Promise<void>}
 *
 * The product's name and its mark, what the tool is for under the name, then
 * the product's version, the interface's own version, the copyright, and
 * where it was made. The name and the product's version are the backend's own
 * answer rather than lines written here, so what this panel says and what the
 * Raspberry Pi window says cannot drift apart, and this interface names no
 * backend. The interface's version is its own, because every backend serves
 * the same interface.
 */
async function showWhatThisIs() {
  const pi = await ask("/api/pi");
  await tellAbout({
    mark: Art.Mark,
    name: pi?.product || PRODUCT,
    version: pi?.version,
    subtitle: t("about.tagline"),
    besides: [t("about.interface", { version: released(INTERFACE_VERSION) })],
    more: [t("about.made")],
  });
}

/**
 * Says what one application is, and waits until that has been read.
 * @param {ApplicationEntry} application - An entry of the Apps folder.
 * @returns {Promise<void>}
 *
 * Its picture, what it is called in words, and its own version, which the
 * tree hands over with the rest of what describes it.
 */
function showWhatItIs(application) {
  return tellAbout({
    icon: application.icon,
    name: appName(application),
    version: application.version,
  });
}

/**
 * The versions, one to a line, and on the line under them the copyright, with
 * whoever holds it leading to their own site.
 * @param {string[]} versionLines - The versions, each as a sentence already,
 *   the panel's own first.
 * @returns {HTMLParagraphElement}
 *
 * One paragraph with breaks in it, because these belong together and the
 * line about where the tool was made stands apart below them.
 *
 * Built here rather than handed over as a sentence, because one word in it is
 * a link and the catalogs hold words rather than markup. The name is its own
 * entry for the same reason: it is a name, so it is the same in every
 * language, and the sentence around it is not.
 */
function versionAndCopyright(versionLines) {
  const paragraph = document.createElement("p");
  const holder = document.createElement("a");
  holder.href = HOLDER_SITE;
  /* Away from this tab, because the desk behind this panel is a machine
     somebody is running and leaving it would stop nothing but would lose
     where they were. */
  holder.target = "_blank";
  holder.rel = "noopener noreferrer";
  holder.textContent = t("about.holder");

  /* This year rather than one written into the catalogs, so the line is
     current whenever it is read. */
  const copyright = t("about.copyright", { year: new Date().getFullYear() });
  const [before, after] = copyright.split("{holder}");
  for (const line of versionLines) {
    paragraph.append(line, document.createElement("br"));
  }
  paragraph.append(before ?? "", holder, after ?? "");
  return paragraph;
}

/**
 * What a browser that has never been here is shown: the File Viewer, with the
 * panel saying what this is in front of it.
 *
 * Somebody arriving for the first time lands on a desk that says nothing about
 * itself, and the one place everything here can be reached from is the viewer.
 * Afterwards the desk is whatever they left it as, which is why this happens
 * once.
 */
function greetTheFirstVisit() {
  if (!deskIsNew()) return;
  theWindow("files")?.open();
  showWhatThisIs();
}

export {
  showWhatThisIs,
  showWhatItIs,
  greetTheFirstVisit,
};
