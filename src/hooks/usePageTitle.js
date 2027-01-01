import { useEffect } from 'react';
import { useLocation } from 'react-router';

export const SITE_TITLE = 'Calibr8 · Get better quietly';

/** Sets the browser tab title. Runs after RootLayout's route default, so pages can be more specific. */
export function usePageTitle(title) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (typeof title === 'string' && title) document.title = `${title} · Calibr8`;
  }, [title, pathname]);
}
