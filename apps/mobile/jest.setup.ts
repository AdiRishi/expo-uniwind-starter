import { mockHingeState } from "./test/helpers/mock-hinge";

// jest-expo stubs every native module function with `jest.fn()`, so the stub
// of `addNetworkStateListener` returns no subscription for React Query to remove.
jest.mock("expo-network", () => ({
  addNetworkStateListener: () => ({ remove: () => undefined }),
}));

// Controlled mock for `expo-hinge` and `expo-hinge/reanimated` so tests default
// to a non-foldable device (`null`) and can simulate any hinge posture.
jest.mock("expo-hinge", () => ({
  isAvailable: () => mockHingeState.current !== null,
  getHinge: () => mockHingeState.current,
  useHinge: () => mockHingeState.current,
  addHingeListener: () => ({ remove: () => undefined }),
}));

jest.mock("expo-hinge/reanimated", () => ({
  useAnimatedHinge: () => ({
    value: mockHingeState.current,
    get: () => mockHingeState.current,
    set: (next: typeof mockHingeState.current) => {
      mockHingeState.current = next;
    },
  }),
  addHingeWorkletListener: () => ({ remove: () => undefined }),
}));
