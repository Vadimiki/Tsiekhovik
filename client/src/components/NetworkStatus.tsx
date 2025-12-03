import { useState, useEffect } from 'react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform: () => boolean;
    };
  }
}

export function NetworkStatus() {
  const [isOnline, setIsOnline] = useState(true);
  const [isRetrying, setIsRetrying] = useState(false);

  useEffect(() => {
    const updateOnlineStatus = () => {
      setIsOnline(navigator.onLine);
    };

    updateOnlineStatus();

    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);

    const loadCapacitorNetwork = async () => {
      if (window.Capacitor?.isNativePlatform()) {
        try {
          const { Network } = await import('@capacitor/network');
          
          const status = await Network.getStatus();
          setIsOnline(status.connected);

          Network.addListener('networkStatusChange', (status) => {
            setIsOnline(status.connected);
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
  }, []);

  const handleRetry = async () => {
    setIsRetrying(true);
    try {
      const response = await fetch('/api/health', { 
        method: 'HEAD',
        cache: 'no-store'
      });
      if (response.ok) {
        window.location.reload();
      }
    } catch (e) {
      setTimeout(() => setIsRetrying(false), 1000);
    }
  };

  if (isOnline) {
    return null;
  }

  return (
    <div 
      className="fixed inset-0 z-[200] bg-background flex flex-col items-center justify-center p-6"
      style={{ 
        paddingTop: 'env(safe-area-inset-top)',
        paddingBottom: 'env(safe-area-inset-bottom)'
      }}
      data-testid="network-offline-screen"
    >
      <div className="flex flex-col items-center max-w-md text-center">
        <div className="relative mb-6">
          <div className="w-24 h-24 rounded-full bg-[#35a776]/10 flex items-center justify-center animate-pulse">
            <WifiOff className="w-12 h-12 text-[#35a776]" />
          </div>
          <div className="absolute -top-1 -right-1 w-6 h-6 bg-destructive rounded-full flex items-center justify-center">
            <span className="text-destructive-foreground text-xs font-bold">!</span>
          </div>
        </div>

        <h1 className="text-2xl font-bold mb-3">Нет подключения</h1>
        
        <p className="text-muted-foreground mb-6 leading-relaxed">
          Проверьте подключение к интернету и попробуйте снова. 
          Для работы приложения требуется активное соединение.
        </p>

        <div className="bg-card border border-border rounded-xl p-4 mb-6 w-full">
          <h2 className="text-sm font-medium text-[#35a776] mb-2">Советы:</h2>
          <ul className="text-sm text-muted-foreground space-y-1 text-left">
            <li>• Проверьте Wi-Fi или мобильные данные</li>
            <li>• Включите и выключите режим полёта</li>
            <li>• Перезагрузите приложение</li>
          </ul>
        </div>

        <Button
          size="lg"
          className="w-full bg-[#35a776] hover:bg-[#2d8f66] text-white"
          onClick={handleRetry}
          disabled={isRetrying}
          data-testid="button-retry-connection"
        >
          {isRetrying ? (
            <>
              <RefreshCw className="w-5 h-5 mr-2 animate-spin" />
              Проверка...
            </>
          ) : (
            <>
              <RefreshCw className="w-5 h-5 mr-2" />
              Попробовать снова
            </>
          )}
        </Button>

        <div className="mt-8 pt-6 border-t border-border w-full">
          <p className="text-xs text-muted-foreground mb-2">Нужна помощь?</p>
          <a 
            href="tel:+79180010007" 
            className="text-[#35a776] font-medium hover:underline"
          >
            +7 918 001-00-07
          </a>
        </div>

        <div className="absolute bottom-6 text-xs text-muted-foreground/50 uppercase tracking-wider">
          ЦЕХОВИК
        </div>
      </div>
    </div>
  );
}
