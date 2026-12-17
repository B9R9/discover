import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { deleteTrip, renameTrip, type Trip } from '@/db/trips';
import { cleanTripName, MAX_TRIP_NAME } from '@/features/trips/tripName';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { FEATURES } from '@/features/flags/features';

import { Button } from './Button';
import { Sheet } from './Sheet';
import { TripShareSheet } from './TripShareSheet';

interface TripEditSheetProps {
  trip: Trip;
  onClose: () => void;
  onChanged: () => void;
}

// Rename, or delete: places and fog stay; the walked path of the period goes only if the box is ticked.
export function TripEditSheet({ trip, onClose, onChanged }: TripEditSheetProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const db = useSQLiteContext();
  const [name, setName] = useState(trip.name);
  const [deleting, setDeleting] = useState(false);
  const [erasePath, setErasePath] = useState(false);
  const [sharing, setSharing] = useState(false);

  async function run(task: () => Promise<void>) {
    try {
      await task();
      onChanged();
      onClose();
    } catch (error) {
      console.warn('Trip not changed', error);
    }
  }

  if (sharing) return <TripShareSheet trip={trip} onClose={onClose} />;

  if (deleting) {
    return (
      <Sheet visible title={t('trips.deleteTitle', { name: trip.name })} onClose={onClose}>
        <Text style={styles.body}>{t('trips.deleteBody')}</Text>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: erasePath }}
          onPress={() => setErasePath((value) => !value)}
          style={styles.check}
        >
          <View style={[styles.box, erasePath && styles.boxChecked]}>
            {erasePath && <Text style={styles.tick}>✓</Text>}
          </View>
          <Text style={styles.body}>{t('trips.erasePath')}</Text>
        </Pressable>
        <Button
          label={t('trips.delete')}
          variant="danger"
          onPress={() => run(() => deleteTrip(db, trip, erasePath, Date.now()))}
        />
        <Button label={t('trips.cancel')} onPress={onClose} variant="secondary" />
      </Sheet>
    );
  }

  return (
    <Sheet visible title={trip.name} onClose={onClose}>
      <Text style={styles.label}>{t('trips.nameLabel')}</Text>
      <TextInput
        style={styles.input}
        value={name}
        onChangeText={setName}
        accessibilityLabel={t('trips.nameLabel')}
        maxLength={MAX_TRIP_NAME * 2}
      />
      <Button
        label={t('trips.rename')}
        onPress={() => {
          const clean = cleanTripName(name);
          if (clean) run(() => renameTrip(db, trip.id, clean));
        }}
      />
      {FEATURES.tripShare && (
        <Button label={t('tripShare.open')} onPress={() => setSharing(true)} variant="secondary" />
      )}
      <Button label={t('trips.delete')} onPress={() => setDeleting(true)} variant="danger" />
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
    body: { flex: 1, fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: c.ink },
    check: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 44 },
    box: {
      width: 24,
      height: 24,
      borderWidth: 2,
      borderColor: c.ink,
      borderRadius: radius.sm,
      alignItems: 'center',
      justifyContent: 'center',
    },
    boxChecked: { backgroundColor: c.stamp, borderColor: c.stamp },
    tick: { fontFamily: fonts.bodyBold, fontSize: 14, color: c.onStamp },
  });
