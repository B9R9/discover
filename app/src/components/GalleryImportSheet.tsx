import { useMemo } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { IMPORT_RANGES } from '@/features/galleryImport/importRanges';
import { MAX_PHOTOS } from '@/features/galleryImport/readGallery';
import type { GalleryImport, ImportStep } from '@/features/galleryImport/useGalleryImport';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

import { Button } from './Button';
import { ImportReview } from './ImportReview';
import { Sheet } from './Sheet';

function titleOf(step: ImportStep): string {
  switch (step.kind) {
    case 'intro':
      return t('galleryImport.introTitle');
    case 'range':
      return t('galleryImport.rangeTitle');
    case 'reading':
      return t('galleryImport.readingTitle');
    case 'review':
      return t('galleryImport.reviewTitle');
    default:
      return t('galleryImport.open');
  }
}

// Import from the gallery: ask for access, choose a period, read, then tick the places really visited.
export function GalleryImportSheet({ flow }: { flow: GalleryImport }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { step } = flow;

  return (
    <Sheet visible={step.kind !== 'closed'} title={titleOf(step)} onClose={flow.close}>
      {step.kind === 'intro' && step.access !== 'blocked' && (
        <View style={styles.body}>
          <Text style={styles.text}>{t('galleryImport.introRead')}</Text>
          <Text style={styles.text}>{t('galleryImport.introKept')}</Text>
          <Text style={styles.text}>{t('galleryImport.introOffline')}</Text>
          <Button label={t('galleryImport.allow')} onPress={flow.allow} />
          <Button label={t('galleryImport.notNow')} onPress={flow.close} variant="secondary" />
        </View>
      )}
      {step.kind === 'intro' && step.access === 'blocked' && (
        <View style={styles.body}>
          <Text style={styles.text}>{t('galleryImport.blocked')}</Text>
          <Button
            label={t('galleryImport.openSettings')}
            onPress={() => void Linking.openSettings()}
          />
          <Button label={t('galleryImport.notNow')} onPress={flow.close} variant="secondary" />
        </View>
      )}
      {step.kind === 'range' && (
        <View style={styles.body}>
          {IMPORT_RANGES.map((range) => (
            <Button
              key={range}
              label={t(`galleryImport.range.${range}`)}
              onPress={() => flow.start(range)}
              variant="secondary"
            />
          ))}
          <Text style={styles.hint}>{t('galleryImport.rangeHint', { max: MAX_PHOTOS })}</Text>
        </View>
      )}
      {step.kind === 'reading' && (
        <View style={styles.body} accessibilityLiveRegion="polite">
          <Text style={styles.text}>{t('galleryImport.reading', { count: step.read })}</Text>
          <Button label={t('galleryImport.stop')} onPress={flow.stop} variant="secondary" />
        </View>
      )}
      {step.kind === 'review' && (
        <ImportReview
          result={step.result}
          checked={step.checked}
          onToggle={flow.toggle}
          onCheckAll={flow.checkAll}
          onValidate={flow.validate}
          onLater={flow.close}
        />
      )}
      {(step.kind === 'done' || step.kind === 'failed') && (
        <View style={styles.body}>
          <Text style={styles.text}>
            {step.kind === 'failed'
              ? t('galleryImport.failed')
              : step.count === 1
                ? t('galleryImport.doneOne')
                : t('galleryImport.done', { count: step.count })}
          </Text>
          <Button label={t('galleryImport.close')} onPress={flow.close} />
        </View>
      )}
    </Sheet>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    body: { gap: spacing.md },
    text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: c.ink },
    hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: c.muted },
  });
