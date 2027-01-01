import { useCallback, useEffect, useRef, useState } from 'react';
import { endpoints } from '@/api/endpoints';
import { VIDEO } from '@/config';
import { coverage, maxAllowedTime, mergeSegments } from '@/lib/segments';
import { usePageVisibility, useInterval } from '@/hooks';

/** The furthest second a viewer may jump to. */
const reach = (segments, duration) => (coverage(segments, duration) >= VIDEO.watchedCoverage ? duration : maxAllowedTime(segments));

/**
 * Concept-video rules (Spec 12.1):
 * - speeds 1×, 1.25×, 1.5× only
 * - no skipping ahead past what was watched, until the video counts as watched
 * - pauses when the tab is hidden
 * - watched segments are reported every few seconds; 90% coverage = watched
 * Works with a real <video> (pass videoEl) or, when there is no source (mocks), a virtual clock.
 */
export function useWatchTracking({ topic, duration, initialSegments = [], videoEl = null }) {
  const [segments, setSegments] = useState(initialSegments);
  const [time, setTime] = useState(maxAllowedTime(initialSegments));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeedState] = useState(1);
  const segStart = useRef(null);
  const visible = usePageVisibility();
  const el = videoEl;
  const open = () => (segStart.current != null ? mergeSegments([...segments, [segStart.current, time]]) : segments);

  const closeSegment = useCallback((t) => {
    if (segStart.current == null) return;
    const s = [segStart.current, t];
    segStart.current = null;
    setSegments((prev) => mergeSegments([...prev, s]));
  }, []);

  const play = useCallback(() => {
    segStart.current = time;
    setPlaying(true);
    el?.play?.();
  }, [time, el]);
  const pause = useCallback(() => {
    closeSegment(time);
    setPlaying(false);
    el?.pause?.();
  }, [time, el, closeSegment]);

  const setSpeed = (s) => {
    if (!VIDEO.speeds.includes(s)) return; // never faster than 1.5×
    setSpeedState(s);
    if (el) el.playbackRate = s;
  };

  /** Jump to a second you have already reached; anywhere once the video is watched. */
  const seek = (to) => {
    const t = Math.min(to, reach(open(), duration));
    closeSegment(time);
    if (playing) segStart.current = t;
    setTime(t);
    if (el) el.currentTime = t;
  };

  // pause when the tab is hidden
  useEffect(() => { if (!visible && playing) pause(); }, [visible, playing, pause]);

  // virtual clock when there is no real video element
  useInterval(() => {
    if (el) return;
    setTime((t) => {
      const n = Math.min(duration, t + 0.25 * speed);
      if (n >= duration) { closeSegment(duration); setPlaying(false); }
      return n;
    });
  }, playing ? 250 : null);

  // real <video>: block seeking beyond the watched range, keep speed in bounds
  useEffect(() => {
    if (!el) return;
    const onTime = () => setTime(el.currentTime);
    const onSeek = () => {
      const max = Math.max(reach(segments, duration), segStart.current != null ? time : 0);
      if (el.currentTime > max + 1) el.currentTime = max;
    };
    const onRate = () => { if (!VIDEO.speeds.includes(el.playbackRate)) el.playbackRate = speed; };
    el.addEventListener('timeupdate', onTime);
    el.addEventListener('seeking', onSeek);
    el.addEventListener('ratechange', onRate);
    return () => { el.removeEventListener('timeupdate', onTime); el.removeEventListener('seeking', onSeek); el.removeEventListener('ratechange', onRate); };
  }, [el, segments, time, speed, duration]);

  // report progress every few seconds while playing
  useInterval(() => {
    endpoints.videoProgress(topic, open()).catch(() => {});
  }, playing ? VIDEO.progressReportMs : null);

  const liveSegments = open();
  const cov = coverage(liveSegments, duration);
  return { time, playing, play, pause, seek, speed, setSpeed, segments: liveSegments, coverage: cov, watched: cov >= VIDEO.watchedCoverage };
}
