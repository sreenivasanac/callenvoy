// Web: a focus-visible ring of its own (global.css, [data-focus="ring"]) for controls that also show a selected
// state in the accent colour (the playing transcript line, the seek bar), where the default ring would not stand out.

/** Props for an element that gets the ring. */
export function focusRingProps() {
  return { dataSet: { focus: 'ring' } as const };
}
