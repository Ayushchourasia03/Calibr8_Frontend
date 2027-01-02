import { ExternalLink, Lightbulb, MessageCircleQuestion, Newspaper, Plus } from 'lucide-react';
import { Markdown, RichText } from '@/components/ui';
import { CodeTabs } from './CodeTabs';
import { Diagram } from './Diagram';
import { Estimator } from './Estimator';
import { StepPlayer } from './StepPlayer';
import { useLessonLang } from './useLesson';

const inner = '[&>:first-child]:mt-0 [&>:last-child]:mb-0';

/** An example from everyday work, or something that really happened, with the place it is told. */
function CaseBox({ real, title, text, source }) {
  const I = real ? Newspaper : Lightbulb;
  return (
    <section className="my-5 rounded-lg border border-line-strong bg-fill p-4 sm:p-5" aria-label={title}>
      <p className="m-0 flex items-center gap-2 text-[12.5px] font-semibold text-muted"><I size={15} aria-hidden="true" />{real ? 'This really happened' : 'Example'}</p>
      <h3 className="mt-1.5 mb-2 text-[17px] leading-snug">{title}</h3>
      <div className={`text-[14.5px] ${inner}`}><Markdown text={text} /></div>
      {source && <a href={source.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold">{source.name}<ExternalLink size={13} aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span></a>}
    </section>
  );
}

/** A question to answer alone first. */
function ThinkBox({ question, answer }) {
  return (
    <details className="group my-4 rounded-lg border border-line-strong bg-card-solid">
      <summary className="flex cursor-pointer list-none items-start gap-3 rounded-lg px-4 py-3.5 [&::-webkit-details-marker]:hidden">
        <MessageCircleQuestion size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-muted" />
        <span className="min-w-0 grow">
          <b className="block text-[15px] leading-snug"><RichText text={question} /></b>
          <span className="mt-0.5 block text-[13px] text-muted group-open:hidden">Answer it in your own words, then open this.</span>
        </span>
        <Plus size={17} aria-hidden="true" className="mt-0.5 shrink-0 text-subtle transition-transform group-open:rotate-45" />
      </summary>
      <div className={`border-t border-line px-4 py-3.5 text-[14.5px] sm:pl-[46px] ${inner}`}><Markdown text={answer} /></div>
    </details>
  );
}

/** Everything a lesson is made of except its quiz, which closes the page. `practice` draws the questions to try. */
export function LessonBlocks({ blocks, practice }) {
  const [lang, setLang] = useLessonLang();
  return blocks.map((b, i) => {
    if (b.type === 'text') return <Markdown key={i} anchors text={b.text} />;
    if (b.type === 'code') return <CodeTabs key={i} code={b.code} output={b.output} lang={lang} onLang={setLang} />;
    if (b.type === 'steps') return <StepPlayer key={i} steps={b.steps} />;
    if (b.type === 'diagram') return <Diagram key={i} diagram={b.diagram} />;
    if (b.type === 'case') return <CaseBox key={i} {...b} />;
    if (b.type === 'think') return <ThinkBox key={i} {...b} />;
    if (b.type === 'calc') return <Estimator key={i} start={b} />;
    return b.type === 'practice' && practice ? <div key={i}>{practice(b.slugs)}</div> : null;
  });
}
