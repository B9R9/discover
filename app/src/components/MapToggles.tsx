import { Pressable, StyleSheet, Text, View } from 'react-native';

import { GUIDE_CATEGORIES } from '@/features/places/useGuidePlaces';
import { t } from '@/lib/i18n/t';
import { spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface MapTogglesProps {
  activeCategories: readonly string[];
  onCategory: (key: string) => void;
  // Null while a walk is on: the map then only shows that one.
  showWalks: boolean | null;
  onWalks: () => void;
  // Null when no venue has anything on.
  showEvents: boolean | null;
  onEvents: () => void;
}

// The round switches on the left of the map: one per category, then walks and events.
export function MapToggles({
  activeCategories,
  onCategory,
  showWalks,
  onWalks,
  showEvents,
  onEvents,
}: MapTogglesProps) {
  return (
    <View style={styles.column}>
      {GUIDE_CATEGORIES.map((cat) => (
        <RoundToggle
          key={cat.key}
          icon={cat.icon}
          on={activeCategories.includes(cat.key)}
          onPress={() => onCategory(cat.key)}
        />
      ))}
      {showWalks !== null && <RoundToggle icon="🛤️" on={showWalks} onPress={onWalks} />}
      {showEvents !== null && (
        <RoundToggle icon="🎭" on={showEvents} onPress={onEvents} label={t('events.onMap')} />
      )}
    </View>
  );
}

function RoundToggle({
  icon,
  on,
  onPress,
  label,
}: {
  icon: string;
  on: boolean;
  onPress: () => void;
  label?: string;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[
        styles.toggle,
        {
          backgroundColor: on ? colors.stamp : colors.paperLight,
          borderColor: colors.ink,
          opacity: on ? 1 : 0.5,
        },
      ]}
    >
      <Text style={styles.icon}>{icon}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  column: {
    position: 'absolute',
    left: spacing.md,
    top: '20%',
    gap: spacing.sm,
  },
  toggle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  icon: { fontSize: 20 },
});
