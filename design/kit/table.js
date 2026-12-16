/**
 * A native table with one header row. A direct button in a column heading
 * sorts each body independently. Use data-sort on a cell for a key distinct
 * from its contents, for example a status rank. Equal keys keep their order.
 * @fires nx-sort - The zero-based column and its aria-sort direction.
 */
class NxTable extends HTMLElement {
  connectedCallback() {
    if (this.ready) return;
    this.ready = true;
    this.addEventListener("click", (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest("thead > tr > th > button");
      const header = button?.parentElement;
      const table = header?.closest("table");
      if (!(header instanceof HTMLTableCellElement) || table?.parentElement !== this) return;
      const column = header.cellIndex;
      const descending = header.getAttribute("aria-sort") === "ascending";
      const direction = descending ? "descending" : "ascending";
      const language = this.closest("[lang]")?.getAttribute("lang") || undefined;
      const order = new Intl.Collator(language, { numeric: true, sensitivity: "base" });
      for (const body of table.tBodies) {
        const lines = [...body.children].filter((child) => child instanceof HTMLTableRowElement);
        const rows = lines.map((row) => {
          const cell = row.cells[column];
          return { row, key: cell?.dataset.sort ?? cell?.textContent?.trim() ?? "" };
        });
        rows.sort((a, b) => order.compare(a.key, b.key) * (descending ? -1 : 1));
        body.append(...rows.map(({ row }) => row));
      }
      for (const other of table.tHead?.querySelectorAll("[aria-sort]") ?? []) {
        other.removeAttribute("aria-sort");
      }
      header.setAttribute("aria-sort", direction);
      this.dispatchEvent(new CustomEvent("nx-sort", {
        bubbles: true, detail: { column, direction },
      }));
    });
  }
}
