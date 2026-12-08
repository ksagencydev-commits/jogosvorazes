import { emptyGame, gameRepository, type Game } from '../game/repository.ts';
import { z } from 'zod';
import type { SQLiteDatabase, SQLiteBindValue } from 'expo-sqlite';
import {
  dayKey, elapsed, required, validDay, whole, periods, units,
  type Book, type BookInput, type Bookmark, type Completion, type Goal, type Journal, type Loan,
  type Profile, type Reminder, type Review, type Session, type Wish,
} from './domain.ts';

export type Snapshot = {
  game: Game; profile: Profile | null; books: Book[]; sessions: Session[]; completions: Completion[]; goals: Goal[];
  collections: { id: string; name: string }[]; members: { collection: string; book: string }[];
  bookmarks: Bookmark[]; journal: Journal[]; reviews: Review[]; reminders: Reminder[]; wishes: Wish[]; loans: Loan[];
};

const initialSnapshot: Snapshot = {
  game: emptyGame, profile: null, books: [], sessions: [], completions: [], goals: [], collections: [], members: [],
  bookmarks: [], journal: [], reviews: [], reminders: [], wishes: [], loans: [],
};
export { initialSnapshot };

function date(value: string) {
  if (!validDay(value)) throw new Error('Informe uma data válida no formato AAAA-MM-DD.');
  return value;
}
const bookOptions = z.object({
  format: z.enum(['physical','digital']),
  status: z.enum(['reading','wanted','finished','paused','abandoned']),
  isbn: z.string().max(32),
  publisher: z.string().max(180),
  synopsis: z.string().max(10000),
});
function validateBook(book: BookInput) {
  const result = bookOptions.safeParse(book);
  if (!result.success) throw new Error('Verifique o formato, o status e o tamanho dos campos opcionais.');
  return { ...book, title: required(book.title,'o título'), author: required(book.author,'o autor'),
    genre: required(book.genre,'o gênero'), pages: whole(book.pages,1), page: whole(book.page,0,book.pages),
    started: book.started ? date(book.started) : '' };
}

export function readingRepository(db: SQLiteDatabase, newId: () => string) {
  let pending: Promise<unknown> = Promise.resolve();
  function queue<T>(action: () => Promise<T>): Promise<T> {
    const result = pending.then(action);
    pending = result.catch(() => {});
    return result;
  }
  const run = (sql: string, ...params: SQLiteBindValue[]) => db.runAsync(sql, ...params);
  const all = <T>(sql: string, ...params: SQLiteBindValue[]) => db.getAllAsync<T>(sql, ...params);
  const row = <T>(sql: string, ...params: SQLiteBindValue[]) => db.getFirstAsync<T>(sql, ...params);
  const write = (action: () => Promise<void>) => queue(() => db.withTransactionAsync(async () => {
    await action();
    await game.reconcile();
  }));
  const game = gameRepository(db,write);
  async function getBook(id: string) {
    const book = await row<Book>('SELECT * FROM books WHERE id=?',id);
    if (!book) throw new Error('Livro indisponível.');
    return book;
  }
  async function active(id?: string) {
    const session = await row<Session>('SELECT * FROM sessions WHERE ended IS NULL');
    if (!session || (id && session.id !== id)) throw new Error('Sessão indisponível.');
    return session;
  }
  async function complete(id: string, cycle: number, day: string) {
    await run('INSERT OR IGNORE INTO completions VALUES (?,?,?)',id,cycle,day);
    await run("UPDATE books SET status='finished',page=pages,updated=? WHERE id=?",Date.now(),id);
  }
  async function defaultGoal(period: 'daily' | 'annual', unit: 'minutes' | 'books', target: number) {
    const existing = await row<Goal>('SELECT * FROM goals WHERE period=? AND unit=? AND archived IS NULL',period,unit);
    if (existing?.target === target) return;
    const today = dayKey();
    if (existing?.since === today) {
      await run('UPDATE goals SET target=? WHERE id=?',target,existing.id);
      return;
    }
    if (existing) await run('UPDATE goals SET archived=? WHERE id=?',today,existing.id);
    await run('INSERT INTO goals VALUES (?,?,?,?,?,?,NULL,NULL)',newId(),period === 'daily' ? 'Meta diária de leitura' : 'Meta anual de livros',unit,period,target,today);
  }

  return {
    game,
    snapshot: () => queue(async (): Promise<Snapshot> => ({
      game: await game.snapshot(),
      profile: await row<Profile>('SELECT * FROM local_profile ORDER BY created_at LIMIT 1'),
      books: await all<Book>('SELECT * FROM books ORDER BY updated DESC, title'),
      sessions: await all<Session>('SELECT * FROM sessions ORDER BY started DESC'),
      completions: await all<Completion>('SELECT * FROM completions ORDER BY day DESC'),
      goals: await all<Goal>('SELECT * FROM goals ORDER BY since DESC, rowid DESC'),
      collections: await all<Snapshot['collections'][number]>('SELECT * FROM collections ORDER BY name'),
      members: await all<Snapshot['members'][number]>('SELECT * FROM collection_books'),
      bookmarks: await all<Bookmark>('SELECT * FROM bookmarks ORDER BY created DESC'),
      journal: await all<Journal>('SELECT * FROM journal ORDER BY day DESC,rowid DESC'),
      reviews: await all<Review>('SELECT * FROM reviews'),
      reminders: await all<Reminder>('SELECT * FROM reminders ORDER BY time'),
      wishes: await all<Wish>('SELECT * FROM wishes ORDER BY acquired,priority,title'),
      loans: await all<Loan>('SELECT * FROM loans ORDER BY lent DESC'),
    })),
    saveProfile: (data: Omit<Profile,'id'>, daily: number, annual: number) => write(async () => {
      const name = required(data.display_name,'o nome',80);
      const existing = await row<Profile>('SELECT * FROM local_profile ORDER BY created_at LIMIT 1');
      if (existing) await run('UPDATE local_profile SET display_name=?,avatar=?,photo=?,genres=? WHERE id=?',name,data.avatar,data.photo,data.genres,existing.id);
      else await run('INSERT INTO local_profile(id,display_name,created_at,avatar,photo,genres) VALUES (?,?,?,?,?,?)',
        newId(),name,new Date().toISOString(),data.avatar,data.photo,data.genres);
      await defaultGoal('daily','minutes',whole(daily,1,1440));
      await defaultGoal('annual','books',whole(annual,1,10000));
    }),
    saveBook: async (input: BookInput, id = newId(), wishId?: string) => {
      const b = validateBook(input);
      await write(async () => {
        const prior = await row<Book>('SELECT * FROM books WHERE id=?',id);
        const session = await row<Session>('SELECT * FROM sessions WHERE book=? AND ended IS NULL',id);
        if (session && prior && (prior.page !== b.page || prior.pages !== b.pages || prior.status !== b.status)) {
          throw new Error('Finalize ou cancele a sessão antes de alterar páginas ou status.');
        }
        const marker = await row<{page: number | null}>('SELECT MAX(page) AS page FROM bookmarks WHERE book=?',id);
        const history = await row<{page: number | null}>('SELECT MAX(final) AS page FROM sessions WHERE book=?',id);
        if (b.pages < Math.max(marker?.page ?? 0, history?.page ?? 0)) throw new Error('O total não pode ficar abaixo das páginas registradas no histórico e nas marcações.');
        await run(`INSERT INTO books(id,title,author,publisher,genre,isbn,synopsis,pages,page,format,status,started,color,photo,updated)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,author=excluded.author,
          publisher=excluded.publisher,genre=excluded.genre,isbn=excluded.isbn,synopsis=excluded.synopsis,pages=excluded.pages,page=excluded.page,
          format=excluded.format,status=excluded.status,started=excluded.started,color=excluded.color,photo=excluded.photo,updated=excluded.updated`,
          id,b.title,b.author,b.publisher,b.genre,b.isbn,b.synopsis,b.pages,b.page,b.format,b.status,b.started,b.color,b.photo,Date.now());
        if (b.status === 'finished') await complete(id,prior?.cycle ?? 1,dayKey());
        if (wishId) await run('DELETE FROM wishes WHERE id=?',wishId);
      });
      return id;
    },
    deleteBook: (id: string) => write(async () => {
      if (await row('SELECT id FROM sessions WHERE book=? AND ended IS NULL',id)) throw new Error('Cancele ou finalize a sessão deste livro antes de excluí-lo.');
      if (await row('SELECT id FROM loans WHERE book=? AND notification IS NOT NULL',id)) throw new Error('Desative os lembretes de empréstimo antes de excluir este livro.');
      await run('DELETE FROM books WHERE id=?',id);
    }),
    toggleFavorite: (id: string) => write(async () => { await run('UPDATE books SET favorite=1-favorite WHERE id=?',id); }),
    saveCollection: (name: string) => write(async () => { await run('INSERT INTO collections VALUES (?,?)',newId(),required(name,'o nome da coleção',80)); }),
    toggleCollection: (collection: string, book: string) => write(async () => {
      const removed = await run('DELETE FROM collection_books WHERE collection=? AND book=?',collection,book);
      if (!removed.changes) await run('INSERT INTO collection_books VALUES (?,?)',collection,book);
    }),
    reread: (id: string) => write(async () => {
      const book = await getBook(id);
      if (book.status !== 'finished') throw new Error('Conclua o livro antes de iniciar uma releitura.');
      if (await row('SELECT id FROM sessions WHERE book=? AND ended IS NULL',id)) throw new Error('Há uma sessão aberta para este livro.');
      await run("UPDATE books SET cycle=cycle+1,page=0,status='reading',started=?,updated=? WHERE id=?",dayKey(),Date.now(),id);
    }),
    start: async (id: string, mode: Session['mode'], minutes: number, now = Date.now()) => {
      const sessionId = newId();
      await write(async () => {
        const b = await getBook(id);
        if (b.status === 'finished' || b.page >= b.pages) throw new Error('Registre a releitura ou ajuste o progresso para iniciar uma sessão.');
        if (await row('SELECT id FROM sessions WHERE ended IS NULL')) throw new Error('Já existe uma sessão em andamento.');
        const ms = mode === 'stopwatch' ? 0 : whole(minutes,1,180) * 60000;
        await run('INSERT INTO sessions(id,book,cycle,started,running,mode,target,initial) VALUES (?,?,?,?,?,?,?,?)',
          sessionId,b.id,b.cycle,now,now,mode,ms,b.page);
        await run("UPDATE books SET status='reading', started=CASE WHEN started='' THEN ? ELSE started END, updated=? WHERE id=?",dayKey(new Date(now)),now,id);
      });
      return sessionId;
    },
    pause: (id: string, finishing = false, now = Date.now()) => write(async () => {
      const s = await active(id);
      await run('UPDATE sessions SET running=NULL,elapsed=?,finishing=? WHERE id=?',elapsed(s,now),Number(finishing),id);
    }),
    resume: (id: string, now = Date.now()) => write(async () => {
      const s = await active(id);
      if (s.mode !== 'stopwatch' && s.elapsed >= s.target) throw new Error('O tempo definido terminou. Finalize a sessão.');
      await run('UPDATE sessions SET running=COALESCE(running,?),finishing=0 WHERE id=?',now,id);
    }),
    cancel: (id: string) => write(async () => { await run('DELETE FROM sessions WHERE id=? AND ended IS NULL',id); }),
    finish: (id: string, first: number, last: number, note: string, finishBook: boolean, now = Date.now()) => write(async () => {
      const s = await active(id);
      if (!s.finishing) throw new Error('Abra o resumo antes de salvar.');
      const b = await getBook(s.book);
      whole(first,0,b.pages);
      whole(last,first,b.pages);
      const day = dayKey(new Date(now));
      await run('UPDATE sessions SET initial=?,final=?,note=?,running=NULL,elapsed=?,ended=?,day=?,finishing=0 WHERE id=? AND ended IS NULL',
        first,last,note.trim(),elapsed(s,now),now,day,id);
      await run('UPDATE books SET page=?,updated=? WHERE id=?',last,now,b.id);
      if (finishBook && last === b.pages) await complete(b.id,s.cycle,day);
      await game.session(id,finishBook && last===b.pages,day);
    }),
    saveBookmark: (b: Omit<Bookmark,'id'|'created'>, id = newId()) => write(async () => {
      const book = await getBook(b.book);
      const existing = await row('SELECT id FROM bookmarks WHERE id=?',id);
      whole(b.page,0,book.pages);
      await run(`INSERT INTO bookmarks VALUES (?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET book=excluded.book,page=excluded.page,
        chapter=excluded.chapter,color=excluded.color,category=excluded.category,title=excluded.title,quote=excluded.quote,
        comment=excluded.comment,photo=excluded.photo,favorite=excluded.favorite`,
        id,b.book,b.page,b.chapter,b.color,required(b.category,'a categoria'),required(b.title,'o título'),b.quote,b.comment,b.photo,b.favorite,Date.now());
      if (!existing) await game.bookmark(id,b.page>0);
    }),
    deleteBookmark: (id: string) => write(async () => { await run('DELETE FROM bookmarks WHERE id=?',id); }),
    saveJournal: (j: Omit<Journal,'id'>, id = newId()) => write(async () => {
      await run(`INSERT INTO journal VALUES (?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET book=excluded.book,chapter=excluded.chapter,
        day=excluded.day,title=excluded.title,emotions=excluded.emotions,theories=excluded.theories,reflection=excluded.reflection,characters=excluded.characters`,
        id,j.book,j.chapter,date(j.day),required(j.title,'o título'),j.emotions,j.theories,j.reflection,j.characters);
    }),
    deleteJournal: (id: string) => write(async () => { await run('DELETE FROM journal WHERE id=?',id); }),
    saveReview: (r: Review) => write(async () => {
      await run(`INSERT INTO reviews VALUES (?,?,?,?,?,?,?) ON CONFLICT(book) DO UPDATE SET rating=excluded.rating,plot=excluded.plot,
        characters=excluded.characters,writing=excluded.writing,review=excluded.review,spoiler=excluded.spoiler`,
        r.book,whole(r.rating,1,5),whole(r.plot,1,5),whole(r.characters,1,5),whole(r.writing,1,5),r.review,r.spoiler);
      await game.review(r.book,r.review.trim().length>=30);
    }),
    deleteReview: (id: string) => write(async () => { await run('DELETE FROM reviews WHERE book=?',id); }),
    saveGoal: (g: Omit<Goal,'id'|'archived'>, id?: string) => write(async () => {
      const title = required(g.title,'o título');
      const target = whole(g.target,1);
      if (!Object.prototype.hasOwnProperty.call(periods,g.period) || !Object.prototype.hasOwnProperty.call(units,g.unit)) throw new Error('Selecione o período e a unidade.');
      if (g.period === 'daily' && g.unit === 'minutes') return defaultGoal('daily','minutes',whole(target,1,1440));
      if (g.period === 'annual' && g.unit === 'books') return defaultGoal('annual','books',target);
      const since = date(g.since);
      const until = g.period === 'custom' ? date(g.until ?? '') : null;
      if (until && until < since) throw new Error('A data final precisa ser posterior à inicial.');
      const today = dayKey();
      if (id) await run('UPDATE goals SET archived=? WHERE id=? AND archived IS NULL',today,id);
      await run('INSERT INTO goals VALUES (?,?,?,?,?,?,?,NULL)',newId(),title,g.unit,g.period,target,g.period === 'custom' ? since : today,until);
    }),
    saveReminder: (r: Reminder) => write(async () => {
      await run(`INSERT INTO reminders VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,time=excluded.time,
        weekdays=excluded.weekdays,enabled=excluded.enabled,scheduled=excluded.scheduled`,
        r.id,required(r.title,'o título'),r.time,r.weekdays,r.enabled,r.scheduled);
    }),
    deleteReminder: (id: string) => write(async () => { await run('DELETE FROM reminders WHERE id=?',id); }),
    saveWish: (w: Omit<Wish,'id'>, id = newId()) => write(async () => {
      await run(`INSERT INTO wishes VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,author=excluded.author,
        category=excluded.category,priority=excluded.priority,acquired=excluded.acquired`,
        id,required(w.title,'o título'),required(w.author,'o autor'),w.category,whole(w.priority,1,3),w.acquired);
    }),
    deleteWish: (id: string) => write(async () => { await run('DELETE FROM wishes WHERE id=?',id); }),
    saveLoan: (l: Loan) => write(async () => {
      const lent = date(l.lent), due = date(l.due);
      if (due < lent) throw new Error('A devolução deve ocorrer após o empréstimo.');
      await run(`INSERT INTO loans VALUES (?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET book=excluded.book,person=excluded.person,
        lent=excluded.lent,due=excluded.due,returned=excluded.returned,notification=excluded.notification`,
        l.id,l.book,required(l.person,'o nome da pessoa'),lent,due,l.returned,l.notification);
    }),
  };
}

export type ReadingRepository = ReturnType<typeof readingRepository>;
