import { useState, useEffect } from 'react';
import { WifiOff, Wifi, X } from 'lucide-react';

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform: () => boolean;
    };
  }
}

export function NetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [showBanner, setShowBanner] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const updateOnlineStatus = () => {
      const online = navigator.onLine;
      setIsOnline(online);
      
      if (!online && !dismissed) {
        setShowBanner(true);
      } else if (online) {
        setShowBanner(false);
        setDismissed(false);
      }
    };

    updateOnlineStatus();

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    const loadCapacitorNetwork = async () => {
      if (window.Capacitor?.isNativePlatform()) {
        try {
          const { Network } = await import('@capacitor/network');
          
          const status = await Network.getStatus();
          if (!status.connected && !dismissed) {
            setIsOnline(false);
            setShowBanner(true);
          }

          Network.addListener('networkStatusChange', (status) => {
            setIsOnline(status.connected);
            if (!status.connected && !dismissed) {
              setShowBanner(true);
            } else if (status.connected) {
              setShowBanner(false);
              setDismissed(false);
            }
          });
        } catch (e) {
          console.log('Network plugin not available, using browser API');
        }
      }
    };

    loadCapacitorNetwork();

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
    };
  }, [dismissed]);

  const handleDismiss = () => {
    setShowBanner(false);
    setDismissed(true);
  };

  if (!showBanner) {
    return null;
  }

  return (
    <div 
      className="fixed top-0 left-0 right-0 z-[100] bg-amber-600 text-white shadow-lg animate-in slide-in-from-top duration-300"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
      data-testid="network-offline-banner"
    >
      <div className="flex items-center justify-between px-4 py-2 max-w-screen-xl mx-auto">
        <div className="flex items-center gap-3">
          <WifiOff className="w-5 h-5 flex-shrink-0" />
          <div>
            <p className="font-medium text-sm">Офлайн-режим</p>
            <p className="text-xs text-white/80">
              Каталог доступен из кэша. AI-консультант требует интернет.
            </p>
          </div>
        </div>
        
        <button
          onClick={handleDismiss}
          className="p-1.5 hover:bg-white/20 rounded-full transition-colors flex-shrink-0"
          aria-label="Закрыть"
          data-testid="button-dismiss-offline-banner"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

export function OfflineIndicator() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const updateStatus = () => setIsOnline(navigator.onLine);
    updateStatus();

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);

    const loadCapacitorNetwork = async () => {
      if (window.Capacitor?.isNativePlatform()) {
        try {
          const { Network } = await import('@capacitor/network');
          const status = await Network.getStatus();
          setIsOnline(status.connected);

          Network.addListener('networkStatusChange', (status) => {
            setIsOnline(status.connected);
          });
        } catch (e) {}
      }
    };
    loadCapacitorNetwork();

    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
    };
  }, []);

  if (isOnline) {
    return (
      <div className="flex items-center gap-1.5 text-xs text-green-500" data-testid="status-online">
        <Wifi className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Онлайн</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 text-xs text-amber-500" data-testid="status-offline">
      <WifiOff className="w-3.5 h-3.5" />
      <span className="hidden sm:inline">Офлайн</span>
    </div>
  );
}

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const updateStatus = () => setIsOnline(navigator.onLine);
    updateStatus();

    window.addEventListener('online', updateStatus);
    window.addEventListener('offline', updateStatus);

    const loadCapacitorNetwork = async () => {
      if (window.Capacitor?.isNativePlatform()) {
        try {
          const { Network } = await import('@capacitor/network');
          const status = await Network.getStatus();
          setIsOnline(status.connected);

          Network.addListener('networkStatusChange', (status) => {
            setIsOnline(status.connected);
          });
        } catch (e) {}
      }
    };
    loadCapacitorNetwork();

    return () => {
      window.removeEventListener('online', updateStatus);
      window.removeEventListener('offline', updateStatus);
    };
  }, []);

  return { isOnline };
}
