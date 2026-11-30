import type { Hinge } from "expo-hinge";

let current: Hinge | null = null;
const listeners = new Set<() => void>();

/** The hinge the `expo-hinge` mock in `jest.setup.ts` reports. */
export const mockHinge = {
  get: () => current,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

/**
 * Sets the hinge a new render starts with. It notifies no subscribers, because
 * the app trees of earlier tests are still mounted.
 */
export function resetMockHinge(next: Hinge | null) {
  current = next;
}

/** Sets the hinge and re-renders every component that reads it, as a device fold does. */
export function setMockHinge(next: Hinge | null) {
  current = next;
  for (const listener of listeners) {
    listener();
  }
}
