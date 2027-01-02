import { useRef } from 'react';
import { useApplyTheme, useShowApplied } from '@/api/hooks';
import { USE_MOCKS } from '@/api/client';
import { useTheme } from '@/theme/ThemeProvider';
import { useToast } from '@/components/ui';

/**
 * Puts a theme on at once and tells the account in the background, so a slow connection never
 * holds up the look. Quick choices are saved one after another; if the last one can't be saved,
 * the theme that is saved comes back with the reason.
 */
export function useEquipTheme() {
  const { skin, setSkin } = useTheme();
  const { mutateAsync } = useApplyTheme();
  const showApplied = useShowApplied();
  const toast = useToast();
  const now = useRef({ saving: 0, saved: null, wanted: null });

  return async (theme) => {
    const s = now.current;
    if (!s.saving) s.saved = skin;
    s.wanted = theme.id;
    setSkin(theme.id);
    toast(`${theme.name} applied`);
    if (USE_MOCKS) return;
    showApplied(theme.id);
    s.saving += 1;
    try {
      await mutateAsync(theme.id);
      s.saved = theme.id;
    } catch (e) {
      if (s.wanted !== theme.id) return; // another theme was chosen since
      setSkin(s.saved);
      showApplied(s.saved);
      toast(`${theme.name} could not be saved. ${e.message}`, { tone: 'danger' });
    } finally {
      s.saving -= 1;
    }
  };
}
