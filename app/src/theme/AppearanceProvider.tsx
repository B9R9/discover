import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { getSetting, setSetting } from '@/db/settings';

import { AppearanceContext } from './useTheme';

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const db = useSQLiteContext();
  const [nordic, setNordic] = useState<boolean | null>(null);
  const [saveError, setSaveError] = useState(false);
  const queue = useRef(Promise.resolve());
  const version = useRef(0);

  useEffect(() => {
    let active = true;
    getSetting(db, 'nordic')
      .then((value) => {
        if (active) setNordic(value);
      })
      .catch(() => {
        if (active) setNordic(true);
      });
    return () => {
      active = false;
    };
  }, [db]);

  function changeAppearance(value: boolean) {
    const id = ++version.current;
    setNordic(value);
    setSaveError(false);
    queue.current = queue.current
      .then(() => setSetting(db, 'nordic', value))
      .catch(() => {
        if (version.current === id) setSaveError(true);
      });
  }

  if (nordic === null) return null;
  return (
    <AppearanceContext.Provider value={{ nordic, changeAppearance, saveError }}>
      {children}
    </AppearanceContext.Provider>
  );
}
