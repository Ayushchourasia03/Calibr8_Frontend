import { useLocation, useNavigate } from 'react-router';
import { Lock } from 'lucide-react';
import { Modal } from '@/components/ui';
import { Button } from '@/components/ui';
import { signInPath } from '@/lib/auth';

/** Shown to signed-out visitors who try to open a members-only page or company. Signing in returns them here. */
export function SignInGateModal({ onClose, what = 'this page' }) {
  const loc = useLocation();
  const navigate = useNavigate();
  return (
    <Modal open onClose={onClose} size="sm" title="Log in to continue" icon={<Lock size={18} aria-hidden="true" />}>
      <p className="m-0 text-[14.5px] text-muted">Please log in or create a free account to see {what}.</p>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={() => navigate(signInPath(loc, 'signup'))}>Create account</Button>
        <Button onClick={() => navigate(signInPath(loc))}>Log in</Button>
      </div>
    </Modal>
  );
}
