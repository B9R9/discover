import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { deleteTrip } from '@/db/trips';
import { formatTripDistance, formatTripDuration } from '@/features/trips/tripStats';
import { stopChoice, stopTrip, summarizeTrip, type TripSummary } from '@/features/trips/trips';
import { t } from '@/lib/i18n/t';
import { fonts, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { Sheet } from './Sheet';
import { dateLocale } from '../lib/i18n/language';

interface TripStopSheetProps {
  summary: TripSummary | null;
  onClose: () => void;
  onChanged: () => void;
}

export function tripFigures(summary: TripSummary): string {
  const places =
    summary.places === 0
      ? t('trips.noPlace')
      : t(summary.places === 1 ? 'trips.onePlace' : 'trips.places', {
          count: String(summary.places),
        });
  const duration = formatTripDuration(summary.durationMs) ?? t('trips.unknownDuration');
  return `${places} · ${formatTripDistance(summary.meters)} · ${duration}`;
}

// Confirm, then a simple end screen (spec voyage 3.4, phase 1). A trip started by mistake can be erased.
export function TripStopSheet({ summary, onClose, onChanged }: TripStopSheetProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const db = useSQLiteContext();
  const [ended, setEnded] = useState<TripSummary | null>(null);
  const [busy, setBusy] = useState(false);
  if (!summary && !ended) return null;

  function close() {
    setEnded(null);
    onClose();
  }

  async function act(task: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    try {
      await task();
      onChanged();
    } catch (error) {
      console.warn('Trip not stopped', error);
    } finally {
      setBusy(false);
    }
  }

  const stop = (at: 'now' | 'lastPlace') =>
    act(async () => {
      const now = Date.now();
      const trip = await stopTrip(db, at, now);
      if (trip) setEnded(await summarizeTrip(db, trip, now));
    });

  if (ended) {
    return (
      <Sheet visible title={t('trips.endedTitle')} onClose={close}>
        <Text style={styles.name}>{ended.trip.name}</Text>
        <Text style={styles.body}>{tripFigures(ended)}</Text>
        {ended.holes && <Text style={styles.hint}>{t('trips.holes')}</Text>}
        <Button label={t('trips.close')} onPress={close} />
      </Sheet>
    );
  }
  if (!summary) return null;
  const choice = stopChoice(summary);
  if (choice.kind === 'mistake') {
    return (
      <Sheet visible title={t('trips.mistakeTitle')} onClose={close}>
        <Button
          label={t('trips.erase')}
          onPress={() =>
            act(async () => {
              await deleteTrip(db, summary.trip, false, Date.now());
              close();
            })
          }
        />
        <Button label={t('trips.keep')} onPress={() => stop('now')} variant="secondary" />
      </Sheet>
    );
  }
  return (
    <Sheet visible title={t('trips.stopTitle', { name: summary.trip.name })} onClose={close}>
      <Text style={styles.body}>{tripFigures(summary)}</Text>
      {choice.kind === 'nowOrLastPlace' ? (
        <>
          <Button label={t('trips.endsNow')} onPress={() => stop('now')} />
          <Button
            label={t('trips.endedAtLastPlace', {
              when: new Date(choice.lastPlaceAt).toLocaleString(dateLocale(), {
                weekday: 'short',
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
                timeZone: summary.trip.startedTz,
              }),
            })}
            onPress={() => stop('lastPlace')}
            variant="secondary"
          />
        </>
      ) : (
        <Button label={t('trips.stop')} onPress={() => stop('now')} />
      )}
      <Button label={t('trips.goOn')} onPress={close} variant="secondary" />
    </Sheet>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    name: { fontFamily: fonts.stamp, fontSize: 18, lineHeight: 24, color: c.ink },
    body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
  });
