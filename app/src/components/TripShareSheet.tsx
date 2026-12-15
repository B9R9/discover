import { useSQLiteContext } from 'expo-sqlite';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { Trip } from '@/db/trips';
import { useSession } from '@/features/account/useSession';
import { useLastKnownPosition } from '@/features/location/useLastKnownPosition';
import { useTripShare } from '@/features/tripShare/useTripShare';
import { formatDistance } from '@/lib/format';
import { t } from '@/lib/i18n/t';
import { fonts, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { CheckRow } from './CheckRow';
import { PrivacyZonesBlock } from './PrivacyZonesBlock';
import { Sheet } from './Sheet';

// Share an ended trip with friends, as a walk: the boxes say exactly what leaves the phone.
export function TripShareSheet({ trip, onClose }: { trip: Trip; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const db = useSQLiteContext();
  const signedIn = Boolean(useSession());
  const here = useLastKnownPosition();
  const flow = useTripShare(db, trip);
  const { share } = flow;
  const route = flow.withRoute
    ? share.pieces.length > 0
      ? t('tripShare.routeHint', { distance: formatDistance(share.meters) })
      : t('tripShare.routeEmpty')
    : undefined;

  if (flow.done) {
    return (
      <Sheet visible title={t('tripShare.title', { name: trip.name })} onClose={onClose}>
        <Text style={styles.text}>{t('tripShare.done')}</Text>
        <Button label={t('tripShare.close')} onPress={onClose} />
      </Sheet>
    );
  }

  return (
    <Sheet visible title={t('tripShare.title', { name: trip.name })} onClose={onClose}>
      <Text style={styles.hint}>{t('tripShare.intro')}</Text>
      <CheckRow
        label={t('tripShare.route')}
        hint={route}
        checked={flow.withRoute}
        onPress={() => flow.setWithRoute(!flow.withRoute)}
      />
      <Text style={styles.heading}>{t('tripShare.places')}</Text>
      {flow.places.map((place) =>
        place.private ? (
          <View key={place.id} style={styles.disabled}>
            <Text style={styles.muted}>{place.name}</Text>
            <Text style={styles.hint}>{t('tripShare.private')}</Text>
          </View>
        ) : (
          <CheckRow
            key={place.id}
            label={place.name}
            checked={flow.chosen.has(place.id)}
            onPress={() => flow.toggle(place.id)}
          />
        ),
      )}
      {flow.withRoute && (
        <PrivacyZonesBlock
          zones={flow.zones}
          here={here}
          nothingToHide={flow.nothingToHide}
          onHideHere={flow.hideHere}
          onRemove={flow.removeZone}
          onNothingToHide={flow.setNothingToHide}
        />
      )}
      <Text style={styles.summary}>
        {t('tripShare.summary', {
          places: share.stops.length,
          route:
            route && share.pieces.length > 0
              ? formatDistance(share.meters)
              : t('tripShare.summaryNoRoute'),
        })}
      </Text>
      {flow.error && <Text style={styles.error}>{t(flow.error)}</Text>}
      {!signedIn ? (
        <Text style={styles.hint}>{t('tripShare.signIn')}</Text>
      ) : flow.blocker ? (
        <Text style={styles.hint}>{t(flow.blocker)}</Text>
      ) : (
        <Button label={t('tripShare.publish')} onPress={flow.publish} />
      )}
      <Button label={t('tripShare.close')} onPress={onClose} variant="secondary" />
    </Sheet>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: c.ink },
    heading: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 22, color: c.ink },
    summary: { fontFamily: fonts.stamp, fontSize: 14, lineHeight: 22, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
    muted: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: c.muted },
    disabled: { minHeight: 48, justifyContent: 'center' },
    error: { fontFamily: fonts.bodyBold, fontSize: 14, lineHeight: 20, color: c.stamp },
  });
