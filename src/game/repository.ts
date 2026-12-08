import type { SQLiteDatabase, SQLiteBindValue } from 'expo-sqlite';
import { dayKey, periodRange, shiftDay, totals, type Session, type Bookmark, type Completion, type Goal, type Journal } from '../reading/domain.ts';
import { achievements, chestRewards, findItem, levelInfo, milestones, missionProgress, missions, quiz, reward, rewards, roomFloors, roomWalls, sequence, type Reward, type Activity } from './catalog.ts';

type Wallet = Reward & {level:number};
type Transaction = Reward & {id:string; reason:string; created:number};
type Chest = Reward & {id:string; kind:keyof typeof chestRewards; opened:number|null};
type Inventory = {item:string; quantity:number; acquired:number};
type Equipped = {slot:string;item:string};
type Celebration = Reward & {day:string;days:number;shown:number;milestone:number|null};
type Achievement = {id:string;unlocked:number;featured:number};
type Attempt = {id:string;day:string;question:string;answer:number;correct:number};
export type Game = {
  wallet:Wallet; transactions:Transaction[]; chests:Chest[]; inventory:Inventory[]; equipped:Equipped[];
  celebrations:Celebration[]; protections:string[]; achievements:Achievement[]; attempts:Attempt[];
  room:{wall:string;floor:string}; covers:{book:string;item:string}[];
};
export const emptyGame:Game = {
  wallet:{gold:0,gems:0,xp:0,level:1},transactions:[],chests:[],inventory:[],equipped:[],
  celebrations:[],protections:[],achievements:[],attempts:[],room:{wall:'Lavanda',floor:'Madeira'},covers:[],
};
export function gameRepository(db:SQLiteDatabase,write:(task:()=>Promise<void>)=>Promise<void>) {
  const run=(sql:string,...args:SQLiteBindValue[]) => db.runAsync(sql,...args);
  const row=<T>(sql:string,...args:SQLiteBindValue[]) => db.getFirstAsync<T>(sql,...args);
  const all=<T>(sql:string,...args:SQLiteBindValue[]) => db.getAllAsync<T>(sql,...args);
  async function wallet() { return (await row<Wallet>('SELECT gold,gems,xp,level FROM wallet WHERE id=1')) ?? emptyGame.wallet; }
  async function record(id:string, reason:string, prize:Reward) {
    const inserted=await run('INSERT OR IGNORE INTO wallet_transactions VALUES(?,?,?,?,?,?)',id,reason,prize.gold,prize.gems,prize.xp,Date.now());
    if (!inserted.changes) return false;
    const before=await wallet();
    const updated=await run(`UPDATE wallet SET gold=gold+?,gems=gems+?,xp=xp+?,level=?
      WHERE id=1 AND gold+?>=0 AND gems+?>=0`,prize.gold,prize.gems,prize.xp,levelInfo(before.xp+prize.xp).level,prize.gold,prize.gems);
    if(!updated.changes) throw new Error('Saldo insuficiente. Conclua leituras, missões e conquistas para ganhar moedas.');
    return true;
  }
  async function chest(id:string,kind:Chest['kind']) {
    const amount=chestRewards[kind];
    await run('INSERT OR IGNORE INTO reward_chests VALUES(?,?,?,?,?,NULL)',id,kind,amount.gold,amount.gems,amount.xp);
  }
  async function history(): Promise<Activity> {
    return {
      sessions:await all<Session>('SELECT * FROM sessions WHERE ended IS NOT NULL'),
      completions:await all<Completion>(`SELECT c.* FROM completions c WHERE EXISTS
        (SELECT 1 FROM sessions s JOIN books b ON b.id=s.book WHERE s.book=c.book AND s.cycle=c.cycle
        AND s.day=c.day AND s.final>=b.pages AND s.elapsed>0 AND s.final>s.initial)`),
      goals:await all<Goal>('SELECT * FROM goals'),
      bookmarks:await all<Bookmark>('SELECT * FROM bookmarks'),
      journal:await all<Journal>('SELECT * FROM journal'),
    };
  }
  async function protectionDays() { return (await all<{day:string}>('SELECT day FROM streak_protections')).map((entry) => entry.day); }
  async function grantItem(id:string) {
    await run('INSERT OR IGNORE INTO inventory VALUES(?,1,?)',id,Date.now());
  }
  return {
    async snapshot():Promise<Game> {
      return {
        wallet:await wallet(),transactions:await all<Transaction>('SELECT * FROM wallet_transactions ORDER BY created DESC,rowid DESC'),
        chests:await all<Chest>('SELECT * FROM reward_chests ORDER BY opened IS NOT NULL,rowid DESC'),
        inventory:await all<Inventory>('SELECT * FROM inventory WHERE quantity>0 ORDER BY acquired DESC'),
        equipped:await all<Equipped>('SELECT * FROM equipped_items'),
        celebrations:await all<Celebration>('SELECT * FROM streak_celebrations ORDER BY day DESC'),
        protections:await protectionDays(), achievements:await all<Achievement>('SELECT * FROM achievements ORDER BY unlocked DESC'),
        attempts:await all<Attempt>('SELECT * FROM quiz_attempts ORDER BY rowid DESC'),
        room:(await row<Game['room']>('SELECT wall,floor FROM room_style WHERE id=1')) ?? emptyGame.room,
        covers:await all<Game['covers'][number]>('SELECT * FROM cover_styles'),
      };
    },
    async reconcile() {
      const activity=await history();
      const seq=sequence(activity,await protectionDays());
      const summary=totals(activity.sessions,activity.completions);
      const count=async (sql:string) => (await row<{n:number}>(sql))?.n ?? 0;
      const values={sessions:summary.selected.length,books:summary.books,pages:summary.pages,minutes:summary.minutes,streak:seq.best,
        bookmarks:activity.bookmarks.length,journal:activity.journal.length,goals:seq.qualified.length,
        items:await count('SELECT COUNT(*) n FROM inventory'),
        equipped:await count('SELECT COUNT(*) n FROM equipped_items')+await count('SELECT COUNT(*) n FROM cover_styles'),
        missions:await count("SELECT COUNT(*) n FROM wallet_transactions WHERE id LIKE 'mission:%'")};
      for(const a of achievements) {
        if(values[a.metric]<a.target) continue;
        const added=await run('INSERT OR IGNORE INTO achievements(id,unlocked) VALUES(?,?)',a.id,Date.now());
        if(added.changes) await record('achievement:'+a.id,a.name,a.prize);
      }
    },
    async session(id:string, completed:boolean, day:string) {
      const session=await row<Session>('SELECT * FROM sessions WHERE id=? AND ended IS NOT NULL',id);
      if(!session || session.elapsed<=0) return;
      if(session.elapsed>=900000) {
        const key='read:'+day+':';
        const used=await row<{n:number}>('SELECT COUNT(*) n FROM wallet_transactions WHERE id LIKE ?',key+'%');
        if((used?.n ?? 0)<3) await record(key+id,session.elapsed>=1800000 ? 'Sessão de 30 minutos' : 'Sessão de 15 minutos',
          session.elapsed>=1800000 ? rewards.read30 : rewards.read15);
      }
      if(completed && (session.final ?? 0)>session.initial) await record('book:'+session.book+':'+session.cycle,'Livro concluído',rewards.book);
      const activity=await history();
      const seq=sequence(activity,await protectionDays(),day);
      if(seq.qualified.includes(day)) {
        const firstToday=await record('daily:'+day,'Meta diária de leitura',rewards.daily);
        const award={...rewards.daily};
        let milestone: number | null=null;
        for(const m of milestones) {
          if(seq.current<m.day) break;
          if(await record('streak:'+m.day,'Marco de '+m.day+' dias',m.prize)) {
            await chest('streak:'+m.day,m.chest);
            award.gold+=m.prize.gold; award.gems+=m.prize.gems; award.xp+=m.prize.xp;
            milestone=m.day;
            const extra=({14:'star-avatar',60:'berry-theme',100:'shelf',180:'scarf',365:'legend-frame'} as Record<number,string>)[m.day];
            if(extra) await grantItem(extra);
          }
        }
        if(firstToday) await run('INSERT OR IGNORE INTO streak_celebrations(day,days,gold,gems,xp,milestone) VALUES(?,?,?,?,?,?)',
          day,seq.current,award.gold,award.gems,award.xp,milestone);
      }
      const [first,last]=periodRange('annual',day);
      const goal=activity.goals.find((g) => g.period==='annual' && g.unit==='books' && !g.archived);
      if(goal && totals(activity.sessions,activity.completions,first,last).books>=goal.target) await record('annual:'+first,'Meta anual de livros',rewards.annual);
    },
    async bookmark(id:string, valid:boolean, at=Date.now()) {
      if(!valid) return;
      const key='bookmark:'+dayKey(new Date(at))+':';
      const used=await row<{n:number}>('SELECT COUNT(*) n FROM wallet_transactions WHERE id LIKE ?',key+'%');
      if((used?.n ?? 0)<5) await record(key+id,'Marcação literária',rewards.bookmark);
    },
    async review(id:string, valid:boolean) {
      if(valid) await record('review:'+id,'Resenha literária',rewards.review);
    },
    claimMission:(id:string,day=dayKey()) => write(async () => {
      const mission=missions.find((m) => m.id===id);
      if(!mission) throw new Error('Missão indisponível.');
      const progress=missionProgress(mission,await history(),day);
      if(progress.value<progress.target) throw new Error('Complete o objetivo para resgatar.');
      if(!await record(progress.key,mission.label,mission.prize)) throw new Error('Você já resgatou esta missão.');
      if(mission.period!=='daily') await chest(progress.key,mission.period==='weekly'?'common':'rare');
    }),
    claimChallenge:(day=dayKey()) => write(async () => {
      const [first,last]=periodRange('monthly',day);
      const activity=await history();
      const summary=totals(activity.sessions,activity.completions,first,last);
      if(summary.books<3 || summary.pages<500) throw new Error('Conclua três livros e registre 500 páginas no mês.');
      if(!await record('challenge:'+first,'Desafio mensal',rewards.monthly)) throw new Error('Você já resgatou este desafio.');
      await chest('challenge:'+first,'epic');
    }),
    openChest:(id:string) => write(async () => {
      const found=await row<Chest>('SELECT * FROM reward_chests WHERE id=? AND opened IS NULL',id);
      if(!found) throw new Error('Este baú já foi aberto ou está indisponível.');
      await run('UPDATE reward_chests SET opened=? WHERE id=?',Date.now(),id);
      await record('chest:'+id,'Recompensa do baú',found);
    }),
    buy:(id:string,newId:string) => write(async () => {
      const item=findItem(id);
      if(!item) throw new Error('Item indisponível.');
      const prior=await row<Inventory>('SELECT * FROM inventory WHERE item=?',id);
      if(prior && item.slot!=='consumable') throw new Error('Este item já está no inventário.');
      if(!await record('purchase:'+newId,'Compra: '+item.name,reward(item.currency==='gold'?-item.price:0,item.currency==='gems'?-item.price:0,0))) {
        throw new Error('Esta compra já foi registrada.');
      }
      await run('INSERT INTO inventory VALUES(?,1,?) ON CONFLICT(item) DO UPDATE SET quantity=quantity+1',id,Date.now());
    }),
    equip:(id:string,slot?:string,book?:string) => write(async () => {
      const item=findItem(id);
      const owned=await row<Inventory>('SELECT * FROM inventory WHERE item=? AND quantity>0',id);
      if(!item || !owned || item.slot==='consumable') throw new Error('Adquira o item antes de equipar.');
      if(item.slot==='cover') {
        if(!book) throw new Error('Escolha um livro.');
        const current=await row<{item:string}>('SELECT item FROM cover_styles WHERE book=?',book);
        if(current?.item===id) await run('DELETE FROM cover_styles WHERE book=?',book);
        else await run('INSERT INTO cover_styles VALUES(?,?) ON CONFLICT(book) DO UPDATE SET item=excluded.item',book,id);
        return;
      }
      const target=slot ?? item.slot;
      if(target!==item.slot && !(item.category==='Decoração' && ['room:side','room:window','room:center','room:wall'].includes(target))) throw new Error('Este item não cabe nesse espaço.');
      const current=await row<Equipped>('SELECT * FROM equipped_items WHERE slot=?',target);
      await run('DELETE FROM equipped_items WHERE item=?',id);
      if(current?.item!==id) await run('INSERT INTO equipped_items VALUES(?,?) ON CONFLICT(slot) DO UPDATE SET item=excluded.item',target,id);
    }),
    room:(wall:string,floor:string,reset=false) => write(async () => {
      if(!roomWalls.includes(wall) || !roomFloors.includes(floor)) throw new Error('Escolha uma combinação válida.');
      if(reset) await run("DELETE FROM equipped_items WHERE slot LIKE 'room:%'");
      await run('UPDATE room_style SET wall=?,floor=? WHERE id=1',wall,floor);
    }),
    useProtection:(day=dayKey()) => write(async () => {
      const missed=shiftDay(day,-1);
      const days=await protectionDays();
      const seq=sequence(await history(),days,day);
      if(seq.days.includes(missed) || !seq.days.includes(shiftDay(day,-2))) throw new Error('A proteção está disponível para recuperar o dia anterior quando existe uma sequência.');
      const used=await run("UPDATE inventory SET quantity=quantity-1 WHERE item='protection' AND quantity>0");
      if(!used.changes) throw new Error('Adquira uma proteção na loja.');
      await run('INSERT INTO streak_protections VALUES(?)',missed);
    }),
    dismiss:async (day:string) => {
      let showed=false;
      await write(async () => {
        const updated=await run('UPDATE streak_celebrations SET shown=1 WHERE day=? AND shown=0',day);
        showed=updated.changes===1;
      });
      return showed;
    },
    feature:(id:string) => write(async () => { await run('UPDATE achievements SET featured=1-featured WHERE id=?',id); }),
    answer:(id:string,value:number,day=dayKey()) => write(async () => {
      const q=quiz.find((item) => item.id===id);
      if(!q || !Number.isInteger(value) || !q.choices[value]) throw new Error('Selecione uma alternativa.');
      const correct=value===q.answer;
      const added=await run('INSERT OR IGNORE INTO quiz_attempts VALUES(?,?,?,?,?)',day+':'+id,day,id,value,Number(correct));
      if(!added.changes) throw new Error('Você já respondeu esta questão hoje.');
      const count=await row<{n:number}>('SELECT COUNT(*) n FROM quiz_attempts WHERE day=? AND correct=1',day);
      if(correct && (count?.n ?? 0)<=3) await record('quiz:'+day+':'+id,'Resposta correta no quiz',reward(10,0,12));
    }),
  };
}
