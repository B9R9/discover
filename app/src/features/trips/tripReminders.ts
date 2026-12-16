import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { t } from '@/lib/i18n/t';

import { reminderTimes } from './tripRules';
import type { TripSummary } from './trips';

const CHANNEL = 'trips';
const IDS = ['trip-reminder-1', 'trip-reminder-2'] as const;

async function granted(): Promise<boolean> {
  return (await Notifications.getPermissionsAsync()).granted;
}

// Asked once, when the first trip starts (spec voyage, permissions). A refusal is fine: the banner reminds instead.
export async function askReminderPermission(): Promise<void> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted || !current.canAskAgain) return;
  await Notifications.requestPermissionsAsync();
}

// Called each time the app reads its trips: the reminders always follow the last place found.
export async function syncTripReminders(active: TripSummary | null, now: number): Promise<void> {
  await Promise.all(IDS.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  if (!active || !(await granted())) return;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: t('trips.reminderChannel'),
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const times = reminderTimes(active);
  await Promise.all(
    IDS.map((identifier, index) => {
      const at = times[index];
      if (at === undefined || at <= now) return null;
      // No trip name: it can show on the lock screen and say where the person is.
      return Notifications.scheduleNotificationAsync({
        identifier,
        content: { title: t('trips.reminderTitle'), body: t('trips.reminderBody') },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: at,
          channelId: CHANNEL,
        },
      });
    }),
  );
}
