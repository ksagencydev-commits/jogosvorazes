import type { SQLiteDatabase } from 'expo-sqlite';
import { readingSchema } from '../reading/schema.ts';
import { gameSchema } from '../game/schema.ts';

const migrations = [
  `CREATE TABLE local_profile (
    id TEXT PRIMARY KEY NOT NULL CHECK (length(id) = 36),
    display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 80),
    created_at TEXT NOT NULL
  );
  CREATE TABLE user_preferences (
    singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
    theme TEXT NOT NULL DEFAULT 'system' CHECK (theme IN ('system', 'light', 'dark'))
  );
  INSERT INTO user_preferences (singleton) VALUES (1);`,
  readingSchema,
  gameSchema,
] as const;

export async function migrate(db: SQLiteDatabase, exclusive = true) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  async function apply(tx: SQLiteDatabase) {
    const row = await tx.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
    const version = row?.user_version ?? 0;
    if (version > migrations.length) throw new Error('Banco criado por uma versão mais recente.');
    for (const [index, sql] of migrations.entries()) {
      if (index < version) continue;
      await tx.execAsync(sql);
      await tx.execAsync(`PRAGMA user_version = ${index + 1}`);
    }
  }
  if (exclusive) await db.withExclusiveTransactionAsync(apply);
  else await db.withTransactionAsync(() => apply(db));
}
