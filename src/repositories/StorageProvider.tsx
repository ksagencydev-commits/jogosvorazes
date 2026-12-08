import { SQLiteProvider, useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { randomUUID } from 'expo-crypto';
import { useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { Platform } from 'react-native';
import { migrate } from '../database/migrations';
import { ReadingProvider, useReading } from '../reading/context';
import { readingRepository } from '../reading/repository';
import { AppearanceProvider } from '../theme/provider';
import { localRepositories, type PreferencesRepository } from './local';

function Preferences({ children }: PropsWithChildren) {
  const db = useSQLiteContext();
  const repositories = useMemo(() => ({
    reading: readingRepository(db, randomUUID),
    appearance: localRepositories(db).preferences,
  }), [db]);
  return <ReadingProvider repository={repositories.reading}>
    <Skin repository={repositories.appearance}>{children}</Skin>
  </ReadingProvider>;
}

function Skin({children,repository}:PropsWithChildren<{repository:PreferencesRepository}>) {
  const {data}=useReading();
  const theme=data.game.equipped.find((x) => x.slot==='theme')?.item;
  return <AppearanceProvider repository={repository} themeItem={theme}>{children}</AppearanceProvider>;
}

async function initDatabase(db: SQLiteDatabase) {
  await migrate(db, Platform.OS !== 'web');
  if (Platform.OS === 'web') {
    const theme = localStorage.getItem('letrinho.preview.theme');
    if (theme === 'light' || theme === 'dark' || theme === 'system') {
      await localRepositories(db).preferences.setTheme(theme);
      localStorage.removeItem('letrinho.preview.theme');
    }
  }
}

export function StorageProvider({ children }: PropsWithChildren) {
  const [mounted, setMounted] = useState(Platform.OS !== 'web');
  useEffect(() => { const frame = requestAnimationFrame(() => setMounted(true)); return () => cancelAnimationFrame(frame); }, []);
  if (!mounted) return null;
  return <SQLiteProvider databaseName="letrinho.db" onInit={initDatabase} useSuspense>
    <Preferences>{children}</Preferences>
  </SQLiteProvider>;
}
