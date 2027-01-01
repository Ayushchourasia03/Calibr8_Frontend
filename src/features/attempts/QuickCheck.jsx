import { useState } from 'react';
import { useQuickCheck } from '@/api/hooks';
import { Button, CodeView, Field, Modal, TextArea } from '@/components/ui';

/** A line worth explaining from the code just submitted: a loop, then a condition, then the longest line. */
function lineToExplain(code) {
  const lines = code.split('\n').filter((l) => l.trim().length > 6 && !/^\s*(#|\/\/|\/\*|\*|import |using |#include)/.test(l));
  return lines.find((l) => /\b(while|for)\b/.test(l)) ?? lines.find((l) => /\bif\b/.test(l)) ?? [...lines].sort((a, b) => b.length - a.length)[0] ?? code.split('\n')[0];
}

/** Explain one line of your own code to release the strict bonus. Opens after the attempt, or later from the result page. */
export function QuickCheck({ attemptId, code, onSkip, onPassed }) {
  const quick = useQuickCheck();
  const [answer, setAnswer] = useState('');
  const line = lineToExplain(code);
  return (
    <Modal open dismissable={false} title="Quick check · about 1 minute"
      footer={<><Button variant="ghost" onClick={onSkip}>Skip for now</Button><Button loading={quick.isPending} disabled={answer.trim().length < 10} onClick={() => quick.mutate({ attemptId, answer }, { onSuccess: onPassed })}>Submit answer</Button></>}>
      <p className="text-muted">{line ? 'Explain one line of your own code.' : 'Explain the main idea of your solution.'} Passing releases the bonus; skipping keeps your base points, and you can come back to this from the result page.</p>
      {line && <CodeView code={line} className="my-3" />}
      <Field label={line ? 'What does this line do, and why is it there?' : 'What does your solution do, and why does it work?'} error={quick.error?.message}>{(a) => <TextArea {...a} rows={3} value={answer} onChange={(e) => setAnswer(e.target.value)} />}</Field>
    </Modal>
  );
}
