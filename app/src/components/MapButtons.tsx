import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface MapButtonsProps {
  navigating: boolean;
  onNavigate: () => void;
  onCenter: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

// The round buttons on the right of the map: GPS, recentre, zoom.
export function MapButtons({
  navigating,
  onNavigate,
  onCenter,
  onZoomIn,
  onZoomOut,
}: MapButtonsProps) {
  const { colors } = useTheme();
  const look = [styles.fab, { backgroundColor: colors.paperLight, borderColor: colors.ink }];
  return (
    <View style={styles.fabColumn}>
      <Pressable onPress={onNavigate} style={[look, navigating && { backgroundColor: '#1E88E5' }]}>
        <Text style={{ fontSize: 20 }}>{navigating ? '📡' : '📍'}</Text>
      </Pressable>
      <Pressable onPress={onCenter} style={look}>
        <Text style={{ fontSize: 20 }}>🎯</Text>
      </Pressable>
      <Pressable onPress={onZoomIn} style={look}>
        <Text style={[styles.fabText, { color: colors.ink }]}>+</Text>
      </Pressable>
      <Pressable onPress={onZoomOut} style={look}>
        <Text style={[styles.fabText, { color: colors.ink }]}>−</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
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
  fabText: {
    fontSize: 24,
    fontFamily: fonts.bodyBold,
  },
});
