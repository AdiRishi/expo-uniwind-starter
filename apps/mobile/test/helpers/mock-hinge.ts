import type { Hinge } from "expo-hinge";

export const mockHingeState: { current: Hinge | null } = { current: null };

export function setMockHinge(next: Hinge | null) {
  mockHingeState.current = next;
}
