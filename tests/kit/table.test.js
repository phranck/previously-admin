import assert from "node:assert/strict";
import test from "node:test";
import { kit, lay, remembered } from "./desk.js";

test("the desk leaves a document window in place beside a regular window", () => {
  const frame = lay(`<nx-window embedded title="Status" drop x="200" closed>
    <button>Details</button></nx-window><nx-window name="desk-window"></nx-window>`);
  const regular = frame.nextElementSibling;
  kit.restoreFront();
  kit.gatherWindows();
  frame.close();
  frame.raise();
  frame.querySelector("button").focus();
  for (const key of ["F7", "F8"]) {
    const event = new KeyboardEvent("keydown", { bubbles: true, cancelable: true, altKey: true, key });
    assert.ok(frame.querySelector("button").dispatchEvent(event));
  }
  assert.equal(frame.querySelector(".title").textContent, "Status");
  assert.equal(frame.querySelector(".wbtn, .resizer"), null);
  assert.equal(frame.hidden, false);
  assert.equal(frame.hasAttribute("inactive"), false);
  assert.equal(frame.style.cssText, "");
  assert.equal(remembered().desk.front, "desk-window");
  assert.ok(regular.querySelector(".close"));
  assert.ok(regular.querySelector(".resizer"));
});

test("sorting keeps equal rows stable, filtered rows hidden and controls intact", () => {
  const host = lay(`<nx-table><table><thead><tr>
    <th scope="col"><button>Board</button></th><th scope="col"><button>Status</button></th>
    </tr></thead><tbody>
    <tr id="a"><td>Pi 10</td><td data-sort="2"><button>Info</button></td></tr>
    <tr id="b" hidden><td>Pi 2</td><td data-sort="2">A</td></tr>
    <tr id="c"><td>Pi 4</td><td data-sort="10">B</td></tr>
    </tbody></table></nx-table>`);
  const changes = [];
  host.addEventListener("nx-sort", (event) => changes.push(event.detail));
  const [board, status] = host.querySelectorAll("thead button");
  const info = host.querySelector("tbody button");
  const order = () => [...host.querySelectorAll("tbody tr")].map((row) => row.id).join("");
  board.click();
  assert.equal(order(), "bca");
  status.click();
  assert.equal(order(), "bac");
  status.click();
  assert.equal(order(), "cba");
  assert.equal(host.querySelectorAll("[aria-sort]").length, 1);
  assert.equal(status.parentElement.getAttribute("aria-sort"), "descending");
  assert.ok(host.querySelector("#b").hidden);
  assert.equal(host.querySelector("tbody button"), info);
  info.click();
  assert.deepEqual(changes, [
    { column: 0, direction: "ascending" },
    { column: 1, direction: "ascending" },
    { column: 1, direction: "descending" },
  ]);
});

test("an embedded popup opens on completed tap and exposes a named list above the page", () => {
  const frame = lay('<nx-window embedded><nx-popup aria-label="Filter"></nx-popup></nx-window>');
  const popup = frame.querySelector("nx-popup");
  popup.offer([{ label: "All", value: "" }, { label: "Second", value: "2" }]);
  assert.equal(popup.button.getAttribute("aria-label"), "Filter, All");
  popup.button.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch" }));
  assert.equal(document.querySelector(".popup-list"), null);
  popup.button.dispatchEvent(new MouseEvent("click", { detail: 1 }));
  const list = document.querySelector("body > .popup-list[data-nx-embedded]");
  assert.equal(list.getAttribute("aria-label"), "Filter");
  list.lastElementChild.click();
  assert.equal(popup.value, "2");
  assert.equal(popup.button.getAttribute("aria-label"), "Filter, Second");
  assert.equal(list.isConnected, false);
});

for (const cancel of [true, false]) {
  test(`a ${cancel ? "cancelled" : "held"} popup cannot choose from another list`, (t) => {
    const frame = lay(`<nx-window embedded>
      <nx-popup></nx-popup><nx-popup></nx-popup></nx-window>`);
    const [first, second] = frame.querySelectorAll("nx-popup");
    first.offer([{ value: "a", label: "A" }, { value: "b", label: "B" }]);
    second.offer([{ value: "c", label: "C" }, { value: "d", label: "D" }]);
    const picks = [];
    frame.addEventListener("nx-pick", (event) => picks.push(event.detail.value));
    first.button.dispatchEvent(new PointerEvent("pointerdown", { button: 0 }));
    if (cancel) dispatchEvent(new PointerEvent("pointercancel"));
    second.button.dispatchEvent(new PointerEvent("pointerdown", { button: 0 }));
    const item = document.querySelector('.popup-list [data-value="d"]');
    const hit = t.mock.method(document, "elementFromPoint", () => item);
    dispatchEvent(new PointerEvent("pointerup"));
    assert.deepEqual(picks, ["d"]);
    assert.equal(first.value, "a");
    assert.equal(second.value, "d");
    assert.equal(hit.mock.callCount(), cancel ? 1 : 2);
    assert.equal(document.querySelector(".popup-list"), null);
  });
}
