import { useMemo } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import type { ImportProposal } from '@/features/galleryImport/proposals';
import { t } from '@/lib/i18n/t';
import { fonts, radius, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { dateLocale } from '../lib/i18n/language';

function when(at: number): string {
  return new Date(at).toLocaleString(dateLocale(), {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
}

// One place to validate: the box, the photo that proves the visit, the place's name. Straight, never tilted:
// it is something to touch.
export function ImportProposalRow({
  proposal,
  checked,
  onPress,
}: {
  proposal: ImportProposal;
  checked: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const hint = t('galleryImport.proposalHint', {
    count: proposal.photos.length,
    when: when(proposal.cover.takenAt),
  });
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={`${proposal.place.name}, ${hint}`}
      onPress={onPress}
      style={styles.row}
    >
      <View style={[styles.box, checked && styles.checked]}>
        {checked && <Text style={styles.tick}>✓</Text>}
      </View>
      <Image
        source={{ uri: proposal.cover.uri }}
        style={styles.photo}
        accessibilityIgnoresInvertColors
      />
      <View style={styles.texts}>
        <Text style={styles.name} numberOfLines={1}>
          {proposal.place.name}
        </Text>
        <Text style={styles.hint}>{hint}</Text>
      </View>
    </Pressable>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: 64 },
    box: {
      width: 24,
      height: 24,
      borderWidth: 2,
      borderColor: c.ink,
      borderRadius: radius.card,
      alignItems: 'center',
      justifyContent: 'center',
    },
    checked: { backgroundColor: c.stamp, borderColor: c.stamp },
    tick: { fontFamily: fonts.bodyBold, fontSize: 14, color: c.onStamp },
    photo: { width: 56, height: 56, borderRadius: radius.card, backgroundColor: c.fog },
    texts: { flex: 1 },
    name: { fontFamily: fonts.bodyBold, fontSize: 16, lineHeight: 22, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18, color: c.muted },
  });
