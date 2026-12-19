/**
 * Tiny shared state between the finish-level table / labels (DOM) and the
 * exploded stack (WebGL). The canvas reads and writes it every frame, so
 * hovering a row never re-renders React.
 */
export const finishStackStore: { hovered: number; labels: (HTMLElement | null)[] } = { hovered: -1, labels: [] };
