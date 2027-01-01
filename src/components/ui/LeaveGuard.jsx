import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import { Button } from './Button';
import { Modal } from './Modal';

/**
 * Asks before leaving while `when` is true: in-app links and Back get our dialog,
 * closing or reloading the tab gets the browser's own.
 */
export function LeaveGuard({ when, title = 'Leave this page?', stay = 'Stay here', leave = 'Leave', children }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) => when && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!when) return undefined;
    const ask = (e) => e.preventDefault();
    window.addEventListener('beforeunload', ask);
    return () => window.removeEventListener('beforeunload', ask);
  }, [when]);
  const blocked = blocker.state === 'blocked';
  return (
    <Modal
      open={blocked}
      onClose={() => blocker.reset?.()}
      title={title}
      size="sm"
      footer={<><Button variant="ghost" onClick={() => blocker.proceed?.()}>{leave}</Button><Button onClick={() => blocker.reset?.()}>{stay}</Button></>}
    >
      <div className="text-muted">{children}</div>
    </Modal>
  );
}
