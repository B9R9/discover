import '@/features/location/backgroundTask';

import { Tabs } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';

import { DATABASE_NAME } from '@/db/database';
import { migrate } from '@/db/migrations';
import { getSetting } from '@/db/settings';
import { setCurrentCity } from '@/features/city/useCity';
import { setLanguage } from '@/lib/i18n/language';
import { FEATURES, hiddenTabs } from '@/features/flags/features';
import { StoreProvider } from '@/features/purchases/StoreProvider';
import { t } from '@/lib/i18n/t';
import { CityChangeOverlay } from '@/components/CityChangeOverlay';
import { LaunchOverlay } from '@/components/LaunchOverlay';
import { TabBar } from '@/components/TabBar';
import { AppearanceProvider } from '@/theme/AppearanceProvider';
import { OnboardingScreen } from '@/screens/OnboardingScreen';
import { useAppFonts } from '@/theme/useAppFonts';

// Keep the native splash up until the fonts and the database are ready. LaunchOverlay hides it.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  const { ready } = useAppFonts();
  if (!ready) return null;
  return (
    <SQLiteProvider databaseName={DATABASE_NAME} onInit={migrate}>
      <AppearanceProvider>
        <StoreProvider>
          <App />
          <CityChangeOverlay />
          <LaunchOverlay />
        </StoreProvider>
      </AppearanceProvider>
    </SQLiteProvider>
  );
}

function App() {
  const db = useSQLiteContext();
  const [onboardingDone, setOnboardingDone] = useState<boolean | null>(null);

  useEffect(() => {
    getSetting(db, 'onboardingDone').then(setOnboardingDone);
    getSetting(db, 'city').then(setCurrentCity).catch(console.warn);
    // Charge la langue choisie dans les réglages (sinon suit la locale du téléphone).
    getSetting(db, 'language').then((saved) => {
      if (saved) setLanguage(saved);
    });
  }, [db]);

  if (onboardingDone === null) return null;
  if (!onboardingDone) return <OnboardingScreen onDone={() => setOnboardingDone(true)} />;
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} hidden={hiddenTabs()} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: t('tabs.map') }} />
      <Tabs.Screen
        name="outings"
        options={{ title: t(FEATURES.outings ? 'tabs.outings' : 'tabs.walks') }}
      />
      <Tabs.Screen name="photo" options={{ title: t('tabs.photo') }} />
      <Tabs.Screen name="circle" options={{ title: t('tabs.circle') }} />
      {/* A route left out of this list still gets a tab, added last: declare it to choose its place. */}
      <Tabs.Screen name="explore" options={{ title: t('tabs.explore') }} />
      <Tabs.Screen name="profile" options={{ title: t('tabs.profile') }} />
    </Tabs>
  );
}
