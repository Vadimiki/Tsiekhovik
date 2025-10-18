import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Bell, BellOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function PushNotificationManager() {
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [registration, setRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    if ('serviceWorker' in navigator && 'PushManager' in window) {
      setIsSupported(true);
      registerServiceWorker();
    }
  }, []);

  const registerServiceWorker = async () => {
    try {
      const reg = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      });
      console.log('Service Worker registered:', reg);
      setRegistration(reg);

      const subscription = await reg.pushManager.getSubscription();
      setIsSubscribed(!!subscription);
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  };

  const urlBase64ToUint8Array = (base64String: string) => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const subscribeUser = async () => {
    if (!registration) {
      toast({
        title: "Ошибка",
        description: "Service Worker не зарегистрирован",
        variant: "destructive",
      });
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        toast({
          title: "Уведомления заблокированы",
          description: "Разрешите уведомления в настройках браузера",
          variant: "destructive",
        });
        return;
      }

      const response = await fetch('/api/push/vapid-key');
      const { publicKey } = await response.json();

      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey)
      });

      const subscriptionObject = subscription.toJSON();
      
      await fetch('/api/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endpoint: subscriptionObject.endpoint!,
          p256dh: subscriptionObject.keys!.p256dh,
          auth: subscriptionObject.keys!.auth,
        }),
      });

      setIsSubscribed(true);
      toast({
        title: "Успешно",
        description: "Вы подписаны на уведомления о новостях",
      });
    } catch (error) {
      console.error('Subscription failed:', error);
      toast({
        title: "Ошибка",
        description: "Не удалось подписаться на уведомления",
        variant: "destructive",
      });
    }
  };

  const unsubscribeUser = async () => {
    if (!registration) return;

    try {
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await fetch('/api/push/unsubscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });

        await subscription.unsubscribe();
        setIsSubscribed(false);
        toast({
          title: "Отписка выполнена",
          description: "Вы отписались от уведомлений",
        });
      }
    } catch (error) {
      console.error('Unsubscribe failed:', error);
      toast({
        title: "Ошибка",
        description: "Не удалось отписаться от уведомлений",
        variant: "destructive",
      });
    }
  };

  if (!isSupported) {
    return null;
  }

  return (
    <div className="flex items-center gap-2">
      {isSubscribed ? (
        <Button
          variant="ghost"
          size="icon"
          onClick={unsubscribeUser}
          data-testid="button-unsubscribe-notifications"
          title="Отключить уведомления"
        >
          <Bell className="h-5 w-5" />
        </Button>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          onClick={subscribeUser}
          className="animate-pulse-green"
          data-testid="button-subscribe-notifications"
          title="Включить уведомления о новостях"
        >
          <BellOff className="h-5 w-5" />
        </Button>
      )}
    </div>
  );
}
