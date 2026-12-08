import { LocalImage } from '../reading/LocalImage';
import { useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { FlatList, Modal, Pressable, ScrollView, View } from 'react-native';
import Animated, { FadeIn, ZoomIn, useReducedMotion } from 'react-native-reanimated';
import { Mascot } from '../components/Mascot';
import { Button, Card, Label, Progress } from '../components/ui';
import { useReading } from '../reading/context';
import { dayKey, percent, periodRange, totals } from '../reading/domain';
import { Action, Choices, Confirm, Empty, ErrorMessage, Grid, ModuleLink, Page, modulePath, named, useSave } from '../reading/ui';
import { useAppearance } from '../theme/provider';
import { ChestArt, ItemArt, Jewel } from './Art';
import { achievements, chestNames, findItem, items, levelInfo, missionProgress, missions, quiz, roomFloors, roomWalls, sequence, type Item, type Reward } from './catalog';

const rarity = ['Comum','Incomum','Rara','Épica','Lendária'];
const categories = [...new Set(items.map((item) => item.category))];

export function RewardLine({ amount, sign = false, balances = false }: {amount:Reward;sign?:boolean;balances?:boolean}) {
  return <Grid>{(['gold','gems','xp'] as const).filter((key) => balances ? key!=='xp' : amount[key]!==0).map((key) =>
    <View key={key} style={{flexDirection:'row',alignItems:'center',gap:4}}>
      <Jewel kind={key} size={21}/><Label weight="heavy">{sign && amount[key]>0 ? '+' : ''}{amount[key].toLocaleString('pt-BR')}{key==='xp' ? ' XP' : ''}</Label>
    </View>)}</Grid>;
}

export function GameHero({ title, copy, illustration='mascot' }: {title:string;copy?:string;illustration?:'mascot'|'chest'|'medal'}) {
  const {colors}=useAppearance();
  const reduce=useReducedMotion();
  return <Card style={{backgroundColor:colors.lavender,borderWidth:0,minHeight:136,flexDirection:'row',alignItems:'center',overflow:'hidden'}}>
    <View style={{flex:1,minWidth:0,gap:6}}><Label size={27} weight="heavy">{title}</Label>{copy && <Label style={{color:colors.muted}}>{copy}</Label>}</View>
    <Animated.View entering={reduce ? undefined : ZoomIn.duration(300)} style={{width:'36%',maxWidth:145,minWidth:78,aspectRatio:1.08,alignItems:'center',justifyContent:'center'}}>
      {illustration==='chest' ? <ChestArt/> : illustration==='medal' ? <Jewel kind="medal" size={70} /> : <Mascot pose="cheer" />}
    </Animated.View>
  </Card>;
}

export function WalletScreen() {
  const {data}=useReading();
  const {wallet,transactions,chests}=data.game;
  const sum=(key:'gold'|'gems',positive:boolean) => transactions.reduce((n,x) => n+(positive ? Math.max(0,x[key]) : Math.max(0,-x[key])),0);
  const {colors}=useAppearance();
  return <View style={{flex:1,backgroundColor:colors.canvas}}>
    <FlatList data={transactions} keyExtractor={(row) => row.id}
      contentContainerStyle={{width:'100%',maxWidth:760,alignSelf:'center',padding:14,gap:12}}
      ListHeaderComponent={<View style={{gap:12}}>
        <GameHero title="Sua carteira" copy="Ouro e gemas são usados na loja. XP acompanha sua evolução." illustration="chest"/>
        <Grid>{(['gold','gems'] as const).map((key) => <View key={key} style={{flexGrow:1,flexBasis:120}}><Card>
          <Jewel kind={key} size={34}/><Label size={24} weight="heavy">{wallet[key].toLocaleString('pt-BR')}</Label>
          <Label weight="bold">{key==='gold'?'Ouro':'Gemas'}</Label><Label size={13}>{sum(key,true)} ganhos · {sum(key,false)} gastos</Label>
        </Card></View>)}</Grid>
        <Grid><ModuleLink id="loja" label="Abrir loja"/><ModuleLink id="baus" label={`Baús por abrir (${chests.filter((x) => !x.opened).length})`}/>
          <ModuleLink id="missoes" label="Resgatar missões"/></Grid>
        <Label size={20} weight="heavy">Histórico de transações</Label>
      </View>}
      ListEmptyComponent={<Empty>Você ainda não recebeu recompensas. Registre uma leitura ou tente uma missão.</Empty>}
      ItemSeparatorComponent={() => <View style={{height:10}}/>}
      renderItem={({item}) => <Card><Label weight="heavy">{item.reason}</Label>
        <Label size={12}>{new Date(item.created).toLocaleDateString('pt-BR')}</Label><RewardLine amount={item} sign/></Card>}
    />
  </View>;
}

export function Levels() {
  const {data}=useReading();
  const {xp}=data.game.wallet;
  const info=levelInfo(xp);
  return <Page>
    <GameHero title={`Nível ${info.level}`} copy={info.title} illustration="medal" />
    <Card><RewardLine amount={{gold:0,gems:0,xp}}/><Label weight="bold">{xp} de {info.next} XP · {info.next-xp} para o próximo nível</Label>
      <Progress value={percent(xp-info.base,info.next-info.base)} label="Progresso do nível"/></Card>
    {Array.from({length:Math.max(8,info.level+1)},(_,index) => {
      const n=index+1, threshold=100*n*(n-1);
      return <Card key={n}><Grid><Jewel kind="medal" size={30}/><Label weight="heavy">Nível {n} · {levelInfo(threshold).title}</Label></Grid>
        <Label>{threshold} XP · {n<=info.level?'Alcançado':'A caminho'}</Label></Card>;
    })}
  </Page>;
}

function achievementInfo(data:ReturnType<typeof useReading>['data']) {
  const summary=totals(data.sessions,eligibleCompletions(data));
  const seq=sequence(data,data.game.protections);
  return {sessions:summary.selected.length,books:summary.books,pages:summary.pages,minutes:summary.minutes,streak:seq.best,
    bookmarks:data.bookmarks.length,journal:data.journal.length,goals:seq.qualified.length,items:data.game.inventory.length,
    equipped:data.game.equipped.length+data.game.covers.length,missions:data.game.transactions.filter((x) => x.id.startsWith('mission:')).length};
}
export function Achievements() {
  const {data,repository}=useReading();
  const save=useSave();
  const info=achievementInfo(data);
  return <Page><GameHero title="Conquistas" copy={`${data.game.achievements.length} de ${achievements.length} medalhas conquistadas`} illustration="medal"/>
    <ErrorMessage message={save.error}/>
    {achievements.map((achievement) => {
      const state=data.game.achievements.find((x) => x.id===achievement.id);
      return <Card key={achievement.id} style={{opacity:state?1:.76}}>
        <Grid><Jewel kind="medal" size={39}/><View style={{flex:1,minWidth:90}}><Label weight="heavy" size={18}>{achievement.name}</Label>
          <Label size={13}>{achievement.rarity} · {state?'Desbloqueada':'Bloqueada'}</Label></View></Grid>
        <Label>{achievement.description}</Label><Progress value={state?100:percent(info[achievement.metric],achievement.target)} label={achievement.name}/>
        <Label size={13}>{state ? new Date(state.unlocked).toLocaleDateString('pt-BR') : `${Math.min(info[achievement.metric],achievement.target)} / ${achievement.target}`}</Label>
        <RewardLine amount={achievement.prize}/>
        {state && <Action disabled={save.busy} onPress={() => void save.run(() => repository.game.feature(achievement.id))}>
          {state.featured?'Remover destaque do perfil':'Exibir no perfil'}</Action>}
      </Card>;
    })}
  </Page>;
}

export function Missions({ challenge=false }: {challenge?:boolean}) {
  const {data,repository}=useReading();
  const save=useSave();
  const [group,setGroup]=useState<'daily'|'weekly'|'monthly'>('daily');
  const labels={daily:'Diárias',weekly:'Semanais',monthly:'Mensais'};
  const today=dayKey();
  const [a,b]=periodRange('monthly',today);
  const sum=totals(data.sessions,eligibleCompletions(data),a,b);
  const hasClaimed=data.game.transactions.some((x) => x.id==='challenge:'+a);
  const list=missions.filter((m) => m.period===group).map((m) => missionProgress(m,{...data,completions:eligibleCompletions(data)}));
  return <Page>
    <GameHero title={challenge?'Desafio literário':'Missões de leitura'} copy={challenge?'Um objetivo para o mês inteiro.':'Leia, registre descobertas e resgate recompensas.'} illustration="chest"/>
    <ErrorMessage message={save.error}/>
    {!challenge && <>
      <Choices options={ [['daily',labels.daily],['weekly',labels.weekly],['monthly',labels.monthly]] } values={[group]} onPick={(value) => setGroup(value)}/>
      {list.map((m) => {
        const claimed=data.game.transactions.some((x) => x.id===m.key);
        return <Card key={m.id}><Grid><Jewel size={28} kind={claimed?'medal':'xp'}/><Label size={17} weight="heavy" style={{flex:1}}>{m.label}</Label></Grid>
          <Progress value={percent(m.value,m.target)} label={m.label}/><Label size={13}>{Math.min(m.value,m.target)} / {m.target} · até {m.until.split('-').reverse().join('/')}</Label>
          <RewardLine amount={m.prize}/>
          {claimed ? <Label weight="bold">Recompensa resgatada</Label> : m.value>=m.target ?
            <Button title="Resgatar" busy={save.busy} onPress={() => void save.run(() => repository.game.claimMission(m.id))}/> :
            <Label size={13}>Em andamento</Label>}</Card>;
      })}
      <Grid><ModuleLink id="desafios" label="Desafio mensal"/><ModuleLink id="conquistas" label="Conquistas"/></Grid>
    </>}
    {challenge && <Card><Label size={20} weight="heavy">Maratona do mês</Label><Label>Conclua três leituras e registre 500 páginas em sessões.</Label>
      <Label>{sum.books}/3 livros · {sum.pages}/500 páginas</Label><RewardLine amount={{gold:750,gems:50,xp:800}}/>
      {hasClaimed ? <Label>Recompensa resgatada</Label> : <Button title="Resgatar desafio" disabled={sum.books<3||sum.pages<500} busy={save.busy}
        onPress={() => void save.run(() => repository.game.claimChallenge())}/>}</Card>}
  </Page>;
}

function eligibleCompletions(data:ReturnType<typeof useReading>['data']) {
  return data.completions.filter((c) => data.sessions.some((s) => s.book===c.book&&s.cycle===c.cycle&&s.day===c.day
    && s.elapsed>0 && (s.final ?? s.initial)>s.initial && (s.final ?? 0)>=(data.books.find((b) => b.id===s.book)?.pages ?? Infinity)));
}
export function Chests() {
  const {data,repository}=useReading();
  const save=useSave();
  const reduced=useReducedMotion();
  const [opening,setOpening]=useState('');
  return <Page><GameHero title="Baús de recompensas" copy="Baús chegam com marcos, missões e desafios." illustration="chest"/>
    <ErrorMessage message={save.error}/>
    {!data.game.chests.length && <Empty>Seus próximos baús aparecerão aqui.</Empty>}
    {data.game.chests.map((item) => <Card key={item.id}>
      <Animated.View key={String(!!item.opened)} entering={!reduced && opening===item.id ? ZoomIn.duration(380) : undefined}
        style={{alignSelf:'center',width:132,height:103}}><ChestArt open={!!item.opened}
          tint={{common:'#9162B6',rare:'#3586BC',epic:'#A14CC5',legendary:'#AD6B27'}[item.kind]}/></Animated.View>
      <Label size={19} weight="heavy">{chestNames[item.kind]}</Label>
      {item.opened ? <><Label>Baú aberto</Label><RewardLine amount={item} sign/></> :
        <Button title="Abrir baú" busy={save.busy} onPress={() => void save.run(() => repository.game.openChest(item.id),() => setOpening(item.id))}/>}
    </Card>)}
  </Page>;
}

export function Shop({ inventory=false }: {inventory?:boolean}) {
  const {data}=useReading();
  const [category,setCategory]=useState('Todos');
  const [filter,setFilter]=useState('Todas');
  const [selected,setSelected]=useState<string|null>(null);
  const picked=selected ? findItem(selected) : undefined;
  const list=items.filter((item) => (category==='Todos' || category===item.category || (category==='Destaques' && ['botanical','celestial','glasses','plant'].includes(item.id))) && (filter==='Todas' || filter===item.rarity)
    && (!inventory || data.game.inventory.some((x) => x.item===item.id)));
  return <Page>
    <GameHero title={inventory?'Inventário':'Loja do Letrinho'} copy={inventory?'Escolha o que usar na sua jornada.':'Personalize suas leituras com o que você conquistou.'} illustration="chest"/>
    <Card><RewardLine amount={{...data.game.wallet,xp:0}} balances/><Grid>
      <ModuleLink id={inventory?'loja':'inventario'} label={inventory?'Voltar à loja':'Abrir inventário'}/>
      <ModuleLink id="carteira" label="Carteira"/></Grid></Card>
    {picked && <ItemModal key={picked.id} item={picked} onClose={() => setSelected(null)}/>}
    <Choices options={named(inventory?['Todos',...categories]:['Todos','Destaques',...categories])} values={[category]} onPick={setCategory}/>
    {inventory && <Choices options={named(['Todas',...rarity])} values={[filter]} onPick={setFilter}/>}
    {!list.length && <Empty>{inventory?'Você ainda não tem itens nesta seleção.':'Nenhum item nesta categoria.'}</Empty>}
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
      {list.map((item) => <View key={item.id} style={{flexGrow:1,flexBasis:'46%'}}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Ver ${item.name}`} onPress={() => setSelected(item.id)}>
          <Card><View style={{backgroundColor:item.color+'44',height:98,borderRadius:15}}><ItemArt item={item}/></View>
            <Label weight="heavy">{item.name}</Label><Label size={12}>{item.rarity}</Label>
            {data.game.inventory.some((x) => x.item===item.id) ? <Label size={13} weight="bold">No inventário</Label> :
              <RewardLine amount={{gold:item.currency==='gold'?item.price:0,gems:item.currency==='gems'?item.price:0,xp:0}}/>}
          </Card>
        </Pressable>
      </View>)}
    </View>
  </Page>;
}

function ItemModal({item,onClose}: {item:Item;onClose:()=>void}) {
  const reduced=useReducedMotion();
  return <Modal visible transparent onRequestClose={onClose} animationType={reduced?'none':'fade'}>
    <View style={{flex:1,backgroundColor:'#261936CC'}}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,justifyContent:'center',padding:14}}>
        <View style={{width:'100%',maxWidth:470,alignSelf:'center'}}><ItemDetails item={item} onClose={onClose}/></View>
      </ScrollView>
    </View>
  </Modal>;
}

function ItemDetails({item,onClose}: {item:Item;onClose:()=>void}) {
  const {data,repository}=useReading();
  const save=useSave();
  const [book,setBook]=useState('');
  const [feedback,setFeedback]=useState('');
  const [confirming,setConfirming]=useState(false);
  const reduced=useReducedMotion();
  const game=data.game;
  const amount=game.inventory.find((x) => x.item===item.id)?.quantity ?? 0;
  const equipped=game.equipped.some((x) => x.item===item.id) || game.covers.some((x) => x.item===item.id && x.book===book);
  return <Card>
    <Grid><View style={{width:93,height:82}}><ItemArt item={item}/></View><View style={{flex:1,minWidth:110}}>
      <Label size={21} weight="heavy">{item.name}</Label><Label>{item.rarity} · {item.category}</Label></View></Grid>
    <Label>{item.detail}</Label>
    <RewardLine amount={{gold:item.currency==='gold'?item.price:0,gems:item.currency==='gems'?item.price:0,xp:0}}/>
    {(amount===0 || item.slot==='consumable') && (confirming ? <>
      <Label>{`Usar ${item.price} ${item.currency==='gold'?'de ouro':'gemas'} para adquirir este item?`}</Label>
      <Grid><Action disabled={save.busy} onPress={() => void save.run(() => repository.game.buy(item.id,randomUUID()),() => {
        setFeedback('Item adquirido!'); setConfirming(false);
      })}>Confirmar</Action><Action onPress={() => setConfirming(false)}>Cancelar</Action></Grid>
    </> : <Action disabled={save.busy} onPress={() => setConfirming(true)}>{amount?'Comprar outra proteção':'Comprar'}</Action>)}
    {amount>0 && item.slot==='cover' && <Choices options={data.books.map((x) => [x.id,x.title] as const)} values={[book]} onPick={setBook}/>}
    {amount>0 && item.slot!=='consumable' && <Button title={equipped?'Desequipar':'Equipar'} disabled={item.slot==='cover'&&!book} busy={save.busy}
      onPress={() => void save.run(() => repository.game.equip(item.id,undefined,book),() => setFeedback(equipped?'Item removido.':'Item equipado!'))}/>}
    {amount>0 && item.slot==='consumable' && <Action disabled={save.busy} onPress={() => void save.run(() => repository.game.useProtection(),() => setFeedback('Sequência protegida!'))}>
      Usar proteção ({amount})</Action>}
    {feedback && <Animated.View entering={reduced?undefined:FadeIn}><Label weight="heavy">{feedback}</Label></Animated.View>}
    <ErrorMessage message={save.error}/><Action onPress={onClose}>Fechar detalhes</Action>
  </Card>;
}

export function MyMascot() {
  const {data}=useReading();
  const [chosen,setChosen]=useState<string|null>(null);
  const item=chosen ? findItem(chosen):undefined;
  const outfit=data.game.inventory.map((x) => findItem(x.item)).filter((x) => x && ['Acessórios','Roupas'].includes(x.category));
  return <Page><GameHero title="Meu Letrinho" copy="As escolhas aparecem no seu painel e nas sessões."/>
    <Card><View style={{width:'100%',height:210,maxWidth:320,alignSelf:'center'}}><Mascot pose="cheer"/></View></Card>
    {item && <ItemModal key={item.id} item={item} onClose={() => setChosen(null)}/>}
    {!outfit.length && <Empty>Visite a loja para adquirir acessórios e roupas.</Empty>}
    <Grid>{outfit.map((entry) => entry && <Action key={entry.id} onPress={() => setChosen(entry.id)}>{entry.name}</Action>)}
      <ModuleLink id="loja" label="Visitar loja"/></Grid>
  </Page>;
}

const roomSlots=[['room:side','Ao lado da mesa'],['room:window','Junto à janela'],['room:center','No tapete'],['room:wall','Junto à parede']] as const;
const spots:Record<string,{left:number;top:number}> = {
  'room:side':{left:13,top:57},'room:window':{left:63,top:42},'room:center':{left:40,top:62},'room:wall':{left:17,top:20},
  'room:plant':{left:70,top:58},'room:lamp':{left:57,top:49},'room:chair':{left:32,top:47},'room:shelf':{left:11,top:24},
};
export function Room() {
  const {data,repository}=useReading();
  const save=useSave();
  const [picked,setPicked]=useState('');
  const [slot,setSlot]=useState<string>(roomSlots[0][0]);
  const {room,equipped,inventory}=data.game;
  const wall:Record<string,string>={Lavanda:'#E1CCEE',Creme:'#FAE8CF',Rosa:'#F2C8DC',Noite:'#64517E'};
  const floor:Record<string,string>={Madeira:'#BA826F',Areia:'#D3AF78',Ameixa:'#7D526F'};
  const decorations=inventory.map((x) => findItem(x.item)).filter((x) => x?.category==='Decoração');
  return <Page><GameHero title="Meu cantinho literário" copy="Escolha as cores e acomode suas decorações."/>
    <Card style={{padding:0,overflow:'hidden'}}>
      <View style={{aspectRatio:1.55,backgroundColor:wall[room.wall],overflow:'hidden'}}>
        <View style={{position:'absolute',bottom:0,height:'33%',width:'100%',backgroundColor:floor[room.floor]}}/>
        <View style={{position:'absolute',left:'60%',top:'15%',width:'25%',height:'36%',backgroundColor:'#ACDEF0',borderWidth:5,borderColor:'#FDF1DD',borderTopLeftRadius:30,borderTopRightRadius:30}}>
          <View style={{width:'100%',height:'52%',borderBottomWidth:3,borderColor:'#FDF1DD'}}/></View>
        <View style={{position:'absolute',left:'13%',top:'21%',width:'24%',height:'25%',backgroundColor:'#AC7D64',borderRadius:7,borderWidth:4,borderColor:'#896049',flexDirection:'row',alignItems:'flex-end',padding:4,gap:3}}>
          {data.books.filter((b) => b.status==='finished').slice(0,8).map((book,i) => <View key={book.id} style={{width:'9%',height:'70%',borderRadius:2,backgroundColor:['#F3CA72','#BA76CB','#83BEA4'][i%3]}}/>)}</View>
        <View style={{position:'absolute',left:'39%',top:'73%',width:'42%',height:'19%',backgroundColor:'#E7ABD3',borderRadius:40}}/>
        <View style={{position:'absolute',left:'13%',top:'65%',width:'22%',height:'5%',backgroundColor:'#895B58',borderRadius:4}}/>
        {equipped.filter((entry) => entry.slot.startsWith('room:')).map((entry) => {
          const item=findItem(entry.item), spot=spots[entry.slot];
          if(!item || !spot) return null;
          return <View key={entry.slot} style={{position:'absolute',left:`${spot.left}%`,top:`${spot.top}%`,width:'26%',height:'36%'}}><ItemArt item={item}/></View>;
        })}
      </View>
    </Card>
    <Card><Label weight="heavy">Parede</Label><Choices options={named(roomWalls)} values={[room.wall]} onPick={(value) => void save.run(() => repository.game.room(value,room.floor))}/>
      <Label weight="heavy">Piso</Label><Choices options={named(roomFloors)} values={[room.floor]} onPick={(value) => void save.run(() => repository.game.room(room.wall,value))}/>
      <Label weight="heavy">Posicionar ou mover</Label>
      <Choices options={decorations.flatMap((x) => x ? [[x.id,x.name] as const] : [])} values={[picked]} onPick={setPicked}/>
      {picked && <><Choices options={roomSlots} values={[slot]} onPick={setSlot}/>
        <Button title="Salvar posição" busy={save.busy} onPress={() => void save.run(() => repository.game.equip(picked,slot))}/>
        {equipped.some((x) => x.item===picked) && <Action onPress={() => {
          const current=equipped.find((x) => x.item===picked);
          if(current) void save.run(() => repository.game.equip(picked,current.slot));
        }}>Retirar decoração</Action>}</>}
      {!decorations.length && <Label>Adquira decorações na loja para colocá-las aqui.</Label>}
      <Confirm label="Restaurar cantinho" message="Voltar às cores iniciais e guardar as decorações no inventário?"
        onConfirm={() => void save.run(() => repository.game.room('Lavanda','Madeira',true))}/>
      <ErrorMessage message={save.error}/>
    </Card>
    <ModuleLink id="loja" label="Visitar loja"/>
  </Page>;
}

export function Quiz() {
  const {data,repository}=useReading();
  const save=useSave();
  const [index,setIndex]=useState(0);
  const question=quiz[index];
  const today=dayKey();
  const attempts=data.game.attempts.filter((a) => a.day===today);
  const answer=attempts.find((a) => a.question===question.id);
  return <Page><GameHero title="Quiz literário" copy={`${attempts.filter((a) => a.correct).length} acertos em ${attempts.length} respostas hoje`}/>
    <Card><Label size={13} weight="heavy">{question.difficulty} · {index+1} de {quiz.length}</Label>
      <Label size={20} weight="heavy">{question.q}</Label>
      {question.choices.map((choice,n) => <Action key={choice} disabled={!!answer || save.busy}
        onPress={() => void save.run(() => repository.game.answer(question.id,n))}>{choice}</Action>)}
      {answer && <><Label weight="heavy">{answer.correct?'Resposta correta!':`Resposta: ${question.choices[question.answer]}`}</Label><Label>{question.why}</Label></>}
      <Label size={12}>Até três respostas corretas rendem recompensas por dia.</Label><ErrorMessage message={save.error}/>
      <Grid><Action onPress={() => setIndex((index+quiz.length-1)%quiz.length)}>Anterior</Action>
        <Action onPress={() => setIndex((index+1)%quiz.length)}>Próxima pergunta</Action></Grid>
    </Card></Page>;
}

export function ProfileExtras() {
  const {data}=useReading();
  const router=useRouter();
  const {colors}=useAppearance();
  const game=data.game;
  const info=levelInfo(game.wallet.xp);
  const frame=findItem(game.equipped.find((x) => x.slot==='frame')?.item ?? '');
  const avatar=game.equipped.some((x) => x.slot==='avatar');
  const featured=game.achievements.filter((x) => x.featured);
  return <>
    <Card style={{backgroundColor:colors.lavender}}>
      <Grid><View style={{width:72,height:72,borderRadius:36,borderWidth:4,borderColor:frame?.color ?? '#BE8FDE',overflow:'hidden',alignItems:'center',justifyContent:'center'}}>
        {avatar ? <Jewel kind="gold" size={43}/> : data.profile?.photo ?
          <LocalImage uri={data.profile.photo} style={{width:64,height:64}}/> : <Mascot pose="cheer"/>}
      </View><View style={{flex:1,minWidth:100}}><Label size={19} weight="heavy">Nível {info.level}</Label><Label>{info.title}</Label></View></Grid>
      <Progress label="Nível de experiência" value={percent(game.wallet.xp-info.base,info.next-info.base)}/>
      <Action onPress={() => router.push(modulePath('niveis'))}>{game.wallet.xp} / {info.next} XP</Action>
    </Card>
    <Card><Grid><Jewel kind="medal" size={27}/><Label weight="heavy" size={18}>Conquistas em destaque</Label></Grid>
      {featured.map((x) => <Label key={x.id}>{achievements.find((a) => a.id===x.id)?.name}</Label>)}
      {!featured.length && <Label>Escolha suas medalhas favoritas para exibir aqui.</Label>}
      <ModuleLink id="conquistas" label="Ver conquistas"/>
    </Card>
    <Card><Label weight="heavy" size={18}>Leituras favoritas</Label>
      {data.books.filter((b) => b.favorite).map((b) => <Action key={b.id} onPress={() => router.push({pathname:'/livro/[id]',params:{id:b.id}})}>{b.title}</Action>)}
      {!data.books.some((b) => b.favorite) && <Label>Você pode favoritar livros na biblioteca.</Label>}
    </Card>
    <Grid><ModuleLink id="loja" label="Loja"/><ModuleLink id="inventario" label="Inventário"/><ModuleLink id="mascote" label="Meu Letrinho"/>
      <ModuleLink id="cantinho" label="Cantinho literário"/><ModuleLink id="quiz" label="Quiz literário"/></Grid>
  </>;
}
