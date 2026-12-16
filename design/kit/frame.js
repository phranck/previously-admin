/** The part of nx-window shared by a document and the desktop. */
class NxWindowFrame extends HTMLElement {
  connectedCallback() {
    if (this.ready) return;
    this.ready = true;

    const content = [...this.childNodes];
    this.replaceChildren();

    /** @type {HTMLElement} */
    this.bar = this.build("div", "titlebar");
    const title = this.build("div", "title");
    title.textContent = this.getAttribute("title") ?? "";
    this.removeAttribute("title");         /* or the browser shows a tooltip */
    this.bar.append(title);

    /** @type {HTMLElement} */
    this.pane = this.build("div", "pane");
    this.pane.append(...content);
    this.append(this.bar, this.pane);
  }

  /**
   * Puts a different name in the title bar.
   * @param {string} text - What the window is about now.
   *
   * For a window that says something about whatever was chosen, where the
   * name is the difference between two of them.
   */
  rename(text) {
    const title = this.bar?.querySelector(".title");
    if (title) title.textContent = text;
  }

  /**
   * @param {string} tag - Which element.
   * @param {string} className - What the stylesheet knows it by.
   * @returns {HTMLElement} A child element, appended nowhere yet.
   */
  build(tag, className) {
    const el = document.createElement(tag);
    el.className = className;
    return el;
  }
}
