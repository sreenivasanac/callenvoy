// Layout numbers that code needs. The design tokens (colours, faces, type sizes, radii) live in global.css and are
// used as Tailwind classes (bg-page, text-ink, rounded-control); DESIGN.md at the repo root says when to use which.
import { useWindowDimensions } from 'react-native';

/** Tokens as CSS variables, for the few props that take a colour value and not a class (a switch's track, a
 *  field's placeholder).
 *  ponytail: CSS variables are web-only; a native app needs the values from a palette context instead. */
export const cssColor = { edge: 'var(--edge)', accent: 'var(--accent)', thumb: 'var(--thumb)', inkMuted: 'var(--ink-muted)' } as const;

export const meter = { height: 22, bars: [6, 12, 18, 10, 20, 14, 8, 16, 22, 12] } as const; // the audio level meter
export const callColumns = [2.4, 1.2, 0.5, 0.7, 0.9] as const; // call list columns on wide screens: business, status, length, cost, started
export const peopleColumns = [2.1, 0.7, 0.9, 0.5, 1.1, 1.6, 1.7] as const; // People table on wide screens: person, joined, last active, calls, minutes, state, actions
export const transcriptHeight = 460; // the transcript scrolls inside this height
export const bodyLine = 23; // one line of body text in px (text-body: 15 px at 1.55), for the height of a text area

// The same widths as Tailwind's md and lg. Use the hooks only where the structure of a page changes;
// styling that changes with the width is written as md: and lg: classes.
export const breakpoint = 768;
export const sideNavAt = 1024;

/** Room for a column of navigation at the side, and for the call view's side panel next to it. */
export function useSideNav() {
  return useWindowDimensions().width >= sideNavAt;
}

/** Wide layout (desktop) at 768 px and up. */
export function useWide() {
  return useWindowDimensions().width >= breakpoint;
}
