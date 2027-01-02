import { useState } from 'react';
import { APPROACH_DRAFT } from '@/lib/approach';
import { drafts } from '@/lib/localData';

/** The explanation being written, saved on this device like code is. */
export function useApproachDraft(draftId) {
  const [text, setText] = useState(() => drafts.get(draftId, APPROACH_DRAFT) ?? '');
  const write = (next) => {
    setText(next);
    drafts.set(draftId, APPROACH_DRAFT, next);
  };
  return [text, write];
}
