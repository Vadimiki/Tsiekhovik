import webpush from 'web-push';
import { storage } from './storage';

// VAPID keys from environment variables
const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY;
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:support@tsekhovik.ru';

let isVapidConfigured = false;

if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
  console.error('VAPID keys are not configured. Push notifications will not work.');
  console.error('Please set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY environment variables.');
} else {
  try {
    // Configure web-push with VAPID details
    webpush.setVapidDetails(
      VAPID_SUBJECT,
      VAPID_PUBLIC_KEY,
      VAPID_PRIVATE_KEY
    );
    isVapidConfigured = true;
    console.log('VAPID configuration successful. Push notifications enabled.');
  } catch (error) {
    console.error('Failed to configure VAPID:', error);
  }
}

export const getPublicVapidKey = (): string => {
  if (!isVapidConfigured || !VAPID_PUBLIC_KEY) {
    throw new Error('VAPID keys are not configured');
  }
  return VAPID_PUBLIC_KEY;
};

export interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  url?: string;
}

export async function sendPushNotification(
  subscription: {
    endpoint: string;
    keys: {
      p256dh: string;
      auth: string;
    };
  },
  payload: PushNotificationPayload
): Promise<boolean> {
  if (!isVapidConfigured) {
    console.warn('Cannot send push notification: VAPID not configured');
    return false;
  }

  try {
    const pushSubscription = {
      endpoint: subscription.endpoint,
      keys: subscription.keys,
    };

    const payloadString = JSON.stringify({
      title: payload.title,
      body: payload.body,
      icon: payload.icon || '/icon-192.png',
      badge: payload.badge || '/badge-72.png',
      data: {
        url: payload.url || '/',
      },
    });

    await webpush.sendNotification(pushSubscription, payloadString);
    console.log('Push notification sent successfully');
    return true;
  } catch (error: any) {
    console.error('Error sending push notification:', error);

    // Handle expired subscriptions (410/404 status)
    if (error.statusCode === 410 || error.statusCode === 404) {
      console.log('Subscription expired, removing from database...');
      await storage.deletePushSubscription(subscription.endpoint);
    }

    return false;
  }
}

export async function sendPushToAllSubscribers(payload: PushNotificationPayload): Promise<void> {
  if (!isVapidConfigured) {
    console.warn('Cannot send push notifications: VAPID not configured');
    return;
  }

  try {
    const subscriptions = await storage.getAllPushSubscriptions();
    console.log(`Sending push notifications to ${subscriptions.length} subscribers`);

    const promises = subscriptions.map((sub) =>
      sendPushNotification(
        {
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        },
        payload
      )
    );

    const results = await Promise.allSettled(promises);
    const successCount = results.filter((r) => r.status === 'fulfilled' && r.value).length;
    console.log(`Push notifications sent: ${successCount}/${subscriptions.length}`);
  } catch (error) {
    console.error('Error sending push notifications to all subscribers:', error);
  }
}
