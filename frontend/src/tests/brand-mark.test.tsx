import React from 'react';
import { act, render } from '@testing-library/react';
import BrandMark from '../components/brand-mark';
import { applyThemePreference, getThemeBrandAssets, THEME_PREFERENCES } from '../helpers/theme';

afterEach(() => { delete document.documentElement.dataset.theme; });

test('the displayed brand image follows live theme changes and rollback', () => {
  const { container } = render(<BrandMark className="sidebar-brand-icon" />);
  for (const theme of THEME_PREFERENCES) {
    act(() => applyThemePreference(theme));
    expect(container.querySelectorAll('img')).toHaveLength(1);
    expect(container.querySelector('img')?.getAttribute('src')).toBe(getThemeBrandAssets(theme).mark);
  }
  act(() => applyThemePreference('cherry-blossom'));
  act(() => applyThemePreference('dark'));
  expect(container.querySelector('img')?.getAttribute('src')).toBe(getThemeBrandAssets('dark').mark);
});

test('mounting after the theme has been applied uses the current artwork immediately', () => {
  applyThemePreference('misty-lavender');
  const { container } = render(<BrandMark />);
  expect(container.querySelector('img')?.getAttribute('src')).toBe(getThemeBrandAssets('misty-lavender').mark);
});
