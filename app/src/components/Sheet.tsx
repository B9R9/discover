import { useMemo, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

interface SheetProps {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}

// A card that rises from the bottom over a dimmed screen; touching the dim closes it.
export function Sheet({ visible, title, onClose, children }: SheetProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { top, bottom } = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* Android edge-to-edge does not shrink the screen for the keyboard. */}
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <Pressable
          // Kept at least this tall so a long sheet, or one pushed up by the keyboard, stays off the status bar.
          style={[styles.fill, styles.dim, { minHeight: top + spacing.xl }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={t('sheet.close')}
        />
        <ScrollView
          style={styles.card}
          contentContainerStyle={[styles.content, { paddingBottom: spacing.lg + bottom }]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.title} accessibilityRole="header">
            {title}
          </Text>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    fill: { flex: 1 },
    dim: { backgroundColor: c.ink, opacity: 0.35 },
    card: {
      flexGrow: 0,
      // Shrinks and scrolls rather than run off the bottom of the screen.
      flexShrink: 1,
      backgroundColor: c.paper,
      borderTopLeftRadius: radius.card,
      borderTopRightRadius: radius.card,
    },
    content: { padding: spacing.lg, gap: spacing.md },
    title: { fontFamily: fonts.title, fontSize: 24, lineHeight: 30, color: c.ink },
  });
