// jest-expo stubs every native module function with `jest.fn()`, so the stub
// of `addNetworkStateListener` returns no subscription for React Query to remove.
jest.mock("expo-network", () => ({
  addNetworkStateListener: () => ({ remove: () => undefined }),
}));
