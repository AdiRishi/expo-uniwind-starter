import { mockHinge } from "./test/helpers/mock-hinge";

// jest-expo stubs every native module function with `jest.fn()`, whose results
// React Query cannot use. Tests run online.
jest.mock("expo-network", () => ({
  getNetworkStateAsync: async () => ({ isConnected: true }),
  addNetworkStateListener: () => ({ remove: () => undefined }),
}));

// Tests default to a device with no hinge (`null`). `setMockHinge` simulates
// any hinge state and fold.
jest.mock("expo-hinge", () => ({
  isAvailable: () => mockHinge.get() !== null,
  getHinge: mockHinge.get,
  addHingeListener: (listener: () => void) => ({ remove: mockHinge.subscribe(listener) }),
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
