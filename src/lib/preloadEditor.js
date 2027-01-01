let started = false;

/** Fetch the code editor while the pointer is on its way to a problem, so the workspace opens with it ready. */
export function preloadEditor() {
  if (started || navigator.connection?.saveData) return;
  started = true;
  // the editor file itself: the feature index would pull in every solve page
  import('@/features/attempts/monaco').catch(() => { started = false; });
}
