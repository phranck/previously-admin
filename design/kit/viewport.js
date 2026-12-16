/** How large the desk is drawn, as a multiplier. */
function deskScale() {
  return Number(getComputedStyle(document.body).zoom) || 1;
}

/* --- the two units, and the three doors between them ---------------------

   A pointer answers in the viewport's pixels, and so does
   getBoundingClientRect. Everything the desk is laid out in answers in its
   own: offsetLeft, style.left, clientHeight and a transform are all in the
   pixels an element has before zoom multiplies them.

   At twice the size a hand that traveled 100 viewport pixels has moved a
   window 50 of its own, so one cannot be subtracted from the other. There are
   three ways a viewport number reaches this desk, and each of them is a
   function below: a pointer, an element's rectangle, and the size of the
   window itself. Nothing past them divides by anything. */

/**
 * A place on the desk, in the units the desk is laid out in.
 * @typedef {{x: number, y: number}} DeskPoint
 */

/**
 * A rectangle on the desk, in the same units. A DOMRect's shape, so it goes
 * wherever one went.
 * @typedef {{left: number, top: number, width: number, height: number}} DeskRect
 */

/**
 * A size on the desk, in the same units.
 * @typedef {{width: number, height: number}} DeskSize
 */

/**
 * @param {number} length - A viewport measurement.
 * @returns {number} The same length as the desk writes it.
 */
function onDesk(length) {
  return length / deskScale();
}

/**
 * @param {MouseEvent} event - A pointer event, or a drag event, which reports
 *   where the pointer is in the same way.
 * @returns {DeskPoint} Where the pointer is.
 */
function deskPoint(event) {
  return { x: onDesk(event.clientX), y: onDesk(event.clientY) };
}

/**
 * @overload
 * @param {Element} element
 * @returns {DeskRect}
 */
/**
 * @overload
 * @param {Element | null | undefined} element
 * @returns {DeskRect | null}
 */
/**
 * Where an element is, on the desk.
 * @param {Element | null} [element] - Anything drawn there.
 * @returns {DeskRect | null} Where it is, or null where there is no element.
 *
 * What draws a picture of something moving puts that picture against the
 * viewport, and anything put there is still a child of the body and carries
 * the desk's zoom. A rect taken straight off an element would be scaled a
 * second time by it.
 */
function deskRect(element) {
  const rect = element?.getBoundingClientRect?.();
  if (!rect) return null;
  return {
    left: onDesk(rect.left), top: onDesk(rect.top),
    width: onDesk(rect.width), height: onDesk(rect.height),
  };
}

/** @returns {DeskSize} How much room there is for windows, in the units a
 *  window's own left and top are written in, which zoom does not change. */
function deskRoom() {
  return { width: onDesk(innerWidth), height: onDesk(innerHeight) };
}
