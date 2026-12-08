export const gameSchema = `
CREATE TABLE wallet (
  id INTEGER PRIMARY KEY CHECK(id=1), gold INTEGER NOT NULL CHECK(gold>=0),
  gems INTEGER NOT NULL CHECK(gems>=0), xp INTEGER NOT NULL CHECK(xp>=0), level INTEGER NOT NULL CHECK(level>=1)
);
INSERT INTO wallet VALUES(1,0,0,0,1);
CREATE TABLE wallet_transactions (
  id TEXT PRIMARY KEY NOT NULL, reason TEXT NOT NULL, gold INTEGER NOT NULL,
  gems INTEGER NOT NULL, xp INTEGER NOT NULL CHECK(xp>=0), created INTEGER NOT NULL
);
CREATE INDEX wallet_transactions_created ON wallet_transactions(created);
CREATE TABLE reward_chests (
  id TEXT PRIMARY KEY NOT NULL, kind TEXT NOT NULL CHECK(kind IN ('common','rare','epic','legendary')),
  gold INTEGER NOT NULL CHECK(gold>=0), gems INTEGER NOT NULL CHECK(gems>=0), xp INTEGER NOT NULL CHECK(xp>=0), opened INTEGER
);
CREATE TABLE inventory (
  item TEXT PRIMARY KEY NOT NULL, quantity INTEGER NOT NULL CHECK(quantity>=0), acquired INTEGER NOT NULL
);
CREATE TABLE equipped_items (
  slot TEXT PRIMARY KEY NOT NULL, item TEXT NOT NULL REFERENCES inventory(item) ON DELETE CASCADE
);
CREATE TABLE streak_celebrations (
  day TEXT PRIMARY KEY NOT NULL, days INTEGER NOT NULL CHECK(days>0), shown INTEGER NOT NULL DEFAULT 0 CHECK(shown IN(0,1)),
  gold INTEGER NOT NULL, gems INTEGER NOT NULL, xp INTEGER NOT NULL, milestone INTEGER
);
CREATE TABLE streak_protections (day TEXT PRIMARY KEY NOT NULL);
CREATE TABLE achievements (
  id TEXT PRIMARY KEY NOT NULL, unlocked INTEGER NOT NULL, featured INTEGER NOT NULL DEFAULT 0 CHECK(featured IN(0,1))
);
CREATE TABLE quiz_attempts (
  id TEXT PRIMARY KEY NOT NULL, day TEXT NOT NULL, question TEXT NOT NULL, answer INTEGER NOT NULL,
  correct INTEGER NOT NULL CHECK(correct IN(0,1)), UNIQUE(day,question)
);
CREATE TABLE room_style (
  id INTEGER PRIMARY KEY CHECK(id=1), wall TEXT NOT NULL, floor TEXT NOT NULL
);
INSERT INTO room_style VALUES(1,'Lavanda','Madeira');
CREATE TABLE cover_styles (
  book TEXT PRIMARY KEY NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  item TEXT NOT NULL REFERENCES inventory(item) ON DELETE CASCADE
);
`;
