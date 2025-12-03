import { useState, useEffect, useCallback } from 'react';

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform: () => boolean;
    };
  }
}

interface OfflineState {
  isOnline: boolean;
  isOfflineMode: boolean;
  cachedDataAvailable: boolean;
}

interface CacheStatus {
  dataCount: number;
  imageCount: number;
  cached: {
    machinery: boolean;
    categories: boolean;
    news: boolean;
  };
}

export function useOffline() {
  const [state, setState] = useState<OfflineState>({
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    isOfflineMode: false,
    cachedDataAvailable: false,
  });
  const [cacheStatus, setCacheStatus] = useState<CacheStatus | null>(null);

  const checkCacheStatus = useCallback(async () => {
    if ('serviceWorker' in navigator) {
      const controller = navigator.serviceWorker.controller;
      if (controller) {
        return new Promise<CacheStatus>((resolve) => {
          const messageChannel = new MessageChannel();
          
          messageChannel.port1.onmessage = (event) => {
            resolve(event.data as CacheStatus);
          };

          controller.postMessage(
            { type: 'GET_CACHE_STATUS' },
            [messageChannel.port2]
          );

          setTimeout(() => {
            resolve({
              dataCount: 0,
              imageCount: 0,
              cached: { machinery: false, categories: false, news: false }
            });
          }, 1000);
        });
      }
    }
    return null;
  }, []);

  const prefetchCatalog = useCallback(async () => {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.controller.postMessage({
        type: 'CACHE_URLS',
        urls: ['/api/machinery', '/api/categories', '/api/news']
      });
    }
  }, []);

  useEffect(() => {
    const updateOnlineStatus = async () => {
      const online = navigator.onLine;
      
      if (!online) {
        const status = await checkCacheStatus();
        setCacheStatus(status);
        setState(prev => ({
          ...prev,
          isOnline: false,
          isOfflineMode: true,
          cachedDataAvailable: status?.cached?.machinery && status?.cached?.categories || false,
        }));
      } else {
        setState(prev => ({
          ...prev,
          isOnline: true,
          isOfflineMode: false,
        }));
        prefetchCatalog();
      }
    };

    updateOnlineStatus();

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    const loadCapacitorNetwork = async () => {
      if (window.Capacitor?.isNativePlatform()) {
        try {
          const { Network } = await import('@capacitor/network');
          
          const networkStatus = await Network.getStatus();
          if (!networkStatus.connected) {
            updateOnlineStatus();
          }

          Network.addListener('networkStatusChange', (status) => {
            if (status.connected) {
              setState(prev => ({ ...prev, isOnline: true, isOfflineMode: false }));
              prefetchCatalog();
            } else {
              updateOnlineStatus();
            }
          });
        } catch (e) {
          console.log('Network plugin not available');
        }
      }
    };

    loadCapacitorNetwork();

    if (navigator.onLine) {
      prefetchCatalog();
    }

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, [checkCacheStatus, prefetchCatalog]);

  return {
    ...state,
    cacheStatus,
    prefetchCatalog,
    checkCacheStatus,
  };
}

export function useOfflineIndicator() {
  const [showIndicator, setShowIndicator] = useState(false);
  const { isOnline, cachedDataAvailable } = useOffline();

  useEffect(() => {
    if (!isOnline && cachedDataAvailable) {
      setShowIndicator(true);
    } else {
      setShowIndicator(false);
    }
  }, [isOnline, cachedDataAvailable]);

  return { showIndicator, isOnline, cachedDataAvailable };
}
