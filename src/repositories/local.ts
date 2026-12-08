import type { SQLiteDatabase } from 'expo-sqlite';

export type ThemePreference = 'system' | 'light' | 'dark';
export type LocalProfile = { id: string; displayName: string; createdAt: string };

export interface ProfileRepository {
  get(): Promise<LocalProfile | null>;
}
export interface PreferencesRepository {
  getTheme(): Promise<ThemePreference>;
  setTheme(theme: ThemePreference): Promise<void>;
}

export function localRepositories(db: SQLiteDatabase) {
  const profile: ProfileRepository = {
    get: () => db.getFirstAsync<LocalProfile>(
      'SELECT id, display_name AS displayName, created_at AS createdAt FROM local_profile ORDER BY created_at, id LIMIT 1',
    ),
  };
  const preferences: PreferencesRepository = {
    async getTheme() {
      const row = await db.getFirstAsync<{ theme: ThemePreference }>(
        'SELECT theme FROM user_preferences WHERE singleton = 1',
      );
      return row?.theme ?? 'system';
    },
    async setTheme(theme) {
      await db.runAsync('UPDATE user_preferences SET theme = ? WHERE singleton = 1', theme);
    },
  };
  return { profile, preferences };
}
