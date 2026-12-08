import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { migrate } from '../src/database/migrations.ts';
import { readingRepository } from '../src/reading/repository.ts';
import { dayKey, shiftDay } from '../src/reading/domain.ts';
import { levelInfo, sequence } from '../src/game/catalog.ts';
import { adapter } from './sqlite-adapter.mjs';

async function fixture(t) {
  const db=new DatabaseSync(':memory:');
  t.after(() => db.close());
  await migrate(adapter(db));
  const repo=readingRepository(adapter(db),randomUUID);
  await repo.saveProfile({display_name:'Leitora',avatar:'Roxo',photo:null,genres:'[]'},15,3);
  const input={title:'Páginas',author:'Bia',publisher:'',genre:'Fantasia',isbn:'',synopsis:'',pages:100,page:0,
    format:'physical',status:'reading',started:'',color:'Roxo',photo:null};
  const id=await repo.saveBook(input);
  return {repo,db,id,input};
}

async function read(repo,id,minutes,pages,complete=false,day=dayKey()) {
  const before=(await repo.snapshot()).books.find((b) => b.id===id).page;
  const start=new Date(day+'T12:00:00').getTime();
  const end=start+minutes*60000;
  const session=await repo.start(id,'stopwatch',0,start);
  await repo.pause(session,true,end);
  await repo.finish(session,before,pages,'',complete,end);
  return session;
}

test('economy starts at zero; real sessions grant gold, gems and XP once',async (t) => {
  const {repo,id,input}=await fixture(t);
  assert.deepEqual({...(await repo.snapshot()).game.wallet},{gold:0,gems:0,xp:0,level:1});
  await repo.saveBook({...input,page:10},id);
  const manual=await repo.snapshot();
  assert.equal(manual.game.wallet.gold,0);
  const session=await read(repo,id,30,100,true);
  let {game}=await repo.snapshot();
  assert.equal(game.transactions.filter((x) => x.id.startsWith('read:')).length,1);
  assert.equal(game.transactions.find((x) => x.id.endsWith(session)).gold,30);
  assert.equal(game.transactions.find((x) => x.id.startsWith('book:')).gems,5);
  assert.ok(game.wallet.xp>=300);
  assert.ok(game.wallet.level>1);
  assert.ok(game.achievements.some((x) => x.id==='first'));
  assert.equal(game.celebrations.length,1);
  assert.equal(game.celebrations[0].days,1);
  await repo.game.dismiss(dayKey());
  assert.equal((await repo.snapshot()).game.celebrations[0].shown,1);
  await assert.rejects(repo.finish(session,0,100,'',true),/indisponível/);
  game=(await repo.snapshot()).game;
  assert.equal(game.transactions.filter((x) => x.id.startsWith('daily:')).length,1);
  assert.equal(levelInfo(199).level,1); assert.equal(levelInfo(200).level,2);
});

test('mission claim is atomic, purchases validate funds, items equip and rooms persist',async (t) => {
  const {repo,id}=await fixture(t);
  await assert.rejects(repo.game.buy('glasses',randomUUID()),/Saldo insuficiente/);
  assert.deepEqual((await repo.snapshot()).game.transactions,[]);
  await read(repo,id,30,100,true);
  const claims=await Promise.allSettled([repo.game.claimMission('d10'),repo.game.claimMission('d10')]);
  assert.equal(claims.filter((x) => x.status==='fulfilled').length,1);
  const before=(await repo.snapshot()).game.wallet.gold;
  await repo.game.buy('glasses','buy-1');
  assert.equal((await repo.snapshot()).game.transactions.find((x) => x.id==='purchase:buy-1').gold,-200);
  assert.equal((await repo.snapshot()).game.wallet.gold,before-200);
  await assert.rejects(repo.game.buy('glasses','buy-2'),/inventário/);
  await repo.game.equip('glasses');
  const equipped=await repo.snapshot();
  assert.deepEqual({...equipped.game.equipped.find((x) => x.slot==='face')},{slot:'face',item:'glasses'});
  assert.ok(equipped.game.achievements.some((x) => x.id==='style'));
  await repo.game.equip('glasses');
  assert.equal((await repo.snapshot()).game.equipped.length,0);
  await repo.game.room('Noite','Areia');
  assert.deepEqual({...(await repo.snapshot()).game.room},{wall:'Noite',floor:'Areia'});
  await repo.game.feature('first');
  assert.equal((await repo.snapshot()).game.achievements.find((x) => x.id==='first').featured,1);
});

test('streak milestone reward and chest are persisted and opened once',async (t) => {
  const {repo,db,id}=await fixture(t);
  const today=dayKey();
  db.exec("UPDATE goals SET since='2025-01-01'");
  for(let n=2;n>=0;n--) await read(repo,id,20,(3-n)*10,false,shiftDay(today,-n));
  const before=(await repo.snapshot()).game;
  assert.equal(before.chests[0].id,'streak:3');
  assert.equal(before.celebrations[0].days,3);
  assert.equal(before.celebrations[0].gold,100);
  const opening=await Promise.allSettled([repo.game.openChest('streak:3'),repo.game.openChest('streak:3')]);
  assert.equal(opening.filter((x) => x.status==='fulfilled').length,1);
  const after=(await repo.snapshot()).game;
  assert.equal(after.wallet.gold-before.wallet.gold,30);
  assert.equal(after.transactions.filter((x) => x.id==='chest:streak:3').length,1);
});

test('quiz scores are durable and protection consumes inventory and preserves a streak',async (t) => {
  const {repo,db,id}=await fixture(t);
  await repo.game.answer('q1',0);
  await assert.rejects(repo.game.answer('q1',0),/respondeu/);
  await repo.game.answer('q2',1); await repo.game.answer('q3',2); await repo.game.answer('q4',1);
  assert.equal((await repo.snapshot()).game.transactions.filter((x) => x.id.startsWith('quiz:')).length,3);
  db.exec("UPDATE goals SET since='2025-01-01'; UPDATE wallet SET gems=30;");
  await read(repo,id,20,20,false,shiftDay(dayKey(),-2));
  await repo.game.buy('protection','use-once');
  await repo.game.useProtection();
  const snap=await repo.snapshot();
  assert.equal(sequence(snap,snap.game.protections).current,2);
  assert.ok(!snap.game.inventory.some((x) => x.item==='protection'));
  await assert.rejects(repo.game.useProtection(),/dia anterior/);
});

test('decoration can be moved and removed without losing ownership',async (t) => {
  const {repo,db}=await fixture(t);
  db.exec('UPDATE wallet SET gold=150');
  await repo.game.buy('plant','plant-buy');
  await repo.game.equip('plant','room:center');
  await repo.game.equip('plant','room:window');
  const moved=(await repo.snapshot()).game;
  assert.deepEqual(moved.equipped.map((item) => ({...item})),[{slot:'room:window',item:'plant'}]);
  await repo.game.room('Lavanda','Madeira',true);
  const reset=(await repo.snapshot()).game;
  assert.deepEqual(reset.equipped,[]);
  assert.equal(reset.inventory[0].item,'plant');
});

test('migration 3 leaves a version-2 book and its history unchanged',async (t) => {
  const {readingSchema}=await import('../src/reading/schema.ts');
  const db=new DatabaseSync(':memory:');
  t.after(() => db.close());
  db.exec(`CREATE TABLE local_profile(id TEXT PRIMARY KEY,display_name TEXT,created_at TEXT);
    CREATE TABLE user_preferences(singleton INTEGER PRIMARY KEY,theme TEXT);
    INSERT INTO user_preferences VALUES(1,'light');`);
  db.exec(readingSchema);
  db.prepare(`INSERT INTO books(id,title,author,publisher,genre,isbn,synopsis,pages,page,format,status,started,color,photo,updated)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run('book','Leitura anterior','Autora','','Fantasia','','',120,34,'physical','reading','','Roxo',null,1000);
  db.prepare(`INSERT INTO sessions(id,book,cycle,started,elapsed,mode,target,initial,final,ended,day)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run('session','book',1,1000,60000,'stopwatch',0,20,34,61000,'2026-11-29');
  db.exec('PRAGMA user_version=2');
  await migrate(adapter(db));
  const state=await readingRepository(adapter(db),randomUUID).snapshot();
  assert.equal(state.books[0].page,34);
  assert.equal(state.sessions[0].final,34);
  assert.equal(state.game.wallet.gold,0);
});
