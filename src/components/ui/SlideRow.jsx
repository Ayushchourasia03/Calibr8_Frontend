import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

const SLOP = 5; // px the mouse may wander before a press becomes a slide
const GLIDE = 325; // ms: how long a flick keeps going
const still = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * One line of buttons that slides sideways, with no scroll bar: drag it with the mouse, swipe it on a phone or
 * touchpad, or Tab through it. The ends fade while there is more to see, and the chosen button is kept in view.
 */
export function SlideRow({ label, active, className, children }) {
  const box = useRef(null);

  useEffect(() => {
    const el = box.current;
    let press = null;
    let frame = 0;
    let swallow = false; // the click that ends a slide must not choose a button

    const edges = () => {
      const more = el.scrollWidth - el.clientWidth;
      el.toggleAttribute('data-slides', more > 1);
      el.style.setProperty('--slide-l', `${Math.min(40, Math.max(0, el.scrollLeft))}px`);
      el.style.setProperty('--slide-r', `${Math.min(40, Math.max(0, more - el.scrollLeft))}px`);
    };
    const halt = () => { cancelAnimationFrame(frame); frame = 0; };
    const glide = (speed) => {
      const from = el.scrollLeft;
      const t0 = performance.now();
      const tick = (now) => {
        const left = Math.exp(-Math.max(0, now - t0) / GLIDE);
        el.scrollLeft = from + speed * GLIDE * (1 - left);
        frame = left > 0.01 ? requestAnimationFrame(tick) : 0;
      };
      frame = requestAnimationFrame(tick);
    };

    const down = (e) => {
      swallow = frame !== 0; // pressing a gliding row only catches it
      halt();
      // touch already slides natively
      if (e.pointerType !== 'mouse' || e.button !== 0 || el.scrollWidth <= el.clientWidth) return;
      press = { id: e.pointerId, x: e.clientX, left: el.scrollLeft, lastX: e.clientX, at: e.timeStamp, speed: 0, sliding: false };
    };
    const move = (e) => {
      if (!press || e.pointerId !== press.id) return;
      if (!(e.buttons & 1)) { press = null; return; } // released outside the row before it became a slide
      const dx = e.clientX - press.x;
      if (!press.sliding) {
        if (Math.abs(dx) < SLOP) return;
        press.sliding = true;
        press.x = e.clientX; // start from here, so the row does not jump
        press.left = el.scrollLeft;
        el.setPointerCapture?.(press.id);
        el.toggleAttribute('data-sliding', true);
      } else {
        el.scrollLeft = press.left - dx;
      }
      if (e.clientX !== press.lastX) {
        press.speed = (press.lastX - e.clientX) / Math.max(e.timeStamp - press.at, 4);
        press.lastX = e.clientX;
        press.at = e.timeStamp;
      }
    };
    const up = (e) => {
      const p = press;
      press = null;
      if (!p?.sliding) return;
      el.toggleAttribute('data-sliding', false);
      swallow = true;
      setTimeout(() => { swallow = false; });
      const flicked = e.type === 'pointerup' && e.timeStamp - p.at < 50 && Math.abs(p.speed) > 0.1;
      if (flicked && !still()) glide(Math.max(-4, Math.min(4, p.speed)));
    };
    const click = (e) => {
      if (!swallow || e.detail === 0) return; // detail 0: chosen with the keyboard
      swallow = false;
      e.preventDefault();
      e.stopPropagation();
    };

    const on = { scroll: edges, pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, wheel: halt };
    for (const [type, fn] of Object.entries(on)) el.addEventListener(type, fn, { passive: true });
    el.addEventListener('click', click, true);
    const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(edges);
    size?.observe(el);
    size?.observe(el.firstElementChild);
    edges();
    return () => {
      halt();
      size?.disconnect();
      for (const [type, fn] of Object.entries(on)) el.removeEventListener(type, fn);
      el.removeEventListener('click', click, true);
    };
  }, []);

  // Centre the chosen button: a click near an edge also brings the next ones in
  const shown = useRef(false);
  useEffect(() => {
    const el = box.current;
    const chosen = el.querySelector('[aria-pressed="true"]');
    if (chosen) el.scrollTo?.({ left: chosen.offsetLeft - (el.clientWidth - chosen.offsetWidth) / 2, behavior: shown.current && !still() ? 'smooth' : 'instant' });
    shown.current = true;
  }, [active]);

  return (
    <div ref={box} role="group" aria-label={label} className={cn('slide-row', className)}>
      <div className="flex w-max gap-1.5">{children}</div>
    </div>
  );
}
