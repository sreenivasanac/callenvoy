// Web: the document title of a page.

/** Sets the browser tab title while a page is shown; returns a function that puts the old title back. */
export function setTitle(title: string): () => void {
  const old = document.title;
  document.title = title;
  return () => {
    document.title = old;
  };
}

/** Trial of two design directions (index.html sets it before the first paint). Removed once one is chosen. */
export const DIR: 'a' | 'b' = document.documentElement.dataset.dir === 'b' ? 'b' : 'a';
