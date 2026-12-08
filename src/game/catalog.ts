import { dayKey, fromDay, periodRange, shiftDay, totals, type Session, type Completion, type Goal, type Bookmark, type Journal } from '../reading/domain.ts';

export type Reward = {gold:number; gems:number; xp:number};
export const reward = (gold:number,gems:number,xp:number): Reward => ({gold,gems,xp});
export const rewards = {
  read15:reward(15,0,20),read30:reward(30,0,40),daily:reward(50,0,60),bookmark:reward(5,0,5),
  review:reward(25,0,30),book:reward(150,5,200),monthly:reward(750,50,800),annual:reward(3000,150,5000),
};
export const milestones = [
  {day:3,prize:reward(50,0,0),chest:'common'}, {day:7,prize:reward(200,10,150),chest:'rare'},
  {day:14,prize:reward(0,15,0),chest:'rare'}, {day:30,prize:reward(500,30,500),chest:'epic'},
  {day:60,prize:reward(0,50,0),chest:'epic'}, {day:100,prize:reward(0,100,0),chest:'epic'},
  {day:180,prize:reward(0,0,0),chest:'legendary'}, {day:365,prize:reward(0,500,0),chest:'legendary'},
] as const;
export const chestRewards = {common:reward(30,0,20),rare:reward(75,5,50),epic:reward(150,12,100),legendary:reward(350,30,200)};
export const chestNames = {common:'Baú comum',rare:'Baú raro',epic:'Baú épico',legendary:'Baú lendário'};
export const titles = ['Leitor Iniciante','Explorador de Páginas','Aprendiz Literário','Caçador de Histórias',
  'Guardião dos Livros','Mestre das Palavras','Sábio Literário','Lenda Literária'];
export function levelInfo(xp: number) {
  const level = 1+Math.floor((Math.sqrt(1+Math.max(0,xp)/25)-1)/2);
  const base = 100*(level-1)*level, next = 100*level*(level+1);
  return {level,base,next,title:titles[Math.min(level-1,titles.length-1)]};
}
export type Category = 'Avatares'|'Molduras'|'Temas'|'Capas'|'Marca-páginas'|'Roupas'|'Acessórios'|'Decoração'|'Sons'|'Consumíveis';
export type Item = {id:string; name:string; category:Category; price:number; currency:'gold'|'gems'; rarity:string; slot:string; detail:string; color:string};
const item = (id:string,name:string,category:Category,price:number,currency:Item['currency'],rarity:string,slot:string,detail:string,color:string): Item =>
  ({id,name,category,price,currency,rarity,slot,detail,color});
export const items = [
  item('botanical','Capa botânica','Capas',300,'gold','Incomum','cover','Folhas suaves para um livro da sua biblioteca.','#6EA887'),
  item('royal','Capa real','Capas',500,'gold','Rara','cover','Dourado e ameixa para uma leitura majestosa.','#874193'),
  item('celestial','Capa celestial','Capas',50,'gems','Épica','cover','Lua e estrelas num céu violeta.','#44387B'),
  item('galactic','Capa galáctica','Capas',75,'gems','Lendária','cover','Uma órbita rosa cruza a noite azul.','#3A5591'),
  item('reader-frame','Moldura de leitor','Molduras',150,'gold','Comum','frame','Uma borda de lavanda no perfil.','#AF82DB'),
  item('gold-frame','Moldura dourada','Molduras',500,'gold','Rara','frame','Uma borda dourada no perfil.','#FFBF32'),
  item('legend-frame','Moldura lendária','Molduras',100,'gems','Lendária','frame','Uma moldura rosa brilhante no perfil.','#EF70AC'),
  item('glasses','Óculos do Letrinho','Acessórios',200,'gold','Comum','face','Óculos redondos para o mascote.','#69349B'),
  item('explorer','Chapéu de explorador','Acessórios',350,'gold','Rara','head','Chapéu verde para explorar novas histórias.','#649660'),
  item('crown','Coroa do Letrinho','Acessórios',80,'gems','Lendária','head','Uma coroa dourada para o mascote.','#FFBF32'),
  item('scarf','Cachecol','Roupas',250,'gold','Incomum','body','Cachecol rosa para o Letrinho.','#EA729A'),
  item('tie','Gravata literária','Roupas',125,'gold','Comum','body','Gravata borboleta azul para o mascote.','#57A7DC'),
  item('backpack','Mochila de histórias','Acessórios',275,'gold','Incomum','back','Mochila dourada para carregar histórias.','#DE970D'),
  item('plant','Planta decorativa','Decoração',150,'gold','Comum','room:plant','Um vaso para o cantinho literário.','#7CB86B'),
  item('lamp','Luminária','Decoração',300,'gold','Incomum','room:lamp','Luz quente para a sua sala.','#EDBA55'),
  item('chair','Poltrona','Decoração',600,'gold','Rara','room:chair','Uma poltrona rosa para sentar e ler.','#DE73A9'),
  item('shelf','Estante especial','Decoração',1000,'gold','Épica','room:shelf','Uma estante violeta para seus livros.','#8962B8'),
  item('protection','Proteção de sequência','Consumíveis',30,'gems','Rara','consumable','Protege um dia anterior sem leitura, se ainda houver uma sequência para recuperar.','#39BDEB'),
  item('star-avatar','Avatar estrelado','Avatares',125,'gold','Comum','avatar','Uma estrela dourada no seu perfil.','#F8AA26'),
  item('berry-theme','Tema amora','Temas',250,'gold','Incomum','theme','Destaques rosados para a sua interface.','#B1508E'),
  item('rose-bookmark','Marca-página rosa','Marca-páginas',100,'gold','Comum','bookmark','Aplica um rosa especial às novas marcações.','#F17AA6'),
  item('soft-sound','Chuva distante','Sons',125,'gold','Comum','sound','Reproduz a chuva em volume mais suave durante a sessão.','#6EA7BF'),
];
export const findItem = (id:string) => items.find((entry) => entry.id===id);
export type Activity = {sessions:Session[]; completions:Completion[]; goals:Goal[]; bookmarks:Bookmark[]; journal:Journal[]};
export function sequence(activity:Activity, protections:string[], today=dayKey()) {
  const groups = new Map<string,number>();
  for (const s of activity.sessions) if (s.day) groups.set(s.day,(groups.get(s.day) ?? 0)+s.elapsed);
  const daily = activity.goals.filter((g) => g.period==='daily' && g.unit==='minutes').sort((a,b) => b.since.localeCompare(a.since));
  const qualified = [...groups].filter(([day,ms]) => {
    const goal=daily.find((g) => g.since<=day && (!g.archived || g.archived>day));
    return !!goal && ms>=goal.target*60000;
  }).map(([day]) => day);
  const days = [...new Set([...qualified,...protections])].sort();
  let current=0,best=0,last='';
  for(const day of days) {
    current = last===shiftDay(day,-1) ? current+1 : 1;
    best=Math.max(best,current); last=day;
  }
  return {current:last===today || last===shiftDay(today,-1) ? current : 0,best,qualified,days};
}

type Metric = 'minutes'|'pages'|'books'|'bookmarks'|'journals'|'sessions'|'days'|'daily'|'weeks';
type Mission = {id:string; period:'daily'|'weekly'|'monthly'; label:string; metric:Metric; target:number; prize:Reward};
export const missions: Mission[] = [
  {id:'d15',period:'daily',label:'Leia por 15 minutos',metric:'minutes',target:15,prize:reward(20,0,25)},
  {id:'d10',period:'daily',label:'Leia 10 páginas',metric:'pages',target:10,prize:reward(20,0,25)},
  {id:'dm',period:'daily',label:'Crie uma marcação',metric:'bookmarks',target:1,prize:reward(10,0,15)},
  {id:'dg',period:'daily',label:'Cumpra a meta diária',metric:'daily',target:1,prize:reward(25,0,30)},
  {id:'wd',period:'weekly',label:'Leia em cinco dias',metric:'days',target:5,prize:reward(100,4,120)},
  {id:'wp',period:'weekly',label:'Leia 100 páginas',metric:'pages',target:100,prize:reward(90,3,110)},
  {id:'ws',period:'weekly',label:'Faça cinco sessões',metric:'sessions',target:5,prize:reward(80,3,100)},
  {id:'wj',period:'weekly',label:'Escreva três entradas no diário',metric:'journals',target:3,prize:reward(65,3,80)},
  {id:'mb',period:'monthly',label:'Conclua três livros',metric:'books',target:3,prize:reward(180,8,220)},
  {id:'mp',period:'monthly',label:'Leia 500 páginas',metric:'pages',target:500,prize:reward(150,7,200)},
  {id:'md',period:'monthly',label:'Leia em 15 dias',metric:'days',target:15,prize:reward(140,6,180)},
  {id:'mw',period:'monthly',label:'Cumpra metas em duas semanas',metric:'weeks',target:2,prize:reward(130,5,160)},
];
export function missionProgress(m:Mission,activity:Activity,day=dayKey()) {
  const [a,b]=periodRange(m.period,day);
  const total=totals(activity.sessions,activity.completions,a,b);
  const inside=(value:string) => value>=a && value<=b && value<=day;
  const qualified=sequence(activity,[],day).qualified;
  const weekly=activity.goals.filter((g) => g.period==='weekly');
  const weeks=new Set<string>();
  if(m.metric==='weeks') {
    for(let cursor=a; cursor<=day && cursor<=b;cursor=shiftDay(cursor,1)) {
      const [first]=periodRange('weekly',cursor);
      if(weekly.some((g) => g.since<=cursor && (!g.archived || g.archived>cursor)
        && totals(activity.sessions,activity.completions,first,cursor)[g.unit]>=g.target)) weeks.add(first);
    }
  }
  const values={minutes:total.minutes,pages:total.pages,books:total.books,bookmarks:activity.bookmarks.filter((x) => inside(dayKey(new Date(x.created)))).length,
    journals:activity.journal.filter((x) => inside(x.day)).length,sessions:total.selected.length,
    days:new Set(total.selected.map((x) => x.day)).size,daily:qualified.includes(day)?1:0,weeks:weeks.size};
  return { ...m,value:values[m.metric],key:'mission:'+m.id+':'+a,until:b };
}
export const achievements = [
  {id:'first',name:'Primeiro capítulo',description:'Registre uma sessão de leitura.',metric:'sessions',target:1,rarity:'Comum',prize:reward(20,0,25)},
  {id:'books',name:'Estante viva',description:'Conclua cinco ciclos de leitura.',metric:'books',target:5,rarity:'Rara',prize:reward(100,8,140)},
  {id:'pages',name:'Virando páginas',description:'Leia 100 páginas em sessões.',metric:'pages',target:100,rarity:'Incomum',prize:reward(60,2,75)},
  {id:'time',name:'Hora da história',description:'Leia durante 60 minutos.',metric:'minutes',target:60,rarity:'Incomum',prize:reward(50,2,70)},
  {id:'streak',name:'Chama literária',description:'Alcance uma sequência de 7 dias.',metric:'streak',target:7,rarity:'Épica',prize:reward(120,10,160)},
  {id:'bookmark',name:'Entre as linhas',description:'Crie cinco marcações.',metric:'bookmarks',target:5,rarity:'Comum',prize:reward(25,1,35)},
  {id:'journal',name:'Tinta e memória',description:'Escreva cinco entradas no diário.',metric:'journal',target:5,rarity:'Incomum',prize:reward(40,2,55)},
  {id:'goal',name:'Pontaria de leitor',description:'Cumpra sua meta diária em três dias.',metric:'goals',target:3,rarity:'Rara',prize:reward(80,5,100)},
  {id:'collector',name:'Colecionador',description:'Adquira cinco itens diferentes.',metric:'items',target:5,rarity:'Lendária',prize:reward(250,18,250)},
  {id:'style',name:'Toque pessoal',description:'Equipe um cosmético ou decore seu cantinho.',metric:'equipped',target:1,rarity:'Comum',prize:reward(20,1,25)},
  {id:'missions',name:'Missão cumprida',description:'Resgate cinco missões.',metric:'missions',target:5,rarity:'Rara',prize:reward(100,6,120)},
] as const;
export const quiz = [
  {id:'q1',difficulty:'Fácil',q:'Quem escreveu Dom Casmurro?',choices:['Machado de Assis','Lima Barreto','José de Alencar'],answer:0,why:'Machado de Assis publicou o romance em 1899.'},
  {id:'q2',difficulty:'Fácil',q:'Qual forma literária costuma ser breve e concentrar-se em poucos acontecimentos?',choices:['Trilogia','Conto','Epopeia'],answer:1,why:'O conto é uma narrativa breve, em geral concentrada em um conflito.'},
  {id:'q3',difficulty:'Média',q:'Como se chama a voz que conta uma história?',choices:['Editora','Prefácio','Narrador'],answer:2,why:'A voz narrativa organiza acontecimentos e pode ou não participar da história.'},
  {id:'q4',difficulty:'Média',q:'Quem escreveu Frankenstein?',choices:['Jane Austen','Mary Shelley','Emily Brontë'],answer:1,why:'Mary Shelley escreveu Frankenstein, publicado pela primeira vez em 1818.'},
  {id:'q5',difficulty:'Difícil',q:'Em qual gênero o romance A Ilha do Tesouro costuma ser classificado?',choices:['Aventura','Poesia lírica','Drama teatral'],answer:0,why:'O romance de Robert Louis Stevenson acompanha uma expedição e uma busca por tesouro.'},
];
export const roomWalls = ['Lavanda','Creme','Rosa','Noite'];
export const roomFloors = ['Madeira','Areia','Ameixa'];
export const weekdayOf = (date:string) => fromDay(date).getDay();
