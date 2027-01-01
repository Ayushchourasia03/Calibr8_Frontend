import { useState } from 'react';
import { useLocation } from 'react-router';
import { Sparkles } from 'lucide-react';
import { endpoints as E } from '@/api/endpoints';
import { useMe } from '@/api/hooks';
import { Button, Modal, Tag } from '@/components/ui';
import { cn } from '@/lib/utils';

/** No help in strict mode or timed tests; and it would cover the editor and the Pay button. */
const HIDDEN = /^\/(solve\/|problems\/|sql\/|onboarding|auth|store\/checkout|reveal|tracks\/[^/]+\/assessment)/;

export function AnanyaWidget() {
  const { pathname } = useLocation();
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState('idle');
  const [result, setResult] = useState(null);
  const loading = state === 'loading';

  if (!me || HIDDEN.test(pathname)) return null;

  const findRecommendation = async () => {
    setState('loading');
    try {
      const response = await E.dailyRecommendation();
      if (response.status === 'no_candidates') {
        setResult(response);
        setState('no_candidates');
      } else if (response.status === 'ok') {
        setResult(response);
        setState('success');
      } else {
        throw new Error('The server returned an unexpected recommendation.');
      }
    } catch (error) {
      setResult({ message: error?.message || 'Could not find a recommendation. Please try again.' });
      setState('error');
    }
  };

  return (
    <>
      <button
        type="button"
        aria-label="Open Ananya AI daily recommendation"
        title="Ananya AI"
        disabled={loading}
        onClick={() => {
          if (state !== 'loading') setState('idle');
          setOpen(true);
        }}
        className={cn(
          'fixed right-5 bottom-5 z-40 grid size-12 place-items-center rounded-full border border-line-strong bg-grad text-on-accent shadow-pop transition hover:-translate-y-0.5 hover:brightness-110 disabled:pointer-events-none disabled:opacity-60 max-md:right-4 max-md:bottom-24',
        )}
      >
        <Sparkles size={20} aria-hidden="true" />
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="Ananya AI" size="sm">
        <p className="mb-5 text-sm leading-relaxed text-muted">
          Get one problem picked for your practice today. Ananya uses your topic ratings and recent results.
        </p>
        {state === 'idle' && (
          <Button block onClick={findRecommendation}>
            Find my daily recommendation
          </Button>
        )}
        {state === 'loading' && (
          <Button block loading disabled>
            Finding your problem…
          </Button>
        )}
        {state === 'success' && result && (
          <div aria-live="polite">
            <h3 className="mb-3 pr-7 text-lg font-semibold">{result.title}</h3>
            <div className="mb-3 flex flex-wrap gap-2">
              <Tag tone="accent">{result.topic}</Tag>
              <Tag tone={result.difficulty.toLowerCase()}>{result.difficulty}</Tag>
            </div>
            <p className="mb-5 text-sm leading-relaxed text-muted">{result.reason}</p>
            <Button to={`/solve/${encodeURIComponent(result.slug)}`} block>
              Open problem
            </Button>
          </div>
        )}
        {state === 'no_candidates' && (
          <p role="status" className="m-0 rounded-md border border-line bg-card-2 p-4 text-sm text-muted">
            {result?.message}
          </p>
        )}
        {state === 'error' && (
          <div role="alert">
            <p className="mb-4 text-sm text-danger">{result?.message}</p>
            <Button block onClick={findRecommendation}>Try again</Button>
          </div>
        )}
      </Modal>
    </>
  );
}
