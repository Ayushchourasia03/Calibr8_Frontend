import { useCallback, useEffect, useRef, useState } from 'react';
import { addAudio } from '@/lib/audioNotes';
import { localUser } from '@/lib/localData';

export const MAX_SECONDS = 5 * 60;
const TYPES = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'];

export const canRecord = () => !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';
const Recognition = () => window.SpeechRecognition ?? window.webkitSpeechRecognition;
export const canTranscribe = () => !!Recognition();

const MIC_ERRORS = {
  NotAllowedError: 'The microphone is blocked. Allow it from the icon beside the page address, then try again.',
  NotFoundError: 'No microphone was found. Plug one in, then try again.',
  NotReadableError: 'Another app is using the microphone. Close it, then try again.',
};
const SPEECH_ERRORS = {
  network: 'Speech to text needs the internet and is not reachable now.',
  'language-not-supported': 'Your browser cannot turn this language into text.',
};
const NO_TEXT = 'Your browser did not allow speech to text.';

/**
 * Records a voice note and, when asked, turns the speech into text while you talk.
 * The recording is the safe part: if speech to text stops working, recording goes on.
 * Leaving the notes while recording saves what was said so far.
 */
export function useVoice({ problemId, title, onText }) {
  const [status, setStatus] = useState('idle'); // idle | asking | recording
  const [withText, setWithText] = useState(false);
  const [interim, setInterim] = useState(''); // words still being recognised
  const [error, setError] = useState(null);
  const live = useRef(null); // the current recording: { recorder, stream, speech, startedAt, keep }
  const mounted = useRef(true);
  const say = useRef(onText);
  useEffect(() => { say.current = onText; });

  const stop = useCallback((keep = true) => {
    const now = live.current;
    if (!now) return;
    now.keep = keep;
    now.speech?.stop();
    if (now.recorder.state !== 'inactive') now.recorder.stop();
  }, []);

  const listen = (now, lang) => {
    let quickEnds = 0;
    let startedAt = 0;
    const speech = new (Recognition())();
    Object.assign(speech, { lang, continuous: true, interimResults: true });
    speech.onresult = (e) => {
      let pending = '';
      for (let i = e.resultIndex; i < e.results.length; i += 1) {
        const words = e.results[i][0].transcript.trim();
        if (!e.results[i].isFinal) pending = `${pending} ${words}`.trim();
        else if (words && now.keep) say.current(words);
      }
      if (mounted.current) setInterim(pending);
    };
    const fail = (message) => { now.speech = null; if (mounted.current) { setInterim(''); setError(`${message} Your voice is still being recorded.`); } };
    speech.onerror = (e) => { if (!['no-speech', 'aborted'].includes(e.error) && now.speech) fail(SPEECH_ERRORS[e.error] ?? NO_TEXT); };
    // browsers end listening after a silence: carry on while the recording does, unless it ends at once every time
    speech.onend = () => {
      if (live.current !== now || now.speech !== speech) return;
      quickEnds = Date.now() - startedAt < 1000 ? quickEnds + 1 : 0;
      if (quickEnds > 3) fail(NO_TEXT);
      else begin();
    };
    const begin = () => { startedAt = Date.now(); try { speech.start(); } catch { fail(NO_TEXT); } };
    now.speech = speech;
    begin();
  };

  const start = async ({ text = false, lang = 'en-IN' } = {}) => {
    if (live.current || status !== 'idle') return;
    setError(null);
    setInterim('');
    setWithText(text);
    setStatus('asking');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) { stream.getTracks().forEach((t) => t.stop()); return; }
      const recorder = new MediaRecorder(stream, { mimeType: TYPES.find((t) => MediaRecorder.isTypeSupported(t)), audioBitsPerSecond: 32_000 });
      const now = { recorder, stream, speech: null, startedAt: Date.now(), keep: true };
      const user = localUser();
      const parts = [];
      recorder.ondataavailable = (e) => e.data.size && parts.push(e.data);
      recorder.onstop = async () => {
        now.speech?.stop();
        stream.getTracks().forEach((t) => t.stop());
        live.current = null;
        if (mounted.current) { setStatus('idle'); setInterim(''); }
        if (!now.keep || !parts.length) return;
        const note = { id: `${now.startedAt}-${Math.random().toString(36).slice(2, 8)}`, user, problemId, title, at: now.startedAt, seconds: Math.max(1, Math.round((Date.now() - now.startedAt) / 1000)), blob: new Blob(parts, { type: recorder.mimeType }) };
        try { await addAudio(note); } catch { if (mounted.current) setError('The recording could not be saved. This browser may be out of space or in private mode.'); }
      };
      recorder.start(1000);
      live.current = now;
      setStatus('recording');
      if (text) listen(now, lang);
    } catch (err) {
      stream?.getTracks().forEach((t) => t.stop());
      if (mounted.current) { setStatus('idle'); setError(MIC_ERRORS[err.name] ?? 'Recording could not start in this browser.'); }
    }
  };

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; stop(); };
  }, [stop]);

  return { status, withText, interim, error, start, stop };
}
