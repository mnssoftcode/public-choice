import { useCallback } from 'react';
import { useRouter, type Href } from 'expo-router';

/**
 * Goes back when there is a screen to return to. When a screen was opened
 * directly (shared link, notification, app restart) there is no history, so
 * router.back() would do nothing; in that case we open `fallback` instead.
 */
export function useGoBack(fallback: Href = '/(tabs)') {
  const router = useRouter();

  return useCallback(() => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(fallback);
    }
  }, [router, fallback]);
}
