import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface MapControlsProps {
  navigationMode: boolean;
  heading: number | null;
  onToggleNavigation: () => void;
  onCenterOnUser: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

// Compass badge (when GPS heading is active) and floating map controls on the right edge.
export function MapControls({
  navigationMode,
  heading,
  onToggleNavigation,
  onCenterOnUser,
  onZoomIn,
  onZoomOut,
}: MapControlsProps) {
  const { colors } = useTheme();
  return (
    <>
      {navigationMode && heading !== null && (
        <View
          style={[styles.compass, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}
        >
          <Text style={styles.icon}>🧭</Text>
          <Text style={[styles.compassText, { color: colors.ink }]}>{Math.round(heading)}°</Text>
        </View>
      )}
      <View style={styles.fabColumn}>
        <Pressable
          accessibilityRole="button"
          onPress={onToggleNavigation}
          style={[
            styles.fab,
            {
              backgroundColor: navigationMode ? colors.postal : colors.paperLight,
              borderColor: colors.ink,
            },
          ]}
        >
          <Text style={styles.icon}>{navigationMode ? '📡' : '📍'}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onCenterOnUser}
          style={[styles.fab, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}
        >
          <Text style={styles.icon}>🎯</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onZoomIn}
          style={[styles.fab, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}
        >
          <Text style={[styles.fabText, { color: colors.ink }]}>+</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onZoomOut}
          style={[styles.fab, { backgroundColor: colors.paperLight, borderColor: colors.ink }]}
        >
          <Text style={[styles.fabText, { color: colors.ink }]}>−</Text>
        </Pressable>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  compass: {
    position: 'absolute',
    top: spacing.lg,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.md,
    borderWidth: 1.5,
  },
  compassText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
  },
  fabColumn: {
    position: 'absolute',
    right: spacing.md,
    top: '30%',
    gap: spacing.md,
  },
  fab: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  icon: { fontSize: 20 },
  fabText: {
    fontSize: 24,
    fontFamily: fonts.bodyBold,
  },
});
