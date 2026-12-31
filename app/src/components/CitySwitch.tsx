import { useSQLiteContext } from 'expo-sqlite';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { setSetting } from '@/db/settings';
import { CITIES, CITY_IDS, type CityId } from '@/features/city/cities';
import { startCityChange } from '@/features/city/cityChange';
import { useCity } from '@/features/city/useCity';
import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

// Which city the map and the walks show. Filled background: it also sits on top of the map.
export function CitySwitch() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const city = useCity();

  function choose(id: CityId) {
    if (!startCityChange(id)) return;
    setSetting(db, 'city', id).catch(console.warn);
  }

  return (
    <View style={styles.row} accessibilityRole="tablist">
      {CITY_IDS.map((id) => {
        const selected = id === city.id;
        return (
          <Pressable
            key={id}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => choose(id)}
            style={[
              styles.option,
              { borderColor: colors.ink, backgroundColor: selected ? colors.ink : colors.paper },
            ]}
          >
            <Text style={[styles.label, { color: selected ? colors.paper : colors.ink }]}>
              {CITIES[id].name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.sm },
  option: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderWidth: 2,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.bodyBold, fontSize: 14 },
});
