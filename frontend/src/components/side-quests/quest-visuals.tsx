import React from 'react';
import {
  Moon,
  CupHot,
  Sun,
  Droplet,
  HouseDoor,
  Flower1,
  Compass,
  Bag,
  ShieldCheck,
  Tree,
  Book,
  Pencil,
  Stars,
} from 'react-bootstrap-icons';
export const ICONS: Record<string, React.ElementType> = {
  moon: Moon,
  cup: CupHot,
  sun: Sun,
  droplet: Droplet,
  house: HouseDoor,
  flower: Flower1,
  compass: Compass,
  bag: Bag,
  shield: ShieldCheck,
  sprout: Tree,
  book: Book,
  pencil: Pencil,
  star: Stars,
};
export const CATEGORY_ICONS = {
  practical: 'bag',
  discovery: 'flower',
  recovery: 'moon',
  joint: 'sprout',
};
export const dateLabel = (value: string) =>
  new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export function Icon({ name, size = 22 }: { name: string; size?: number }) {
  const Component = ICONS[name] || Compass;
  return <Component size={size} aria-hidden="true" />;
}
export function SideQuestsLandscape() {
  return (
    <svg className="sq-landscape" viewBox="0 0 440 230" fill="none" aria-hidden="true">
      <circle cx="298" cy="60" r="30" fill="currentColor" opacity=".25" />
      <path
        d="M0 160C80 70 155 118 220 126C300 138 335 74 440 120V230H0Z"
        fill="currentColor"
        opacity=".12"
      />
      <path
        d="M0 190C110 116 180 198 269 160C347 127 384 167 440 149V230H0Z"
        fill="currentColor"
        opacity=".17"
      />
      <path
        d="M212 230C214 199 337 195 312 172C295 157 247 161 264 139"
        stroke="currentColor"
        strokeWidth="14"
        opacity=".19"
      />
      <path
        d="M100 193V60M100 91C60 95 61 59 69 41C92 48 106 65 100 91ZM100 116C144 112 145 75 136 58C110 66 94 90 100 116ZM100 148C57 148 47 122 51 101C79 100 101 122 100 148Z"
        stroke="currentColor"
        strokeWidth="2"
        fill="currentColor"
        fillOpacity=".2"
      />
      <path
        d="M372 203V114M372 151C344 144 347 122 351 108C369 114 377 131 372 151ZM372 177C402 171 405 144 400 131C380 136 368 154 372 177Z"
        stroke="currentColor"
        strokeWidth="2"
        fill="currentColor"
        fillOpacity=".16"
      />
      <path
        d="M170 192V166M160 176L170 166L180 176M180 192V179M175 184L180 179L185 184"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M219 71Q228 62 237 71M237 71Q246 62 255 71"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        opacity=".6"
      />
      <circle cx="53" cy="189" r="3" fill="currentColor" />
      <circle cx="340" cy="198" r="2" fill="currentColor" />
    </svg>
  );
}
