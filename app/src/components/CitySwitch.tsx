import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { setSetting } from '@/db/settings';
import { type CityId } from '@/features/city/cities';
import { startCityChange } from '@/features/city/cityChange';
import { COUNTRIES, findDestination } from '@/features/city/destinations';
import { useCity } from '@/features/city/useCity';
import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { DestinationPickerSheet } from './DestinationPickerSheet';

// Compact destination pill opening the hierarchical Country -> Cities / Art Villages picker.
export function CitySwitch() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const city = useCity();
  const [open, setOpen] = useState(false);

  const dest = findDestination(city.id);
  const flag = COUNTRIES.find((c) => c.id === dest?.countryId)?.flag ?? '🌍';

  function choose(id: CityId) {
    if (!startCityChange(id)) return;
    setSetting(db, 'city', id).catch(console.warn);
  }

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${city.name}`}
        onPress={() => setOpen(true)}
        style={[styles.pill, { borderColor: colors.ink, backgroundColor: colors.paper }]}
      >
        <Text style={[styles.label, { color: colors.ink }]}>{`${flag}  ${city.name}  ▾`}</Text>
      </Pressable>
      <DestinationPickerSheet
        visible={open}
        selectedId={city.id}
        onSelect={choose}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  pill: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderWidth: 2,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.bodyBold, fontSize: 14 },
});
