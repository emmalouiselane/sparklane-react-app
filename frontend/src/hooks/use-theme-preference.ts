import { useSyncExternalStore } from 'react';
import { getThemePreference, THEME_CHANGED_EVENT, ThemePreference } from '../helpers/theme';

function subscribe(onChange: () => void) {
  window.addEventListener(THEME_CHANGED_EVENT, onChange);
  return () => window.removeEventListener(THEME_CHANGED_EVENT, onChange);
}

function getSnapshot(): ThemePreference {
  return getThemePreference(document.documentElement.dataset.theme);
}

export function useThemePreference() {
  return useSyncExternalStore(subscribe, getSnapshot, () => 'dark' as ThemePreference);
}
