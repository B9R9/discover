import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

import { colors, colorsDark, nordicDark, nordicLight, type ThemeColors } from './tokens';

type Appearance = {
  nordic: boolean;
  changeAppearance: (value: boolean) => void;
  saveError: boolean;
};

export const AppearanceContext = createContext<Appearance>({
  nordic: false,
  changeAppearance: () => undefined,
  saveError: false,
});

export type Theme = Appearance & { scheme: 'light' | 'dark'; colors: ThemeColors };

export function useTheme(): Theme {
  const appearance = useContext(AppearanceContext);
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const light = appearance.nordic ? nordicLight : colors;
  const dark = appearance.nordic ? nordicDark : colorsDark;
  return { ...appearance, scheme, colors: scheme === 'dark' ? dark : light };
}
