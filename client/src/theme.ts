// Layout numbers that code needs, and the old colour names.
// The design tokens (colours, faces, type sizes, radii) live in global.css and are used as Tailwind classes:
// bg-page, text-ink, rounded-control. New code uses those classes.
// ponytail: the colour values are CSS variables, which is web-only; a native app needs a palette context instead.
import { useWindowDimensions } from 'react-native';

// Screens that still use StyleSheet read colours from here. Each old name points at its token in global.css.
// Remove a name when nothing imports it any more.
const OLD_NAMES = {
  bg: 'page', card: 'surface', card2: 'sunken', line: 'line', edge: 'edge', fg: 'ink', soft: 'ink-soft', muted: 'ink-muted',
  link: 'link', brand: 'accent', onAccent: 'on-accent', secondary: 'control', danger: 'danger', onDanger: 'on-danger',
  selected: 'accent-soft', onSelected: 'accent-ink', ok: 'live', okInk: 'on-live', okSoft: 'live-soft', okLine: 'live-line',
  okText: 'live-ink', warn: 'hold', questionBg: 'hold-soft', questionInk: 'hold-ink', bad: 'danger-line', err: 'danger-ink',
  errBg: 'danger-soft', blockedInk: 'danger-deep', info: 'info', infoBg: 'info-soft', infoInk: 'info-ink', pill: 'control',
  bubble: 'sunken', bubbleAi: 'accent-soft', scrim: 'scrim', topbar: 'bar', shadow: 'shadow', thumb: 'thumb',
} as const;
type ColorName = keyof typeof OLD_NAMES;
export const color = Object.fromEntries(Object.entries(OLD_NAMES).map(([k, v]) => [k, `var(--${v})`])) as Record<ColorName, string>;

export const space = { xxs: 2, bar: 3, xs: 4, s: 6, sm: 8, seg: 9, m: 10, input: 11, ml: 12, l: 14, xl: 16, btn: 18, xxl: 20, x3: 24, x4: 32, x5: 48 } as const;

export const radius = { bar: 2, s: 8, m: 10, l: 12, xl: 16, pill: 999 } as const;

export const font = {
  size: { xs: 13, s: 14, m: 14, base: 15, body: 16, l: 17, xl: 19, h3: 17, big: 21, h2: 24, h1: 30, heroNarrow: 38, hero: 60 },
  weight: { normal: '400', semi: '600', bold: '700', heavy: '800' },
  // The faces are set in global.css (files in public/fonts, declared in index.html).
  display: 'var(--face-display)',
  body: 'var(--face-body)',
  mono: 'var(--face-mono)',
  monoLineHeight: 1.5,
  heroLineHeight: 1.02,
  headLineHeight: 1.15,
  tracking: { brand: -0.3, hero: -1.5, head: -0.4 },
} as const;

export const lineHeight = 1.55;
export const border = { thin: 1, edge: 3, outline: 2 } as const;
export const meter = { height: 22, bars: [6, 12, 18, 10, 20, 14, 8, 16, 22, 12] } as const;
export const countdownHeight = 8;
export const callColumns = [2.4, 1.2, 0.5, 0.7, 0.9] as const; // call list columns on wide screens: business, status, length, cost, started
export const peopleColumns = [2.1, 0.7, 0.9, 0.5, 1.1, 1.6, 1.7] as const; // People table on wide screens: person, joined, last active, calls, minutes, state, actions
export const heroColumns = [5, 6] as const; // product page, wide screens: the headline | the example call
export const readWidth = 680; // a column of running text (privacy, terms, FAQ): under 80 characters a line
export const gridMinWidth = 240; // product page: the narrowest tile in a wrapping grid (one per row on phones)
export const stepBadge = 28; // product page and welcome card: the round step number
export const menuWidth = 260; // the account menu under the top bar
/** Keyboard focus on controls that also show a selected state (transcript lines, seek bar): unlike the brand border. */
export const focusRing = { color: color.fg, width: border.outline, offset: space.xxs } as const;
export const seekBar = { hit: 28, track: 6, thumb: 16, minWidth: 120 } as const; // recording seek bar
export const transcriptHeight = 460;
export const lineMaxWidth = '88%';
export const pressedOpacity = 0.85;
export const disabledOpacity = 0.5;
export const maxContent = 1080;
export const gateWidth = 420;
export const breakpoint = 768;

export const sideNavAt = 1024;

/** Room for a column of navigation at the side, and for the call view's side panel next to it. */
export function useSideNav() {
  return useWindowDimensions().width >= sideNavAt;
}

/** Wide layout (desktop) at 768 px and up, as in the mockups. */
export function useWide() {
  return useWindowDimensions().width >= breakpoint;
}
