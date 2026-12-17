import { useSQLiteContext } from 'expo-sqlite';
import { useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { clearAutoStopNotice, resumeTrip } from '@/db/trips';
import type { TripSummary } from '@/features/trips/trips';
import { t } from '@/lib/i18n/t';
import { fonts, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { Sheet } from './Sheet';
import { tripFigures } from './TripStopSheet';

interface TripAutoStopSheetProps {
  summary: TripSummary | null;
  onChanged: () => void;
}

// Shown once at the next opening after a trip stopped on its own (spec voyage 3.6): its figures, or resume it.
export function TripAutoStopSheet({ summary, onChanged }: TripAutoStopSheetProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const db = useSQLiteContext();
  const [busy, setBusy] = useState(false);
  if (!summary) return null;
  const { trip } = summary;

  async function act(task: () => Promise<unknown>) {
    if (busy) return;
    setBusy(true);
    try {
      await task();
      await clearAutoStopNotice(db, trip.id);
    } catch (error) {
      console.warn('Trip notice not handled', error);
    } finally {
      setBusy(false);
      onChanged();
    }
  }

  const close = () => act(async () => undefined);
  return (
    <Sheet visible title={t('trips.autoStopTitle', { name: trip.name })} onClose={close}>
      <Text style={styles.body}>{t('trips.autoStopBody')}</Text>
      <Text style={styles.body}>{tripFigures(summary)}</Text>
      {summary.holes && <Text style={styles.hint}>{t('trips.holes')}</Text>}
      <Button label={t('trips.close')} onPress={close} />
      <Button
        label={t('trips.stillTravelling')}
        onPress={() => act(() => resumeTrip(db, trip.id))}
        variant="secondary"
      />
    </Sheet>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    body: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
  });
