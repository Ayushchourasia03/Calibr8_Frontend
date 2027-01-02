import { useState } from 'react';
import { Clapperboard, Play } from 'lucide-react';
import { Card } from '@/components/ui';
import { youtubeId } from '@/lib/lesson';
import { cn } from '@/lib/utils';

function Screen({ video }) {
  const yt = youtubeId(video.src);
  if (yt) return <iframe key={yt} src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0`} title={video.title} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowFullScreen loading="lazy" className="absolute inset-0 size-full border-0" />;
  if (video.src) {
    return (
      <video key={video.src} src={video.src} poster={video.poster} controls playsInline preload="metadata" aria-label={video.title} className="absolute inset-0 size-full bg-black object-contain">
        {video.captions && <track kind="captions" src={video.captions} srcLang="en" label="English" default />}
      </video>
    );
  }
  return (
    <div className="lesson-screen absolute inset-0 grid place-items-center p-5 text-center">
      <div className="max-w-[440px]">
        <span className="mx-auto mb-3 grid size-14 place-items-center rounded-full border border-white/25 bg-white/10"><Clapperboard size={24} aria-hidden="true" /></span>
        <b className="block text-[clamp(17px,2.2vw,22px)] leading-snug tracking-[-0.02em]">{video.title}</b>
        <p className="m-0 mt-1.5 text-[13.5px] leading-normal text-white/75">{video.about}</p>
        <p className="m-0 mt-3 inline-block rounded-pill border border-white/25 px-3 py-1 text-[12px] font-semibold">Video coming soon</p>
      </div>
    </div>
  );
}

/** The videos of a topic: a screen and the list of parts. A part without a file yet shows what it will cover. */
export function VideoSpace({ videos }) {
  const [at, setAt] = useState(0);
  const ready = videos.some((v) => v.src); // a real video gets the full width; until then the theory should be in sight
  if (videos.length === 1) {
    const [v] = videos;
    return ready ? (
      <Card id="videos" pad="none" className="scroll-mt-24 overflow-hidden" aria-label="Video"><div className="relative aspect-video w-full bg-black text-white"><Screen video={v} /></div></Card>
    ) : (
      <Card id="videos" pad="none" className="flex scroll-mt-24 items-center gap-4 p-3" aria-label="Video">
        <span aria-hidden="true" className="lesson-screen grid aspect-video w-[104px] shrink-0 place-items-center rounded-[10px] sm:w-[128px]"><Clapperboard size={22} /></span>
        <span className="min-w-0 grow">
          <b className="block text-[14.5px] leading-snug">{v.title}</b>
          <span className="mt-0.5 block text-[13px] leading-snug text-muted">{v.about}</span>
        </span>
        <span className="shrink-0 rounded-pill bg-fill-2 px-3 py-1 text-[12px] font-semibold text-muted max-sm:hidden">Video coming soon</span>
      </Card>
    );
  }
  return (
    <Card id="videos" pad="none" className="scroll-mt-24 overflow-hidden" aria-label="Videos">
      <div className={cn('grid', ready ? '@min-[980px]:grid-cols-[minmax(0,1fr)_280px]' : '@min-[620px]:grid-cols-[minmax(0,1fr)_264px]')}>
        <div className={cn('relative aspect-video w-full bg-black text-white', !ready && 'max-h-[300px]')}><Screen video={videos[at]} /></div>
        <div className="flex min-w-0 flex-col p-3">
          <h2 className="m-0 px-2 pt-1 pb-2 text-[15px]">Watch first</h2>
          <ol className="m-0 grid list-none gap-1 p-0">
            {videos.map((v, i) => (
              <li key={v.title}>
                <button type="button" aria-pressed={i === at} onClick={() => setAt(i)} className={cn('flex w-full cursor-pointer items-start gap-2.5 rounded-[10px] px-2.5 py-2 text-left text-[13.5px] leading-snug transition-colors', i === at ? 'bg-fill-2 font-semibold' : 'text-muted hover:bg-fill hover:text-fg')}>
                  <span aria-hidden="true" className={cn('mt-px grid size-5 shrink-0 place-items-center rounded-full text-[10.5px] font-bold', i === at ? 'bg-grad text-on-accent' : 'bg-fill-2')}>{v.src ? <Play size={10} fill="currentColor" /> : i + 1}</span>
                  <span className="min-w-0 grow">{v.title}{!v.src && <span className="block text-[12px] font-normal text-subtle">Coming soon</span>}</span>
                </button>
              </li>
            ))}
          </ol>
          {!ready && <p className="m-0 mt-auto px-2 pt-3 text-[12.5px] text-muted">The same ideas are written out in full below, so you can start now.</p>}
        </div>
      </div>
    </Card>
  );
}
