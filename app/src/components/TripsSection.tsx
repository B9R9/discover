import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Trip } from '@/db/trips';
import { useGalleryImport } from '@/features/galleryImport/useGalleryImport';
import { useTripStop } from '@/features/trips/useTripStop';
import type { TripsState } from '@/features/trips/useTrips';
import { dateLocale } from '@/lib/i18n/language';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { FEATURES } from '@/features/flags/features';

import { Button } from './Button';
import { GalleryImportSheet } from './GalleryImportSheet';
import { TripEditSheet } from './TripEditSheet';
import { TripStartSheet } from './TripStartSheet';
import { TripStopSheet, tripFigures } from './TripStopSheet';

interface TripsSectionProps {
  trips: TripsState;
  onChanged: () => void;
}

function period(trip: Trip): string {
  const day = (at: number) =>
    new Date(at).toLocaleDateString(dateLocale(), {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: trip.startedTz,
    });
  const [from, to] = [day(trip.startedAt), day(trip.endedAt ?? trip.startedAt)];
  return from === to ? from : t('trips.period', { from, to });
}

// « Voyages » in Moi: start one, follow and stop the one running, rename or delete the past ones.
export function TripsSection({ trips, onChanged }: TripsSectionProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const db = useSQLiteContext();
  const [startingAt, setStartingAt] = useState<number | null>(null);
  const [stopping, openStop, closeStop] = useTripStop(db);
  const [editing, setEditing] = useState<Trip | null>(null);
  const galleryImport = useGalleryImport(db, onChanged);
  const { active, ended } = trips;

  return (
    <View style={styles.section}>
      {active ? (
        <View style={styles.card}>
          <Text style={styles.name}>{active.trip.name}</Text>
          <Text style={styles.hint}>{tripFigures(active)}</Text>
          <Button
            label={t('trips.stop')}
            onPress={() => openStop(active.trip)}
            variant="secondary"
          />
        </View>
      ) : (
        <Button
          label={t('trips.startOne')}
          onPress={() => setStartingAt(Date.now())}
          variant="secondary"
        />
      )}
      {FEATURES.galleryImport && (
        <Button label={t('galleryImport.open')} onPress={galleryImport.open} variant="secondary" />
      )}
      {ended.length === 0 && !active && <Text style={styles.hint}>{t('trips.empty')}</Text>}
      {ended.map((summary) => (
        <Pressable
          key={summary.trip.id}
          accessibilityRole="button"
          accessibilityHint={t('trips.editHint')}
          onPress={() => setEditing(summary.trip)}
          style={styles.row}
        >
          <Text style={styles.name} numberOfLines={1}>
            {summary.trip.name}
          </Text>
          <Text style={styles.hint}>{period(summary.trip)}</Text>
          <Text style={styles.hint}>{tripFigures(summary)}</Text>
        </Pressable>
      ))}
      <TripStartSheet
        openedAt={startingAt}
        onClose={() => setStartingAt(null)}
        onStarted={() => {
          setStartingAt(null);
          onChanged();
        }}
      />
      <GalleryImportSheet flow={galleryImport} />
      <TripStopSheet summary={stopping} onClose={closeStop} onChanged={onChanged} />
      {editing && (
        <TripEditSheet trip={editing} onClose={() => setEditing(null)} onChanged={onChanged} />
      )}
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    section: { gap: spacing.md },
    card: {
      gap: spacing.sm,
      padding: spacing.md,
      backgroundColor: c.paperWhite,
      borderLeftWidth: 4,
      borderLeftColor: c.stamp,
    },
    row: {
      minHeight: 56,
      paddingVertical: spacing.sm,
      borderBottomWidth: 1,
      borderBottomColor: c.muted,
    },
    name: { fontFamily: fonts.stamp, fontSize: 16, lineHeight: 22, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
  });
