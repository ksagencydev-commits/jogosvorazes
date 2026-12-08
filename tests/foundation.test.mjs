import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { migrate } from '../src/database/migrations.ts';
import { findModule, modules } from '../src/features/modules.ts';
import { localRepositories } from '../src/repositories/local.ts';

import { adapter } from './sqlite-adapter.mjs';

test('migration applies once and preserves a saved theme', async () => {
  const database = new DatabaseSync(':memory:');
  try {
    const db = adapter(database);
    await migrate(db);
    const { preferences, profile } = localRepositories(db);
    assert.equal(await profile.get(), null);
    assert.equal(await preferences.getTheme(), 'system');
    await preferences.setTheme('dark');
    await migrate(db);
    assert.equal(await preferences.getTheme(), 'dark');
    assert.equal(database.prepare('PRAGMA user_version').get().user_version, 3);
    assert.throws(() => database.exec("UPDATE user_preferences SET theme = 'invalid'"), /CHECK constraint/);
    assert.throws(() => database.exec('INSERT INTO user_preferences VALUES (2, \'light\')'), /CHECK constraint/);
    database.exec('PRAGMA user_version = 99');
    await assert.rejects(migrate(db), /versão mais recente/);
  } finally {
    database.close();
  }
});

test('route catalog preserves 48 modules and rejects unknown keys', () => {
  assert.equal(Object.keys(modules).length, 48);
  assert.equal(findModule('leitura').future, false);
  assert.equal(findModule('matchmaking').future, true);
  assert.equal(findModule('__proto__'), undefined);
});

test('migration from the foundation preserves the installed profile and theme', async () => {
  const database = new DatabaseSync(':memory:');
  try {
    database.exec(`
      CREATE TABLE local_profile (id TEXT PRIMARY KEY, display_name TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE user_preferences (singleton INTEGER PRIMARY KEY, theme TEXT NOT NULL);
      INSERT INTO local_profile VALUES ('12cba758-a24e-4b95-85e8-0dfcb0e8f64c','Joana','2026-10-31');
      INSERT INTO user_preferences VALUES (1,'dark');
      PRAGMA user_version = 1;
    `);
    await migrate(adapter(database),false);
    const profile = database.prepare('SELECT * FROM local_profile').get();
    assert.equal(profile.display_name,'Joana');
    assert.equal(profile.avatar,'Roxo');
    assert.equal(profile.genres,'[]');
    assert.equal(database.prepare('SELECT theme FROM user_preferences').get().theme,'dark');
    assert.equal(database.prepare('PRAGMA user_version').get().user_version,3);
  } finally {
    database.close();
  }
});
