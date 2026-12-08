import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { migrate } from '../src/database/migrations.ts';
import { dayKey, duration, elapsed, goalValue, percent, streak, totals, whole } from '../src/reading/domain.ts';
import { readingRepository } from '../src/reading/repository.ts';
import { adapter } from './sqlite-adapter.mjs';

const bookInput = {
  title:'Rota das Estrelas',author:'Raquel Costa',publisher:'',genre:'Fantasia',isbn:'',synopsis:'',
  pages:200,page:50,format:'physical',status:'wanted',started:'',color:'Lavanda',photo:null,
};

async function fixture(t, filename = ':memory:') {
  const db = new DatabaseSync(filename);
  t.after(() => { if (db.isOpen) db.close(); });
  const sql = adapter(db);
  await migrate(sql);
  const repo = readingRepository(sql,randomUUID);
  return { db,repo };
}
async function profile(repo, daily = 30) {
  await repo.saveProfile({ display_name:'Bia',avatar:'Roxo',photo:null,genres:'["Fantasia"]' },daily,12);
}

test('onboarding stores the reader and default goals, edits preserve their UUID and the same-day history', async (t) => {
  const {repo} = await fixture(t);
  assert.equal((await repo.snapshot()).profile,null);
  await profile(repo);
  const first = await repo.snapshot();
  await repo.saveProfile({ display_name:'Beatriz',avatar:'Azul',photo:null,genres:'[]' },15,18);
  const next = await repo.snapshot();
  assert.equal(next.profile.id,first.profile.id);
  assert.equal(next.profile.display_name,'Beatriz');
  assert.deepEqual(next.goals.map((goal) => goal.target).sort((a,b) => a-b),[15,18]);
  assert.deepEqual(next.books,[]);
});

test('book create, edit, favorite, collections and cascading deletion', async (t) => {
  const {repo} = await fixture(t);
  const id = await repo.saveBook(bookInput);
  await repo.saveBook({ ...bookInput,title:'Rota da Lua',page:80 },id);
  await repo.toggleFavorite(id);
  await repo.saveCollection('Minhas aventuras');
  const collection = (await repo.snapshot()).collections[0];
  await repo.toggleCollection(collection.id,id);
  await repo.saveBookmark({ book:id,page:12,chapter:'',color:'Roxo',category:'Teoria',
    title:'Pista',quote:'',comment:'',photo:null,favorite:0 });
  const before = await repo.snapshot();
  assert.equal(before.books[0].title,'Rota da Lua');
  assert.equal(before.books[0].favorite,1);
  assert.equal(before.books[0].page,80);
  assert.equal(before.members.length,1);
  await repo.deleteBook(id);
  const after = await repo.snapshot();
  assert.deepEqual(after.books,[]);
  assert.deepEqual(after.bookmarks,[]);
  assert.deepEqual(after.members,[]);
});

test('page validation, size, statuses and percentage', async (t) => {
  const {repo} = await fixture(t);
  for (const values of [{pages:0},{page:201},{page:-1},{page:1.2},{title:' '},{format:'invalid'}]) {
    await assert.rejects(repo.saveBook({ ...bookInput,...values }));
  }
  assert.equal(percent(80,200),40);
  assert.equal(percent(500,200),100);
  assert.equal(percent(1,0),0);
  assert.throws(() => whole('',0));
  assert.equal((await repo.snapshot()).books.length,0);
});

test('pause, resume and recovery preserve timestamps across database reopen', async (t) => {
  const folder = mkdtempSync(join(tmpdir(),'letrinho-test-'));
  const path = join(folder,'test.db');
  const database = new DatabaseSync(path);
  let reopened;
  try {
    const sql = adapter(database);
    await migrate(sql);
    const repo = readingRepository(sql,randomUUID);
    const book = await repo.saveBook(bookInput);
    const started = new Date(2026,10,30,12).getTime();
    const id = await repo.start(book,'timer',20,started);
    const duplicate = await Promise.allSettled([repo.start(book,'stopwatch',0,started),repo.start(book,'pomodoro',25,started)]);
    assert.ok(duplicate.every((value) => value.status==='rejected'));
    await repo.pause(id,false,started+120000);
    const paused = (await repo.snapshot()).sessions[0];
    assert.equal(elapsed(paused,started+300000),120000);
    await repo.resume(id,started+300000);
    await repo.resume(id,started+360000);
    database.close();
    reopened = new DatabaseSync(path);
    const reopenedSql = adapter(reopened);
    await migrate(reopenedSql);
    const next = readingRepository(reopenedSql,randomUUID);
    const recovered = (await next.snapshot()).sessions[0];
    assert.equal(elapsed(recovered,started+420000),240000);
    assert.equal(elapsed(recovered,started+9999999),1200000);
    assert.equal(duration(240000),'04:00');
    await next.pause(id,true,started+420000);
    await assert.rejects(next.finish(id,50,49,'',false,started+420000));
    await next.finish(id,50,80,'Uma boa sessão',false,started+420000);
    await assert.rejects(next.finish(id,50,80,'Duplicada',false,started+420000));
    const snapshot = await next.snapshot();
    assert.equal(snapshot.books[0].page,80);
    assert.equal(snapshot.sessions[0].note,'Uma boa sessão');
    assert.equal(snapshot.sessions[0].elapsed,240000);
    assert.equal(snapshot.sessions[0].day,dayKey(new Date(started)));
  } finally {
    if (database.isOpen) database.close();
    if (reopened?.isOpen) reopened.close();
    rmSync(folder,{recursive:true,force:true});
  }
});

test('session completion, totals, goal and streak are based on records', async (t) => {
  const {repo} = await fixture(t);
  await profile(repo,10);
  const id = await repo.saveBook(bookInput);
  const today = dayKey();
  const begin = new Date(today+'T12:00:00').getTime();
  const session = await repo.start(id,'stopwatch',0,begin);
  await repo.pause(session,true,begin+660000);
  await repo.finish(session,50,200,'',true,begin+660000);
  const snapshot = await repo.snapshot();
  const daily = snapshot.goals.find((goal) => goal.period==='daily');
  assert.equal(snapshot.books[0].status,'finished');
  assert.equal(totals(snapshot.sessions,snapshot.completions,today,today).pages,150);
  assert.equal(totals(snapshot.sessions,snapshot.completions,today,today).books,1);
  assert.equal(goalValue(daily,snapshot.sessions,snapshot.completions,today),11);
  assert.equal(streak(snapshot.sessions,snapshot.goals,today).current,1);
  const prior = {...snapshot.sessions[0],id:randomUUID(),day:'2026-11-29'};
  const next = {...snapshot.sessions[0],id:randomUUID(),day:'2026-11-30'};
  const goal = {...daily,since:'2026-11-01'};
  assert.deepEqual(streak([prior,next],[goal],'2026-12-01'),{current:2,best:2,qualified:['2026-11-29','2026-11-30']});
  assert.equal(streak([prior,next],[goal],'2026-12-02').current,0);
  await repo.reread(id);
  assert.equal((await repo.snapshot()).books[0].cycle,2);
  assert.equal((await repo.snapshot()).books[0].page,0);
  assert.equal((await repo.snapshot()).sessions.length,1);
});

test('bookmarks, diaries and reviews validate and remain private in the local database', async (t) => {
  const {repo} = await fixture(t);
  const id=await repo.saveBook(bookInput);
  const bookmark = {book:id,page:100,chapter:'3',color:'Roxo',category:'Reflexão',title:'Um detalhe',quote:'Trecho',comment:'',photo:null,favorite:0};
  await assert.rejects(repo.saveBookmark({...bookmark,page:201}));
  await repo.saveBookmark(bookmark);
  const created=(await repo.snapshot()).bookmarks[0];
  await repo.saveBookmark({...bookmark,favorite:1},created.id);
  const journal = {book:id,chapter:'3',day:dayKey(),title:'Ideias',emotions:'Curiosidade',theories:'',reflection:'',characters:''};
  await repo.saveJournal(journal);
  const review = {book:id,rating:5,plot:4,characters:5,writing:5,review:'',spoiler:1};
  await assert.rejects(repo.saveReview({...review,rating:0}));
  await repo.saveReview(review);
  const snapshot = await repo.snapshot();
  assert.equal(snapshot.bookmarks[0].favorite,1);
  assert.equal(snapshot.journal[0].title,'Ideias');
  assert.equal(snapshot.reviews[0].rating,5);
  await repo.deleteBookmark(created.id);
  await repo.deleteJournal(snapshot.journal[0].id);
  await repo.deleteReview(id);
  const empty = await repo.snapshot();
  assert.equal(empty.bookmarks.length+empty.journal.length+empty.reviews.length,0);
});

test('wish moves to the library atomically and loans retain return history', async (t) => {
  const {repo} = await fixture(t);
  await repo.saveWish({title:'Aventura',author:'Raquel',category:'Fantasia',priority:1,acquired:1});
  const wish = (await repo.snapshot()).wishes[0];
  await assert.rejects(repo.saveBook({...bookInput,pages:0},undefined,wish.id));
  assert.equal((await repo.snapshot()).wishes.length,1);
  const book = await repo.saveBook(bookInput,undefined,wish.id);
  assert.equal((await repo.snapshot()).wishes.length,0);
  const loan = {id:randomUUID(),book,person:'Rita',lent:'2026-11-30',due:'2026-12-01',returned:null,notification:null};
  await repo.saveLoan(loan);
  await repo.saveLoan({...loan,returned:loan.due});
  assert.equal((await repo.snapshot()).loans[0].returned,loan.due);
});
