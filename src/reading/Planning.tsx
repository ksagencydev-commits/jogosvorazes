import { Bell, Clock3 } from 'lucide-react-native';
import { Mascot } from '../components/Mascot';
import { useAppearance } from '../theme/provider';
import { weekdays } from './copy';
import { useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { useRouter } from 'expo-router';
import { Platform, Switch, View } from 'react-native';
import { Button, Card, Label } from '../components/ui';
import { useReading } from './context';
import { dayKey, required, validDay, type Loan, type Reminder, type Wish } from './domain';
import { cancelNotifications, scheduleLoan, scheduleWeekly, testNotification } from './notifications';
import { Action, Choices, Confirm, Empty, ErrorMessage, Field, Grid, modulePath, named, Page, useSave } from './ui';


function numbers(json: string) { return JSON.parse(json) as number[]; }
function ids(json: string) { return JSON.parse(json) as string[]; }

export function Reminders({ edit }: {edit?:string}) {
  const { data,repository } = useReading();
  const { colors } = useAppearance();
  const router=useRouter();
  const save = useSave();
  const [tested,setTested] = useState(false);
  const back=() => router.canGoBack() ? router.back() : router.replace(modulePath('notificacoes'));
  if(edit) {
    const item=data.reminders.find((r) => r.id===edit);
    if(edit!=='new' && !item) return <Page><Empty>Lembrete indisponível.</Empty><Action onPress={back}>Voltar aos lembretes</Action></Page>;
    return <Page title={item?'Editar lembrete':'Novo lembrete'}>
      <ReminderForm key={edit} item={item} onDone={back}/>
    </Page>;
  }
  return <Page>
    <Card style={{backgroundColor:colors.lavender,borderWidth:0,flexDirection:'row',alignItems:'center'}}>
      <View style={{flex:1,minWidth:0,gap:8}}>
        <Bell size={26} color={colors.accent} strokeWidth={2.4}/>
        <Label size={22} weight="heavy">Seu horário de leitura</Label>
        <Label>{data.reminders.filter((r) => r.enabled).length} lembretes ativos</Label>
        <Label size={13}>Reserve um momento para ler no seu ritmo.</Label>
      </View>
      <View style={{width:'38%',maxWidth:155,aspectRatio:1.08}}><Mascot pose="clock"/></View>
    </Card>
    <Button title="Adicionar lembrete" onPress={() => router.push(modulePath('notificacoes',{edit:'new'}))}/>
    {Platform.OS==='web' && <Empty>Os horários ficam salvos aqui. O app mobile entrega os lembretes em segundo plano.</Empty>}
    <ErrorMessage message={save.error}/>
    {!data.reminders.length && <Empty>Escolha os dias e horários que combinam com sua rotina.</Empty>}
    {data.reminders.map((r) => <Card key={r.id}>
      <Grid><View style={{width:44,height:44,borderRadius:15,backgroundColor:colors.cream,alignItems:'center',justifyContent:'center'}}>
        <Clock3 color={colors.accent} size={23}/></View>
        <View style={{flex:1,minWidth:90}}><Label size={24} weight="heavy">{r.time}</Label><Label weight="bold">{r.title}</Label></View>
        <Switch accessibilityLabel={`Ativar ${r.title}`} value={!!r.enabled} disabled={save.busy} onValueChange={() =>
          void save.run(() => persistReminder({...r,enabled:1-r.enabled},r,repository.saveReminder))}/>
      </Grid>
      <Label size={14}>{numbers(r.weekdays).map((day) => weekdays[day-1]).join(' · ')}</Label>
      <Grid><Action onPress={() => router.push(modulePath('notificacoes',{edit:r.id}))}>Editar</Action>
        <Confirm label="Excluir lembrete" message="Remover este horário e cancelar suas notificações?"
          onConfirm={() => void save.run(async () => { await cancelNotifications(ids(r.scheduled)); await repository.deleteReminder(r.id); })}/></Grid>
    </Card>)}
    <Card><Label weight="heavy">Verificar notificações</Label>
      <Action disabled={save.busy} onPress={() => {setTested(false); void save.run(testNotification,() => setTested(true));}}>Testar notificação</Action>
      {tested && <Label weight="bold">Notificação de teste enviada.</Label>}
    </Card>
  </Page>;
}

async function persistReminder(next: Reminder, prior: Reminder | undefined, save: (next: Reminder) => Promise<void>) {
  const title = required(next.title,'o título');
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(next.time)) throw new Error('Informe um horário válido no formato HH:MM.');
  const days = numbers(next.weekdays);
  if (!days.length) throw new Error('Selecione pelo menos um dia da semana.');
  const scheduled = next.enabled ? await scheduleWeekly(title,next.time,days) : [];
  try {
    await save({ ...next,title,scheduled:JSON.stringify(scheduled) });
  } catch (error) {
    await cancelNotifications(scheduled);
    throw error;
  }
  if (prior) await cancelNotifications(ids(prior.scheduled));
}

function ReminderForm({ item,onDone }: { item?: Reminder; onDone: () => void }) {
  const { repository } = useReading();
  const save = useSave();
  const [title,setTitle] = useState(item?.title ?? 'Hora de ler');
  const [time,setTime] = useState(item?.time ?? '19:00');
  const [days,setDays] = useState(item ? numbers(item.weekdays) : [1,2,3,4,5,6,7]);
  const [enabled,setEnabled] = useState(item?.enabled !== 0);
  function adjust(index:number, step:number) {
    const parts=time.split(':').map((n) => Number(n) || 0);
    const limit=index===0?24:60;
    parts[index]=((parts[index] ?? 0)+step+limit)%limit;
    setTime([parts[0] ?? 0,parts[1] ?? 0].map((n) => String(n).padStart(2,'0')).join(':'));
  }
  return <Card>
    <Field label="Título do lembrete" value={title} onChangeText={setTitle} />
    <Field label="Horário (HH:MM)" value={time} onChangeText={setTime} />
    <Grid><Action onPress={() => adjust(0,-1)}>− 1 hora</Action><Action onPress={() => adjust(0,1)}>+ 1 hora</Action>
      <Action onPress={() => adjust(1,-5)}>− 5 min</Action><Action onPress={() => adjust(1,5)}>+ 5 min</Action></Grid>
    <Label weight="heavy">Dias da semana</Label>
    <Choices options={weekdays.map((label,index) => [String(index+1),label] as const)} values={days.map(String)}
      onPick={(key) => setDays((old) => old.includes(Number(key)) ? old.filter((d) => d!==Number(key)) : [...old,Number(key)].sort())} />
    <Grid><Switch accessibilityLabel="Ativar lembrete" value={enabled} onValueChange={setEnabled}/><Label>Ativar lembrete</Label></Grid>
    <ErrorMessage message={save.error} />
    <Button title="Salvar lembrete" busy={save.busy} onPress={() => void save.run(() => persistReminder({
      id:item?.id ?? randomUUID(),title,time,weekdays:JSON.stringify(days),enabled:Number(enabled),scheduled:'[]',
    },item,repository.saveReminder),onDone)} />
    <Action onPress={onDone}>Cancelar</Action>
  </Card>;
}

const priorities = [['1','Alta'],['2','Média'],['3','Baixa']] as const;
export function Wishlist() {
  const { data,repository } = useReading();
  const save = useSave();
  const router = useRouter();
  const [editing,setEditing] = useState<string|null>(null);
  const [category,setCategory] = useState('');
  const list = data.wishes.filter((w) => !category || w.category===category);
  return <Page title="Lista de desejos">
    <Button title="Adicionar desejo" onPress={() => setEditing('new')} />
    {editing && <WishForm key={editing} item={data.wishes.find((w) => w.id===editing)} onDone={() => setEditing(null)} />}
    <Choices options={[['','Todas as categorias'],...named([...new Set(data.wishes.map((w) => w.category).filter(Boolean))])]}
      values={[category]} onPick={setCategory} />
    <ErrorMessage message={save.error} />
    {!list.length && <Empty>Nenhum livro desejado nesta categoria.</Empty>}
    {list.map((w) => <Card key={w.id}><Label size={19} weight="heavy">{w.title}</Label>
      <Label>{w.author} · {w.category || 'Sem categoria'} · Prioridade {priorities[w.priority-1][1].toLowerCase()}{w.acquired ? ' · Adquirido' : ''}</Label>
      <Grid><Action onPress={() => setEditing(w.id)}>Editar</Action>
        <Action disabled={save.busy} onPress={() => void save.run(() => repository.saveWish({...w,acquired:1-w.acquired},w.id))}>
          {w.acquired ? 'Marcar como desejado' : 'Marcar como adquirido'}
        </Action>
        <Action onPress={() => router.push(modulePath('adicionar-livro',{ wish:w.id }))}>Mover para biblioteca</Action>
        <Confirm label="Excluir desejo" message="Remover este livro da lista de desejos?" onConfirm={() => void save.run(() => repository.deleteWish(w.id))} /></Grid>
    </Card>)}
  </Page>;
}
function WishForm({ item,onDone }: { item?: Wish; onDone: () => void }) {
  const { repository } = useReading();
  const save = useSave();
  const [title,setTitle] = useState(item?.title ?? '');
  const [author,setAuthor] = useState(item?.author ?? '');
  const [category,setCategory] = useState(item?.category ?? '');
  const [priority,setPriority] = useState(String(item?.priority ?? 2));
  return <Card>
    <Field label="Título desejado" value={title} onChangeText={setTitle} />
    <Field label="Autor" value={author} onChangeText={setAuthor} />
    <Field label="Categoria" value={category} onChangeText={setCategory} />
    <Label weight="bold">Prioridade</Label><Choices options={priorities} values={[priority]} onPick={setPriority} />
    <ErrorMessage message={save.error} />
    <Button title="Salvar desejo" busy={save.busy} onPress={() => void save.run(
      () => repository.saveWish({ title,author,category,priority:Number(priority),acquired:item?.acquired ?? 0 },item?.id),onDone)} />
    <Action onPress={onDone}>Fechar</Action>
  </Card>;
}

export function Loans() {
  const { data,repository } = useReading();
  const save = useSave();
  const [editing,setEditing] = useState<string|null>(null);
  return <Page title="Empréstimos">
    <Button title="Registrar empréstimo" disabled={!data.books.length} onPress={() => setEditing('new')} />
    {!data.books.length && <Empty>Cadastre um livro para registrar um empréstimo.</Empty>}
    {editing && <LoanForm key={editing} item={data.loans.find((item) => item.id===editing)} onDone={() => setEditing(null)} />}
    <ErrorMessage message={save.error} />
    {!data.loans.length && <Empty>Seu histórico de empréstimos aparece aqui.</Empty>}
    {data.loans.map((item) => <Card key={item.id}>
      <Label size={19} weight="heavy">{data.books.find((b) => b.id===item.book)?.title}</Label>
      <Label>Emprestado a {item.person} em {item.lent} · Previsto para {item.due}</Label>
      <Label>{item.returned ? `Devolvido em ${item.returned}` : item.notification ? 'Lembrete ativo para 09:00' : 'Em aberto'}</Label>
      {!item.returned && <Grid><Action onPress={() => setEditing(item.id)}>Editar</Action>
        <Action disabled={save.busy} onPress={() => void save.run(async () => {
          await repository.saveLoan({ ...item,returned:dayKey(),notification:null });
          if (item.notification) await cancelNotifications([item.notification]);
        })}>Marcar como devolvido</Action></Grid>}
    </Card>)}
  </Page>;
}
function LoanForm({ item,onDone }: { item?: Loan; onDone: () => void }) {
  const { data,repository } = useReading();
  const save = useSave();
  const [book,setBook] = useState(item?.book ?? data.books[0]?.id ?? '');
  const [person,setPerson] = useState(item?.person ?? '');
  const [lent,setLent] = useState(item?.lent ?? dayKey());
  const [due,setDue] = useState(item?.due ?? '');
  const [remind,setRemind] = useState(!!item?.notification);
  return <Card>
    <Label weight="bold">Livro emprestado</Label>
    <Choices options={data.books.map((b) => [b.id,b.title] as const)} values={[book]} onPick={setBook} />
    <Field label="Nome da pessoa" value={person} onChangeText={setPerson} />
    <Field label="Data do empréstimo (AAAA-MM-DD)" value={lent} onChangeText={setLent} />
    <Field label="Previsão de devolução (AAAA-MM-DD)" value={due} onChangeText={setDue} />
    {Platform.OS === 'web' ? <Label>Agende lembretes de devolução no app mobile.</Label> :
      <Choices options={named(['Lembrete no dia da devolução'])} values={remind ? ['Lembrete no dia da devolução'] : []} onPick={() => setRemind((v) => !v)} />}
    <ErrorMessage message={save.error} />
    <Button title="Salvar empréstimo" busy={save.busy} onPress={() => void save.run(async () => {
      if (!validDay(lent) || !validDay(due) || due<lent) throw new Error('Informe as duas datas válidas e uma previsão igual ou posterior ao empréstimo.');
      const id = item?.id ?? randomUUID();
      const notification = remind ? await scheduleLoan('Devolução de ' + (data.books.find((b) => b.id===book)?.title ?? 'livro'),due) : null;
      try { await repository.saveLoan({ id,book,person,lent,due,returned:null,notification }); }
      catch (error) { if (notification) await cancelNotifications([notification]); throw error; }
      if (item?.notification) await cancelNotifications([item.notification]);
    },onDone)} />
    <Action onPress={onDone}>Fechar</Action>
  </Card>;
}
