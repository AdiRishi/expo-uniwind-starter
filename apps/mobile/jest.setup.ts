import { useSyncExternalStore as mockUseSyncExternalStore } from "react";

import { mockHinge } from "./test/helpers/mock-hinge";

// jest-expo stubs every native module function with `jest.fn()`, so the stub
// of `addNetworkStateListener` returns no subscription for React Query to remove.
jest.mock("expo-network", () => ({
  addNetworkStateListener: () => ({ remove: () => undefined }),
}));

// Tests default to a device with no hinge (`null`). `setMockHinge` simulates
// any hinge state and fold.
jest.mock("expo-hinge", () => ({
  isAvailable: () => mockHinge.get() !== null,
  getHinge: mockHinge.get,
  useHinge: () => mockUseSyncExternalStore(mockHinge.subscribe, mockHinge.get),
  addHingeListener: () => ({ remove: () => undefined }),
}));

jest.mock("expo-hinge/reanimated", () => ({
  useAnimatedHinge: () => ({ value: mockHinge.get(), get: mockHinge.get, set: () => undefined }),
  addHingeWorkletListener: () => ({ remove: () => undefined }),
}));

// Swipe gestures cannot run under Jest, and the swipeable reads a shared value
// API that Reanimated's Jest mock lacks. Rows render without the swipe, and
// tests delete them through the row's accessibility action.
jest.mock("react-native-gesture-handler/ReanimatedSwipeable", () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => children,
}));
