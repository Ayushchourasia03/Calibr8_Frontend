import { useCallback, useRef, useState } from 'react';
import { storage } from '@/lib/utils';

/**
 * A resizable split, as a percentage of its container. Drag the handle with a pointer,
 * or focus it and use the arrow keys. The size is remembered on this device.
 * axis 'x': size grows to the right (left panel width); axis 'y': size grows upwards (bottom drawer height).
 */
export function useDragSize({ key, initial, min, max, axis = 'x', containerRef }) {
  const [size, setSize] = useState(() => {
    const v = Number(storage.get(key, initial));
    return Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : initial;
  });
  const latest = useRef(size);
  const [dragging, setDragging] = useState(false);

  const commit = useCallback(
    (v) => {
      const next = Math.min(max, Math.max(min, v));
      latest.current = next;
      setSize(next);
      return next;
    },
    [min, max],
  );

  const onPointerDown = (e) => {
    if (e.button !== 0 || !containerRef.current) return;
    e.preventDefault();
    const box = containerRef.current.getBoundingClientRect();
    setDragging(true);
    document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
    const move = (ev) => commit(axis === 'x' ? ((ev.clientX - box.left) / box.width) * 100 : ((box.bottom - ev.clientY) / box.height) * 100);
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      setDragging(false);
      storage.set(key, Math.round(latest.current * 10) / 10);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  const onKeyDown = (e) => {
    const grow = axis === 'x' ? 'ArrowRight' : 'ArrowUp';
    const shrink = axis === 'x' ? 'ArrowLeft' : 'ArrowDown';
    if (e.key !== grow && e.key !== shrink) return;
    e.preventDefault();
    storage.set(key, commit(latest.current + (e.key === grow ? 3 : -3)));
  };

  const handleProps = {
    role: 'separator',
    tabIndex: 0,
    'aria-orientation': axis === 'x' ? 'vertical' : 'horizontal',
    'aria-valuenow': Math.round(size),
    'aria-valuemin': min,
    'aria-valuemax': max,
    onPointerDown,
    onKeyDown,
    onDoubleClick: () => storage.set(key, commit(initial)),
  };
  /** Grow to at least `v` (not remembered: the user's own size stays the default). */
  const ensure = useCallback((v) => setSize((s) => (s < v ? Math.min(max, v) : s)), [max]);
  return { size, dragging, handleProps, ensure };
}
