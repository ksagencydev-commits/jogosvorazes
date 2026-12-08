export const readingSchema = `
ALTER TABLE local_profile ADD COLUMN avatar TEXT NOT NULL DEFAULT 'Roxo';
ALTER TABLE local_profile ADD COLUMN photo TEXT;
ALTER TABLE local_profile ADD COLUMN genres TEXT NOT NULL DEFAULT '[]';
CREATE TABLE books (
  id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL CHECK(length(trim(title))>0),
  author TEXT NOT NULL CHECK(length(trim(author))>0), publisher TEXT NOT NULL,
  genre TEXT NOT NULL, isbn TEXT NOT NULL, synopsis TEXT NOT NULL,
  pages INTEGER NOT NULL CHECK(pages>0), page INTEGER NOT NULL CHECK(page BETWEEN 0 AND pages),
  format TEXT NOT NULL CHECK(format IN ('physical','digital')),
  status TEXT NOT NULL CHECK(status IN ('reading','wanted','finished','paused','abandoned')),
  started TEXT NOT NULL, color TEXT NOT NULL, photo TEXT, favorite INTEGER NOT NULL DEFAULT 0 CHECK(favorite IN (0,1)),
  cycle INTEGER NOT NULL DEFAULT 1 CHECK(cycle>0), updated INTEGER NOT NULL
);
CREATE TABLE collections (id TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK(length(trim(name))>0));
CREATE TABLE collection_books (
  collection TEXT REFERENCES collections(id) ON DELETE CASCADE NOT NULL,
  book TEXT REFERENCES books(id) ON DELETE CASCADE NOT NULL,
  PRIMARY KEY(collection,book)
);
CREATE TABLE sessions (
  id TEXT PRIMARY KEY NOT NULL, book TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE, cycle INTEGER NOT NULL,
  started INTEGER NOT NULL, running INTEGER, elapsed INTEGER NOT NULL DEFAULT 0 CHECK(elapsed>=0),
  mode TEXT NOT NULL CHECK(mode IN ('stopwatch','timer','pomodoro')), target INTEGER NOT NULL CHECK(target>=0),
  initial INTEGER NOT NULL CHECK(initial>=0), final INTEGER CHECK(final>=initial),
  ended INTEGER, day TEXT, note TEXT NOT NULL DEFAULT '', finishing INTEGER NOT NULL DEFAULT 0 CHECK(finishing IN (0,1)),
  CHECK((ended IS NULL AND final IS NULL AND day IS NULL) OR (ended IS NOT NULL AND final IS NOT NULL AND day IS NOT NULL AND running IS NULL))
);
CREATE UNIQUE INDEX sessions_one_active ON sessions((1)) WHERE ended IS NULL;
CREATE INDEX sessions_book ON sessions(book,ended);
CREATE INDEX sessions_day ON sessions(day);
CREATE TABLE completions (
  book TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE, cycle INTEGER NOT NULL, day TEXT NOT NULL,
  PRIMARY KEY(book,cycle)
);
CREATE INDEX completions_day ON completions(day);
CREATE TABLE bookmarks (
  id TEXT PRIMARY KEY NOT NULL, book TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  page INTEGER NOT NULL CHECK(page>=0), chapter TEXT NOT NULL, color TEXT NOT NULL, category TEXT NOT NULL,
  title TEXT NOT NULL, quote TEXT NOT NULL, comment TEXT NOT NULL, photo TEXT, favorite INTEGER NOT NULL CHECK(favorite IN (0,1)),
  created INTEGER NOT NULL
);
CREATE INDEX bookmarks_book ON bookmarks(book);
CREATE TABLE journal (
  id TEXT PRIMARY KEY NOT NULL, book TEXT REFERENCES books(id) ON DELETE SET NULL,
  chapter TEXT NOT NULL, day TEXT NOT NULL, title TEXT NOT NULL, emotions TEXT NOT NULL,
  theories TEXT NOT NULL, reflection TEXT NOT NULL, characters TEXT NOT NULL
);
CREATE INDEX journal_book ON journal(book,day);
CREATE TABLE reviews (
  book TEXT PRIMARY KEY NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5), plot INTEGER NOT NULL CHECK(plot BETWEEN 1 AND 5),
  characters INTEGER NOT NULL CHECK(characters BETWEEN 1 AND 5), writing INTEGER NOT NULL CHECK(writing BETWEEN 1 AND 5),
  review TEXT NOT NULL, spoiler INTEGER NOT NULL CHECK(spoiler IN (0,1))
);
CREATE TABLE goals (
  id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, unit TEXT NOT NULL CHECK(unit IN ('minutes','pages','books')),
  period TEXT NOT NULL CHECK(period IN ('daily','weekly','monthly','annual','custom')),
  target INTEGER NOT NULL CHECK(target>0), since TEXT NOT NULL, until TEXT, archived TEXT
);
CREATE INDEX goals_period ON goals(period,unit,since,archived);
CREATE UNIQUE INDEX goals_active_defaults ON goals(period,unit) WHERE archived IS NULL AND
  ((period='daily' AND unit='minutes') OR (period='annual' AND unit='books'));
CREATE TABLE reminders (
  id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, time TEXT NOT NULL, weekdays TEXT NOT NULL,
  enabled INTEGER NOT NULL CHECK(enabled IN (0,1)), scheduled TEXT NOT NULL
);
CREATE TABLE wishes (
  id TEXT PRIMARY KEY NOT NULL, title TEXT NOT NULL, author TEXT NOT NULL, category TEXT NOT NULL,
  priority INTEGER NOT NULL CHECK(priority BETWEEN 1 AND 3), acquired INTEGER NOT NULL CHECK(acquired IN (0,1))
);
CREATE TABLE loans (
  id TEXT PRIMARY KEY NOT NULL, book TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE, person TEXT NOT NULL,
  lent TEXT NOT NULL, due TEXT NOT NULL CHECK(due>=lent), returned TEXT, notification TEXT
);
CREATE INDEX loans_book ON loans(book,returned);
`;
