import { QueryClient, QueryFunction } from "@tanstack/react-query";

async function throwIfResNotOk(res: Response) {
  if (!res.ok) {
    const text = (await res.text()) || res.statusText;
    throw new Error(`${res.status}: ${text}`);
  }
}

export async function apiRequest(
  method: string,
  url: string,
  data?: unknown | undefined,
): Promise<Response> {
  const res = await fetch(url, {
    method,
    headers: data ? { "Content-Type": "application/json" } : {},
    body: data ? JSON.stringify(data) : undefined,
    credentials: "include",
  });

  await throwIfResNotOk(res);
  return res;
}

type UnauthorizedBehavior = "returnNull" | "throw";
export const getQueryFn: <T>(options: {
  on401: UnauthorizedBehavior;
}) => QueryFunction<T> =
  ({ on401: unauthorizedBehavior }) =>
  async ({ queryKey }) => {
    const url = queryKey.join("/") as string;
    
    try {
      const res = await fetch(url, {
        credentials: "include",
      });

      if (unauthorizedBehavior === "returnNull" && res.status === 401) {
        return null;
      }

      const isFromCache = res.headers.get('X-Served-From') === 'cache';
      const isOfflineMode = res.headers.get('X-Offline-Mode') === 'true';
      
      if (isFromCache || isOfflineMode) {
        console.log('[QueryClient] Data served from cache:', url);
      }

      await throwIfResNotOk(res);
      return await res.json();
    } catch (error) {
      if (!navigator.onLine) {
        console.log('[QueryClient] Offline, checking cache for:', url);
        const cacheNames = await caches.keys();
        const dataCache = cacheNames.find(name => name.includes('cehovik-data-'));
        if (dataCache) {
          const cache = await caches.open(dataCache);
          const cachedResponse = await cache.match(url);
          if (cachedResponse) {
            console.log('[QueryClient] Found cached data for:', url, 'from cache:', dataCache);
            return await cachedResponse.json();
          }
        }
      }
      throw error;
    }
  };

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      queryFn: getQueryFn({ on401: "throw" }),
      refetchInterval: false,
      refetchOnWindowFocus: false,
      staleTime: Infinity,
      retry: (failureCount, error) => {
        if (!navigator.onLine) return false;
        return failureCount < 2;
      },
      networkMode: 'offlineFirst',
    },
    mutations: {
      retry: false,
      networkMode: 'online',
    },
  },
});
