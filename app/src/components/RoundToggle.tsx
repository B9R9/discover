import { Pressable, StyleSheet, Text } from 'react-native';

import { useTheme } from '@/theme/useTheme';

interface RoundToggleProps {
  icon: string;
  label?: string;
  active: boolean;
  onPress: () => void;
}

// Shows or hides one kind of marker on the map.
export function RoundToggle({ icon, label, active, onPress }: RoundToggleProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[
        styles.toggle,
        {
          backgroundColor: active ? colors.stamp : colors.paperLight,
          borderColor: colors.ink,
          opacity: active ? 1 : 0.5,
        },
      ]}
    >
      <Text style={{ fontSize: 20 }}>{icon}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
});
