import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, TextInput } from 'react-native';

import { defaultTripName, MAX_TRIP_NAME } from '@/features/trips/tripName';
import { askReminderPermission } from '@/features/trips/tripReminders';
import { startTrip } from '@/features/trips/trips';
import { dateLocale } from '@/lib/i18n/language';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { FEATURES } from '@/features/flags/features';

import { Button } from './Button';
import { Sheet } from './Sheet';

interface TripStartSheetProps {
  // When the sheet was opened (its date is shown as the start); null when closed.
  openedAt: number | null;
  onClose: () => void;
  onStarted: () => void;
}

// No account, no network: the trip is written on the phone before the sheet closes (spec voyage 3.2).
export function TripStartSheet({ openedAt, onClose, onStarted }: TripStartSheetProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const db = useSQLiteContext();
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const now = openedAt ?? 0;
  const startsAt = new Date(now).toLocaleString(dateLocale(), {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  async function start() {
    if (busy) return;
    setBusy(true);
    setFailed(false);
    try {
      const trip = await startTrip(db, name, Date.now());
      if (FEATURES.tripReminders) await askReminderPermission().catch(console.warn);
      AccessibilityInfo.announceForAccessibility(t('trips.started', { name: trip.name }));
      setName('');
      onStarted();
    } catch (error) {
      console.warn('Trip not started', error);
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet visible={openedAt !== null} title={t('trips.newTitle')} onClose={onClose}>
      <Text style={styles.label}>{t('trips.nameLabel')}</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        placeholder={defaultTripName(now, Intl.DateTimeFormat().resolvedOptions().timeZone)}
        placeholderTextColor={colors.muted}
        accessibilityLabel={t('trips.nameLabel')}
        maxLength={MAX_TRIP_NAME * 2}
        returnKeyType="done"
        onSubmitEditing={start}
      />
      <Text style={styles.hint}>{t('trips.nameHint')}</Text>
      <Text style={styles.body}>{t('trips.startsNow', { when: startsAt })}</Text>
      <Text style={styles.hint}>{t('trips.notifyWhy')}</Text>
      {failed && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {t('trips.startFailed')}
        </Text>
      )}
      <Button label={t('trips.start')} onPress={start} />
      <Button label={t('trips.cancel')} onPress={onClose} variant="secondary" />
    </Sheet>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    label: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20, color: c.ink },
    input: {
      fontFamily: fonts.body,
      borderWidth: 1,
      borderColor: c.ink,
      borderRadius: radius.sm,
      paddingHorizontal: spacing.md,
      minHeight: 44,
      fontSize: 16,
      color: c.ink,
      backgroundColor: c.paperWhite,
    },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
    body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: c.ink },
    error: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.stamp },
  });
