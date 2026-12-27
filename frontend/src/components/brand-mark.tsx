import React from 'react';
import { getThemeBrandAssets } from '../helpers/theme';
import { useThemePreference } from '../hooks/use-theme-preference';

import '../assets/styles/brand-mark.css';

export default function BrandMark({ className = '' }: { className?: string }) {
  const theme = useThemePreference();
  const assets = getThemeBrandAssets(theme);
  return (
    <img
      className={`brand-mark ${className}`.trim()}
      src={assets.mark}
      srcSet={`${assets.touchIcon} 192w, ${assets.mark} 530w`}
      sizes="38px"
      width={530}
      height={530}
      alt=""
      aria-hidden="true"
    />
  );
}
