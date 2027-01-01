import { useState } from 'react';
import { Flag } from 'lucide-react';
import { useReport } from '@/api/hooks';
import { Banner, Button, Field, Modal, Select, TextArea, useToast } from '@/components/ui';

const KINDS = [['statement', 'The statement is unclear or wrong'], ['tests', 'A test case looks wrong'], ['starter-code', 'The starter code does not work'], ['other', 'Something else']];
const MIN = 10;

export function ReportProblem({ problemId }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState('statement');
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);
  const report = useReport();
  const toast = useToast();
  const short = text.trim().length < MIN;
  const close = () => { setOpen(false); setTried(false); report.reset(); };
  const send = async (e) => {
    e.preventDefault();
    setTried(true);
    if (short) return;
    try {
      await report.mutateAsync({ problemId, kind, text: text.trim() });
    } catch {
      return; // shown in the dialog; the text stays
    }
    setText('');
    close();
    toast('Thanks, we will look at this problem');
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-8 w-fit cursor-pointer items-center gap-1.5 rounded-sm text-[13px] font-semibold text-muted hover:text-fg"><Flag size={14} aria-hidden="true" /> Report a problem</button>
      <Modal open={open} onClose={close} title="Report a problem" size="sm"
        footer={<><Button variant="ghost" onClick={close}>Cancel</Button><Button type="submit" form="report-problem" loading={report.isPending}>Send report</Button></>}>
        <form id="report-problem" onSubmit={send} noValidate>
          <Field label="What is wrong?">{(a) => <Select {...a} value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</Select>}</Field>
          <Field label="Details" error={tried && short ? `Add a few more words (at least ${MIN} characters)` : undefined} hint="For a test case, say which input and what you expected.">
            {(a) => <TextArea {...a} rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} />}
          </Field>
          {report.isError && <Banner tone="danger">{report.error.code === 'FEATURE_UNAVAILABLE' ? 'Reports can’t be sent yet. Your text is still here, so please try again later.' : report.error.message}</Banner>}
        </form>
      </Modal>
    </>
  );
}
