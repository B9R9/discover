import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import { DevSettings, Pressable, StyleSheet, Text, View } from 'react-native';

import { getSetting, setSetting } from '@/db/settings';
import { setBackgroundTracking } from '@/features/location/backgroundSetting';
import { appVersionLabel } from '@/lib/appVersion';
import { currentLanguage, setLanguage, type Language } from '@/lib/i18n/language';
import { t } from '@/lib/i18n/t';
import { fonts, spacing, type ThemeColors } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { FEATURES } from '@/features/flags/features';

import { AccountSection } from './AccountSection';
import { CitySwitch } from './CitySwitch';
import { LanternRangeSection } from './LanternRangeSection';
import { MapStyleSection } from './MapStyleSection';
import { OfflineStorageSection } from './OfflineStorageSection';
import { SectionLabel, SwitchRow, ValueRow } from './SettingsRows';
import { SubpageModal } from './SubpageModal';
import { VoiceTrialSection } from './VoiceTrialSection';

const LANGUAGES: { code: Language; label: string; flag: string }[] = [
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'fi', label: 'Suomi', flag: '🇫🇮' },
  { code: 'sv', label: 'Svenska', flag: '🇸🇪' },
];

// Settings page of the profile. Rows without a feature behind them are greyed out ("bientôt").
export function SettingsModal({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors, nordic, changeAppearance, saveError } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const db = useSQLiteContext();
  const [background, setBackground] = useState(false);
  const [language, setLanguageState] = useState<Language>(currentLanguage());

  useEffect(() => {
    getSetting(db, 'backgroundTracking').then(setBackground);
    getSetting(db, 'language').then((saved) => {
      if (saved) {
        setLanguage(saved);
        setLanguageState(saved);
      }
    });
  }, [db]);

  async function toggle(enabled: boolean) {
    setBackground(enabled);
    setBackground(await setBackgroundTracking(db, enabled));
  }

  async function chooseLanguage(lang: Language) {
    setLanguage(lang);
    setLanguageState(lang);
    await setSetting(db, 'language', lang);
    // Recharge le JS bundle pour appliquer la nouvelle langue partout.
    DevSettings.reload();
  }

  return (
    <SubpageModal
      visible={visible}
      kicker={t('settings.title')}
      title={t('settings.title')}
      onClose={onClose}
    >
      {FEATURES.circle && (
        <>
          <SectionLabel>{t('settings.account')}</SectionLabel>
          <AccountSection />
        </>
      )}
      <SectionLabel>{t('settings.appearance')}</SectionLabel>
      <SwitchRow
        label={t('settings.nordic')}
        hint={t(nordic ? 'settings.nordicOn' : 'settings.nordicOff')}
        value={nordic}
        onChange={changeAppearance}
      />
      {saveError && <Text style={styles.subtitle}>{t('settings.appearanceError')}</Text>}
      <SectionLabel>{t('settings.app')}</SectionLabel>
      <SwitchRow
        label={t('profile.backgroundTracking')}
        hint={t('profile.backgroundTrackingHint')}
        value={background}
        onChange={toggle}
      />
      <Text style={styles.subtitle}>{t('settings.language')}</Text>
      <View style={styles.languageRow}>
        {LANGUAGES.map((lang) => {
          const active = language === lang.code;
          return (
            <Pressable
              key={lang.code}
              onPress={() => chooseLanguage(lang.code)}
              style={[
                styles.languageButton,
                {
                  backgroundColor: active ? colors.stamp : colors.paperLight,
                  borderColor: colors.ink,
                },
              ]}
            >
              <Text style={{ fontSize: 20 }}>{lang.flag}</Text>
              <Text
                style={[styles.languageLabel, { color: active ? colors.paperLight : colors.ink }]}
              >
                {lang.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <ValueRow soon label={t('settings.distances')} value={t('settings.kilometers')} />
      <Text style={styles.subtitle}>{t('profile.mapStyle')}</Text>
      <MapStyleSection />
      <LanternRangeSection />
      <VoiceTrialSection />
      <SectionLabel>{t('destinations.title')}</SectionLabel>
      <CitySwitch />
      <SectionLabel>{t('offline.title')}</SectionLabel>
      <OfflineStorageSection />
      <SectionLabel>{t('settings.notifications')}</SectionLabel>
      <SwitchRow soon label={t('settings.notifyOutings')} />
      <SwitchRow soon label={t('settings.notifyNotes')} />
      <SectionLabel>{t('settings.help')}</SectionLabel>
      <ValueRow soon label={t('settings.helpContact')} />
      <ValueRow label={t('settings.version')} value={appVersionLabel()} />
      <Text style={styles.footer}>{t('settings.footer')}</Text>
    </SubpageModal>
  );
}

const createStyles = (c: ThemeColors) =>
  StyleSheet.create({
    subtitle: { fontFamily: fonts.stamp, fontSize: 15, color: c.ink, marginTop: spacing.md },
    languageRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      marginTop: spacing.sm,
    },
    languageButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      borderRadius: 20,
      borderWidth: 1.5,
    },
    languageLabel: {
      fontFamily: fonts.bodyBold,
      fontSize: 14,
    },
    footer: {
      fontFamily: fonts.hand,
      fontSize: 24,
      lineHeight: 30,
      color: c.ink,
      textAlign: 'center',
      marginVertical: spacing.xl,
      transform: [{ rotate: '-1.5deg' }],
    },
  });
