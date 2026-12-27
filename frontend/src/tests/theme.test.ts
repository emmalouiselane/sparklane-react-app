import {
  applyThemePreference,
  getThemeBrandAssets,
  isLightTheme,
  THEME_PREFERENCES,
} from '../helpers/theme';

const lightThemes = new Set(['light', 'cherry-blossom', 'misty-lavender']);
const suffixes: Record<string, string> = {
  light: '-light',
  'cherry-blossom': '-cherry-blossom',
  'misty-lavender': '-misty-lavender',
};
const environment = process.env as Record<string, string | undefined>;
const originalPublicUrl = environment.PUBLIC_URL;

beforeEach(() => {
  delete environment.PUBLIC_URL;
  document.head.innerHTML = `
    <meta name="theme-color" content="#101713">
    <link id="app-favicon" rel="icon" href="/favicon.ico">
    <link id="app-touch-icon" rel="apple-touch-icon" href="/logo192.png">
    <link id="app-manifest" rel="manifest" href="/manifest.json">
  `;
});

afterEach(() => {
  if (originalPublicUrl === undefined) delete environment.PUBLIC_URL;
  else environment.PUBLIC_URL = originalPublicUrl;
  delete document.documentElement.dataset.theme;
});

test.each(THEME_PREFERENCES)('%s uses the matching brand assets and browser metadata', theme => {
  const suffix = suffixes[theme] || '';
  expect(isLightTheme(theme)).toBe(lightThemes.has(theme));
  const assets = getThemeBrandAssets(theme);
  expect(assets.mark).toBe(`/sparklane-mark${suffix}.png`);
  expect(assets.logo).toBe(`/sparklane-logo${suffix}.png`);
  applyThemePreference(theme);
  expect(document.documentElement.dataset.theme).toBe(theme);
  expect(document.querySelector('#app-favicon')?.getAttribute('href')).toBe(`/favicon${suffix}.ico`);
  expect(document.querySelector('#app-touch-icon')?.getAttribute('href')).toBe(`/logo192${suffix}.png`);
  expect(document.querySelector('#app-manifest')?.getAttribute('href')).toBe(`/manifest${suffix}.json`);
});

test('switching back to a dark theme restores the original icons without duplicate links', () => {
  applyThemePreference('light');
  applyThemePreference('deep-lake');
  expect(document.querySelector('#app-favicon')?.getAttribute('href')).toBe('/favicon.ico');
  expect(document.querySelector('#app-touch-icon')?.getAttribute('href')).toBe('/logo192.png');
  expect(document.querySelector('#app-manifest')?.getAttribute('href')).toBe('/manifest.json');
  expect(document.querySelectorAll('link[rel="icon"]')).toHaveLength(1);
  expect(document.querySelector('meta[name="theme-color"]')?.getAttribute('content')).toBe('#101923');
});

test('brand assets respect a configured public path', () => {
  environment.PUBLIC_URL = '/planner/';
  const assets = getThemeBrandAssets('light');
  expect(assets.mark).toBe('/planner/sparklane-mark-light.png');
  expect(assets.favicon).toBe('/planner/favicon-light.ico');
  expect(assets.manifest).toBe('/planner/manifest-light.json');
});

test('each light theme has its own logo, favicon and installation manifest', () => {
  const assets = (['light', 'cherry-blossom', 'misty-lavender'] as const).map(getThemeBrandAssets);
  expect(new Set(assets.map(asset => asset.mark)).size).toBe(3);
  expect(new Set(assets.map(asset => asset.logo)).size).toBe(3);
  expect(new Set(assets.map(asset => asset.favicon)).size).toBe(3);
  expect(new Set(assets.map(asset => asset.manifest)).size).toBe(3);
});
