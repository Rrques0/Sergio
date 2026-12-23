import { useSyncExternalStore } from "react";

/** Shared between the page text (React) and the 3D scene (frame loop). */
type Snapshot = { awake: boolean; ready: boolean; selected: string | null };

let snap: Snapshot = { awake: false, ready: false, selected: null };
const listeners = new Set<() => void>();

/** Written every scroll or drag event and read every frame. Never causes a React render. */
export const live = {
  /** 0 → 1 through the pinned section. */
  p: 0,
  yaw: 0,
  pitch: 0,
  dragging: false,
  wokeAt: 0,
  /** The exact piece that was clicked, when there is more than one of its kind. */
  pick: null as null | { node?: string; instance?: number },
};

export const story = {
  get: () => snap,
  set(next: Partial<Snapshot>) {
    if (next.awake !== undefined && next.awake !== snap.awake) live.wokeAt = performance.now();
    snap = { ...snap, ...next };
    listeners.forEach((l) => l());
  },
  select(id: string | null, pick: (typeof live)["pick"] = null) {
    live.pick = pick;
    story.set({ selected: id });
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
};

const server: Snapshot = { awake: false, ready: false, selected: null };
export const useStory = () => useSyncExternalStore(story.subscribe, story.get, () => server);
