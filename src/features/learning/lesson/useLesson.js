import { useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { useMe } from '@/api/hooks';
import { scrolledPercent } from '@/lib/progress';
import { storage } from '@/lib/utils';

const LANG = 'lesson.lang';
const FROM_EDITOR = { 'C++': 'cpp', C: 'cpp', Java: 'java', Python3: 'python' };

/** The language programs are shown in: the last one chosen in a lesson, or the one this person codes in. */
export function useLessonLang() {
  const { data: me } = useMe();
  const [chosen, setChosen] = useState(() => storage.get(LANG, null));
  const set = (l) => { storage.set(LANG, l); setChosen(l); };
  return [chosen ?? FROM_EDITOR[me?.preferredLanguage] ?? 'cpp', set];
}

/** How far the page is read, up to the end of the element with this id. Follows the scroll both ways. */
export function useScrolled(endId) {
  const [percent, setPercent] = useState(0);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const end = document.getElementById(endId)?.getBoundingClientRect().bottom;
      if (end != null) setPercent(scrolledPercent({ scrolled: window.scrollY, end: end + window.scrollY, screen: window.innerHeight }));
    };
    const soon = () => { frame ||= requestAnimationFrame(read); };
    soon();
    window.addEventListener('scroll', soon, { passive: true });
    window.addEventListener('resize', soon);
    return () => { cancelAnimationFrame(frame); window.removeEventListener('scroll', soon); window.removeEventListener('resize', soon); };
  }, [endId]);
  return percent;
}

/** A link to one section arrives before the lesson does. */
export function useOpenAtHash() {
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
