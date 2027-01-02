/**
 * How far a page is read, in percent: 0 at its beginning, 100 once `end` is on the screen.
 * scrolled, end and screen are pixels: how far down we are, where the text ends, and the height of the window.
 */
export function scrolledPercent({ scrolled, end, screen }) {
  const way = end - screen;
  return way <= 0 ? 100 : Math.round(Math.min(1, Math.max(0, scrolled / way)) * 100);
}
