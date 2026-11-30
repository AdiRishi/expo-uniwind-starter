import {
  focusManager,
  onlineManager,
  QueryClient,
  useQuery,
  type DefaultError,
  type QueryKey,
  type UseQueryOptions,
  type UseQueryResult,
} from "@tanstack/react-query";
import * as Network from "expo-network";
import { useIsFocused } from "expo-router";
import { AppState } from "react-native";

// One retry, so a stopped API server surfaces as an error within seconds
// instead of after three backoff retries.
export const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

// React Query listens for focus and connectivity through browser events, which
// React Native never fires. Web keeps the browser defaults.
if (process.env.EXPO_OS !== "web") {
  focusManager.setEventListener((setFocused) => {
    const subscription = AppState.addEventListener("change", (status) => setFocused(status === "active"));
    return () => subscription.remove();
  });

  onlineManager.setEventListener((setOnline) => {
    // The listener reports only changes, so read the state the app starts with.
    void Network.getNetworkStateAsync().then((state) => setOnline(state.isConnected === true));
    const subscription = Network.addNetworkStateListener((state) => setOnline(state.isConnected === true));
    return () => subscription.remove();
  });
}

/**
 * `useQuery` for a screen inside a navigator.
 *
 * Navigators keep screens mounted after you leave them, so a plain `useQuery`
 * keeps rendering and refetching in the background. This one detaches while
 * the screen is blurred and keeps the cached data. Coming back refetches if
 * the data is stale.
 */
export function useScreenQuery<
  TQueryFnData = unknown,
  TError = DefaultError,
  TData = TQueryFnData,
  TQueryKey extends QueryKey = QueryKey,
>(options: UseQueryOptions<TQueryFnData, TError, TData, TQueryKey>): UseQueryResult<TData, TError> {
  const isFocused = useIsFocused();

  return useQuery({ ...options, subscribed: (options.subscribed ?? true) && isFocused });
}
