import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { ImportResult } from '@/features/galleryImport/proposals';
import { t, type TranslationKey } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { ImportProposalRow } from './ImportProposalRow';

const SUMMARY: [keyof ImportResult, TranslationKey][] = [
  ['read', 'galleryImport.summary.read'],
  ['alreadyDiscovered', 'galleryImport.summary.alreadyDiscovered'],
  ['alreadyImported', 'galleryImport.summary.alreadyImported'],
  ['withoutPosition', 'galleryImport.summary.withoutPosition'],
  ['doubtful', 'galleryImport.summary.doubtful'],
  ['outside', 'galleryImport.summary.outside'],
  ['unknownPlace', 'galleryImport.summary.unknownPlace'],
];

interface ImportReviewProps {
  result: ImportResult;
  checked: ReadonlySet<string>;
  onToggle: (placeId: string) => void;
  onCheckAll: () => void;
  onValidate: () => void;
  onLater: () => void;
}

// Spec import-galerie E4 and E5 in one screen: what was read, then the places to tick. Nothing is ticked first.
export function ImportReview({
  result,
  checked,
  onToggle,
  onCheckAll,
  onValidate,
  onLater,
}: ImportReviewProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { proposals } = result;
  const count = checked.size;

  return (
    <View style={styles.body}>
      <View>
        {SUMMARY.map(([field, key]) => {
          const value = result[field];
          return typeof value === 'number' && value > 0 ? (
            <Text key={field} style={styles.summary}>
              {t(key, { count: value })}
            </Text>
          ) : null;
        })}
      </View>
      {proposals.length === 0 ? (
        <Text style={styles.text}>{t('galleryImport.none')}</Text>
      ) : (
        <>
          <Text style={styles.text}>{t('galleryImport.reviewHint')}</Text>
          <Button label={t('galleryImport.checkAll')} onPress={onCheckAll} variant="secondary" />
          {proposals.map((proposal) => (
            <ImportProposalRow
              key={proposal.place.id}
              proposal={proposal}
              checked={checked.has(proposal.place.id)}
              onPress={() => onToggle(proposal.place.id)}
            />
          ))}
          {count > 0 ? (
            <Button
              label={
                count === 1
                  ? t('galleryImport.validateOne')
                  : t('galleryImport.validate', { count })
              }
              onPress={onValidate}
            />
          ) : (
            <Text style={styles.hint}>{t('galleryImport.tickFirst')}</Text>
          )}
        </>
      )}
      <Button label={t('galleryImport.later')} onPress={onLater} variant="secondary" />
    </View>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    body: { gap: spacing.md },
    summary: { fontFamily: fonts.stamp, fontSize: 14, lineHeight: 22, color: c.ink },
    text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: c.ink },
    hint: {
      fontFamily: fonts.body,
      fontSize: 14,
      lineHeight: 20,
      color: c.muted,
      textAlign: 'center',
    },
  });
