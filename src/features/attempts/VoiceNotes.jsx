import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Captions, Download, Mic, Square, Trash2 } from 'lucide-react';
import { Banner, Button, Card, IconButton, Modal, Select } from '@/components/ui';
import { useElapsed, useLocalDataChange } from '@/hooks';
import { listAudio, onAudioChange, removeAudio } from '@/lib/audioNotes';
import { duration, storage } from '@/lib/utils';
import { canRecord, canTranscribe, MAX_SECONDS, useVoice } from './useVoice';

const LANGS = [['en-IN', 'English'], ['hi-IN', 'Hindi']];

/** The user's recordings, kept up to date. `null` while loading. */
function useAudio() {
  const [list, setList] = useState(null);
  const [turn, setTurn] = useState(0);
  useEffect(() => onAudioChange(() => setTurn((n) => n + 1)), []);
  useLocalDataChange(() => setTurn((n) => n + 1)); // another user signed in
  useEffect(() => {
    let on = true;
    listAudio().then((l) => on && setList(l), () => on && setList([]));
    return () => { on = false; };
  }, [turn]);
  return list;
}

function Clip({ note, onDelete }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    const url = URL.createObjectURL(note.blob);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [note.blob]);
  const when = new Date(note.at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  // recorded files do not state their length, so browsers show none until they have looked at the end
  const findLength = (e) => {
    const el = e.currentTarget;
    if (el.duration !== Infinity) return;
    el.addEventListener('durationchange', () => { el.currentTime = 0; }, { once: true });
    el.currentTime = 1e7;
  };
  const ext = note.blob.type.includes('mp4') ? 'm4a' : 'webm';
  return (
    <li className="rounded-[12px] border border-line bg-card-2 p-2.5">
      <div className="mb-1.5 flex items-center gap-2 text-[12.5px] text-muted">
        <Mic size={14} aria-hidden="true" /><span>{when}</span><span className="tabular-nums">{duration(note.seconds)}</span>
        <span className="grow" />
        {src && <a href={src} download={`${note.problemId}-voice-note.${ext}`} aria-label={`Download the voice note of ${when}`} title="Download" className="grid size-8 place-items-center rounded-[9px] text-muted hover:bg-fill-2 hover:text-fg"><Download size={15} aria-hidden="true" /></a>}
        <IconButton label={`Delete the voice note of ${when}`} className="size-8 border-0 bg-transparent" onClick={() => onDelete(note)}><Trash2 size={15} aria-hidden="true" /></IconButton>
      </div>
      {src && <audio controls preload="metadata" src={src} onLoadedMetadata={findLength} className="block h-9 w-full" aria-label={`Voice note of ${when}`} />}
    </li>
  );
}

function Clips({ notes }) {
  const [asked, setAsked] = useState(null);
  return (
    <>
      <ul className="m-0 grid list-none gap-2 p-0">{notes.map((n) => <Clip key={n.id} note={n} onDelete={setAsked} />)}</ul>
      <Modal open={!!asked} onClose={() => setAsked(null)} size="sm" title="Delete this voice note?"
        footer={<><Button variant="ghost" onClick={() => setAsked(null)}>Keep it</Button><Button variant="danger" onClick={() => { void removeAudio(asked.id); setAsked(null); }}>Delete</Button></>}>
        <p className="m-0 text-muted">It is only on this device, so it cannot be brought back. Text it was turned into stays in your notes.</p>
      </Modal>
    </>
  );
}

function Recording({ voice }) {
  const seconds = useElapsed();
  const { stop } = voice;
  useEffect(() => { if (seconds >= MAX_SECONDS) stop(); }, [seconds, stop]);
  return (
    <div className="rounded-[12px] border border-danger/40 bg-danger-bg p-3">
      <div className="flex flex-wrap items-center gap-2.5">
        <span aria-hidden="true" className="size-2.5 animate-heartbeat rounded-full bg-danger" />
        <b role="status">Recording</b>
        <span className="text-[13px] text-muted tabular-nums" role="timer">{duration(seconds)} of {duration(MAX_SECONDS)}</span>
        <span className="grow" />
        <Button size="sm" variant="ghost" onClick={() => stop(false)}>Discard</Button>
        <Button size="sm" onClick={() => stop()}><Square size={13} aria-hidden="true" /> Stop and save</Button>
      </div>
      {voice.withText && <p className="m-0 mt-2 text-[13.5px] text-muted">{voice.interim || 'Speak now. Your words are added to the note above.'}</p>}
    </div>
  );
}

/** Voice notes under the written note of a problem. `onText` receives what was said, as text. */
export function VoiceNotes({ problemId, title, onText }) {
  const voice = useVoice({ problemId, title, onText });
  const [lang, setLang] = useState(() => storage.get('voice.lang', 'en-IN'));
  const all = useAudio();
  const mine = all?.filter((n) => n.problemId === problemId) ?? [];
  const text = canTranscribe();
  const busy = voice.status === 'asking';
  return (
    <section aria-labelledby="voice-t" className="mt-6 grid gap-3">
      <h3 id="voice-t" className="m-0 text-[15px]">Voice notes</h3>
      {!canRecord() ? <p className="m-0 text-[13px] text-muted">This browser cannot record audio here.</p> : voice.status === 'recording' ? <Recording voice={voice} /> : (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="soft" disabled={busy} onClick={() => voice.start()}><Mic size={14} aria-hidden="true" /> Record audio</Button>
          {text && (
            <>
              <Button size="sm" variant="soft" disabled={busy} onClick={() => voice.start({ text: true, lang })}><Captions size={14} aria-hidden="true" /> Record and write as text</Button>
              <label htmlFor="voice-lang" className="sr-only">Language you will speak</label>
              <Select id="voice-lang" value={lang} onChange={(e) => { setLang(e.target.value); storage.set('voice.lang', e.target.value); }} className="h-9 min-h-0 w-auto py-0 text-[13px]">
                {LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </>
          )}
          {busy && <span role="status" className="text-[13px] text-muted">Allow the microphone to start…</span>}
        </div>
      )}
      {voice.error && <Banner tone="warn" role="alert"><span className="text-[13px]">{voice.error}</span></Banner>}
      {mine.length > 0 && <Clips notes={mine} />}
      <p className="m-0 text-[12.5px] text-subtle">
        Recordings stay on this device. {text ? 'For text, your browser may send your voice to its own speech service (Google, in Chrome).' : 'This browser cannot turn speech into text. Chrome, Edge and Safari can.'}
      </p>
    </section>
  );
}

/** All recordings grouped by problem, for the Revise page. */
export function VoiceNotesByProblem() {
  const all = useAudio();
  if (!all?.length) return null;
  const groups = Object.values(all.reduce((m, n) => ({ ...m, [n.problemId]: [...(m[n.problemId] ?? []), n] }), {}));
  return (
    <section aria-labelledby="vn-t" className="mt-6">
      <h2 id="vn-t" className="mb-3 text-[17px]">Voice notes on this device</h2>
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <Card key={g[0].problemId} pad="sm">
            <div className="mb-3 flex items-center justify-between gap-2"><b>{g[0].title}</b><Link to={`/solve/${g[0].problemId}`} className="text-[13px] font-semibold no-underline">Open</Link></div>
            <Clips notes={g} />
          </Card>
        ))}
      </div>
    </section>
  );
}
