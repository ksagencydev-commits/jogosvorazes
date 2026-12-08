import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { useColorScheme } from 'react-native';
import { type PreferencesRepository, type ThemePreference } from '../repositories/local';
import { dark, light } from './tokens';

type Appearance = { colors: typeof light; isDark: boolean; preference: ThemePreference; setTheme: (value: ThemePreference) => Promise<void> };
const Context = createContext<Appearance | null>(null);

export function AppearanceProvider({ children, repository, themeItem }: PropsWithChildren<{ repository: PreferencesRepository; themeItem?: string }>) {
  const system = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');
  useEffect(() => {
    let mounted = true;
    repository.getTheme().then((value) => {
      if (mounted) setPreference(value);
    }).catch(() => {
      // System appearance stays available if reading the saved preference fails.
    });
    return () => { mounted = false; };
  }, [repository]);

  const isDark = (preference === 'system' ? system : preference) === 'dark';
  const base=isDark ? dark : light;
  const colors=themeItem==='berry-theme' ? {...base,accent:isDark?'#F9ABE1':'#8D3069',lavender:isDark?'#4D2947':'#F8DDF0'} : base;
  return <Context.Provider value={{
    colors, isDark, preference,
    async setTheme(value) {
      await repository.setTheme(value);
      setPreference(value);
    },
  }}>{children}</Context.Provider>;
}

export function useAppearance() {
  const appearance = useContext(Context);
  if (!appearance) throw new Error('AppearanceProvider ausente.');
  return appearance;
}
