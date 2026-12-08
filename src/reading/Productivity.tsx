import { Jewel } from '../game/Art';
import { milestones, sequence } from '../game/catalog';
import { weekdays } from './copy';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { Mascot } from '../components/Mascot';
import { Button, Card, CircularProgress, Label, Progress } from '../components/ui';
import { useAppearance } from '../theme/provider';
import { useReading } from './context';
import { dayKey, fromDay, goalValue, percent, periodRange, periods, shiftDay, totals, units, whole, type Goal, type Session } from './domain';
import { Action, Choices, Empty, ErrorMessage, Field, Grid, ModuleLink, Page, pairs, useSave } from './ui';

function showDate(day: string) {
  return fromDay(day).toLocaleDateString('pt-BR');
}

export function Goals() {
  const { data } = useReading();
  const [editing,setEditing] = useState<string|null>(null);
  return <Page title="Metas de leitura">
    <Button title="Criar meta" onPress={() => setEditing('new')} />
    {editing && <GoalForm key={editing} goal={data.goals.find((g) => g.id === editing)} onDone={() => setEditing(null)} />}
    {!data.goals.length && <Empty>Crie uma meta para acompanhar suas sessões.</Empty>}
    {data.goals.filter((g) => !g.archived).map((goal) => <GoalCard key={goal.id} goal={goal} onEdit={() => setEditing(goal.id)} />)}
    <Card><Label weight="heavy" size={20}>Histórico</Label>
      {data.goals.filter((g) => !!g.archived).map((g) => <Label key={g.id}>{g.title} · {g.target} {units[g.unit].toLowerCase()} · {showDate(g.since)} a {showDate(shiftDay(g.archived!, -1))}</Label>)}
      <HistoricalPeriods />
    </Card>
  </Page>;
}
function GoalForm({ goal,onDone }: { goal?: Goal; onDone: () => void }) {
  const { repository } = useReading();
  const save = useSave();
  const [title,setTitle] = useState(goal?.title ?? '');
  const [target,setTarget] = useState(String(goal?.target ?? ''));
  const [period,setPeriod] = useState<Goal['period']>(goal?.period ?? 'daily');
  const [unit,setUnit] = useState<Goal['unit']>(goal?.unit ?? 'pages');
  const [start,setStart] = useState(goal?.since ?? dayKey());
  const [end,setEnd] = useState(goal?.until ?? dayKey());
  return <Card>
    <Label weight="heavy">{goal ? 'Editar meta' : 'Nova meta'}</Label>
    <Field label="Nome da meta" value={title} onChangeText={setTitle} />
    {goal ? <Label>{periods[period]} · {units[unit]}</Label> : <>
      <Choices options={pairs(periods)} values={[period]} onPick={setPeriod} />
      <Choices options={pairs(units)} values={[unit]} onPick={setUnit} />
    </>}
    <Field label="Quantidade a alcançar" value={target} onChangeText={setTarget} keyboardType="number-pad" />
    {period==='custom' && <><Field label="Data inicial (AAAA-MM-DD)" value={start} onChangeText={setStart} />
      <Field label="Data final (AAAA-MM-DD)" value={end} onChangeText={setEnd} /></>}
    <ErrorMessage message={save.error} />
    <Button title="Salvar meta" busy={save.busy} onPress={() => void save.run(
      () => repository.saveGoal({title,unit,period,target:whole(target,1),since:start,until:period==='custom' ? end : null},goal?.id),onDone)} />
    <Action onPress={onDone}>Fechar</Action>
  </Card>;
}
function GoalCard({ goal,onEdit }: { goal: Goal; onEdit: () => void }) {
  const { data } = useReading();
  const reduced = useReducedMotion();
  const value = goalValue(goal,data.sessions,data.completions);
  const progress = percent(value,goal.target);
  return <Card>
    <Label weight="heavy" size={19}>{goal.title}</Label>
    <Label>{periods[goal.period]} · {value}/{goal.target} {units[goal.unit].toLowerCase()} · {progress}%</Label>
    <CircularProgress label={goal.title} value={progress}><Label size={23} weight="heavy">{progress}%</Label></CircularProgress>
    <Label>Faltam {Math.max(0,goal.target-value)} {units[goal.unit].toLowerCase()}</Label>
    {value>=goal.target && <Animated.View entering={reduced ? undefined : FadeIn.duration(300)}><Label weight="heavy">Meta concluída!</Label></Animated.View>}
    <Action onPress={onEdit}>Editar meta</Action>
  </Card>;
}
function HistoricalPeriods() {
  const { data } = useReading();
  const days = [...new Set(data.sessions.flatMap((s) => s.day ? [s.day] : []))].sort().reverse();
  if (!days.length) return <Label>Os resultados aparecem aqui após suas sessões.</Label>;
  return <>{days.slice(0,30).map((day) => {
    const result = totals(data.sessions,data.completions,day,day);
    const eligible = data.goals.filter((g) => g.since<=day && (!g.archived || g.archived>day));
    const done = eligible.filter((g) => goalValue(g,data.sessions,data.completions,day)>=g.target);
    return <Label key={day}>{showDate(day)} · {result.minutes} min · {result.pages} páginas{done.length ? ' · ' + done.map((goal) => goal.title).join(', ') : ''}</Label>;
  })}</>;
}

export function Calendar() {
  const { data } = useReading();
  const { colors } = useAppearance();
  const today = dayKey();
  const [month,setMonth] = useState(today.slice(0,7));
  const [selected,setSelected] = useState(today);
  const date = fromDay(month + '-01');
  const [first,last] = periodRange('monthly',month+'-01');
  const weekday = (date.getDay()+6)%7;
  const days = Array.from({length:Number(last.slice(-2))},(_,index) => shiftDay(first,index));
  const daily = totals(data.sessions,data.completions,selected,selected);
  const done = data.goals.filter((g) => g.since<=selected && (!g.archived || g.archived>selected)
    && goalValue(g,data.sessions,data.completions,selected)>=g.target);
  function move(offset:number) {
    const next = dayKey(new Date(date.getFullYear(),date.getMonth()+offset,1,12));
    setMonth(next.slice(0,7)); setSelected(next);
  }
  return <Page title="Calendário literário">
    <Card>
      <Grid><Action onPress={() => move(-1)}>Anterior</Action>
        <Label size={18} weight="heavy">{date.toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</Label>
        <Action onPress={() => move(1)}>Próximo</Action></Grid>
      <View style={{ flexDirection:'row' }}>{['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'].map((label) =>
        <View key={label} style={{flex:1,alignItems:'center'}}><Label size={12} weight="bold">{label}</Label></View>)}</View>
      <View style={{ flexDirection:'row',flexWrap:'wrap' }}>
        {Array.from({length:weekday},(_,i) => <View key={`empty-${i}`} style={{ width:'14.2857%',minHeight:44 }} />)}
        {days.map((day) => {
          const had = data.sessions.some((s) => s.day===day);
          const picked = day===selected;
          return <Pressable key={day} accessibilityRole="button" accessibilityLabel={showDate(day)+(had ? ', com leitura' : '')}
            accessibilityState={{ selected:picked }} onPress={() => setSelected(day)}
            style={{width:'14.2857%',minHeight:44,alignItems:'center',justifyContent:'center',borderRadius:9,
              backgroundColor:picked ? colors.lavender : colors.surface,borderWidth:picked ? 1 : 0,borderColor:colors.accent}}>
            <Label weight={had || picked ? 'heavy' : 'regular'}>{Number(day.slice(-2))}{had ? ' •' : ''}</Label>
          </Pressable>;
        })}
      </View>
    </Card>
    <Card><Label size={19} weight="heavy">{showDate(selected)}</Label>
      <Label>{daily.minutes} min · {daily.pages} páginas · {daily.selected.length} sessões</Label>
      {daily.selected.map((s) => <Label key={s.id}>{data.books.find((b) => b.id===s.book)?.title} · páginas {s.initial}–{s.final}</Label>)}
      {done.length>0 && <Label>Metas concluídas: {done.map((g) => g.title).join(', ')}</Label>}
      {!daily.selected.length && <Label>Sem sessões neste dia.</Label>}
    </Card>
  </Page>;
}

function ranking(values: string[]) {
  const counts = new Map<string,number>();
  for (const value of values) if (value) counts.set(value,(counts.get(value) ?? 0)+1);
  return [...counts.entries()].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0],'pt-BR'));
}
function chartBuckets(first: string,last: string,period: 'weekly' | 'monthly' | 'annual') {
  if (period==='annual') return Array.from({length:12},(_,m) => {
    const start = `${first.slice(0,4)}-${String(m+1).padStart(2,'0')}-01`;
    const [a,b] = periodRange('monthly',start);
    return { a,b,label:fromDay(a).toLocaleDateString('pt-BR',{month:'short'}) };
  });
  const days = Number(last.slice(-2));
  const step = period==='weekly' ? 1 : 7;
  return Array.from({length:period==='weekly' ? 7 : Math.ceil(days/step)},(_,i) => {
    const a = shiftDay(first,i*step);
    const end = shiftDay(a,step-1);
    const b = end > last ? last : end;
    return { a,b,label:period==='weekly' ? weekdays[fromDay(a).getDay()] : `${a.slice(-2)}–${b.slice(-2)}` };
  });
}

export function Statistics({ retrospective = false }: { retrospective?: boolean }) {
  const { data } = useReading();
  const { colors } = useAppearance();
  const [period,setPeriod] = useState<'weekly'|'monthly'|'annual'>(retrospective ? 'monthly' : 'weekly');
  const [cursor,setCursor] = useState(dayKey);
  const [first,last] = periodRange(period,cursor);
  const result = totals(data.sessions,data.completions,first,last);
  const overall = totals(data.sessions,data.completions);
  const inPeriod = new Set(result.selected.map((s) => s.book));
  for (const c of data.completions) if (c.day>=first && c.day<=last) inPeriod.add(c.book);
  const relevant = data.books.filter((b) => inPeriod.has(b.id));
  const authors = ranking(result.selected.map((s) => data.books.find((b) => b.id===s.book)?.author ?? ''));
  const readGenres = ranking(relevant.map((b) => b.genre));
  const hours = ranking(result.selected.map((s) => String(new Date(s.started).getHours()).padStart(2,'0')+'h'));
  const ratings = data.reviews.filter((r) => inPeriod.has(r.book));
  const mean = ratings.length ? (ratings.reduce((sum,r) => sum+r.rating,0)/ratings.length).toLocaleString('pt-BR',{maximumFractionDigits:1}) : 'Sem avaliações';
  const readingDays = new Set(result.selected.map((s) => s.day)).size;
  const personalSequence = sequence(data,data.game.protections);
  const bestInPeriod = sequence({...data,sessions:result.selected},data.game.protections.filter((day) => day>=first&&day<=last),last).best;
  const bars = chartBuckets(first,last,period).map(({a,b,label}) => ({ label,value:totals(result.selected,[],a,b).minutes }));
  const max = Math.max(1,...bars.map((b) => b.value));

  function move(sign:number) {
    const date = fromDay(cursor);
    if (period === 'weekly') setCursor(shiftDay(cursor,sign*7));
    else if (period === 'monthly') setCursor(dayKey(new Date(date.getFullYear(),date.getMonth()+sign,1,12)));
    else setCursor(dayKey(new Date(date.getFullYear()+sign,0,1,12)));
  }
  return <Page title={retrospective ? 'Retrospectiva literária' : 'Estatísticas'}>
    <Card style={{backgroundColor:retrospective ? colors.lavender : colors.surface}}>
      {retrospective && <View style={{height:130,width:142,alignSelf:'center'}}><Mascot /></View>}
      <Choices options={retrospective ? [['monthly','Mensal'],['annual','Anual']] : [['weekly','Semanal'],['monthly','Mensal'],['annual','Anual']]}
        values={[period]} onPick={setPeriod} />
      <Grid><Action onPress={() => move(-1)}>Anterior</Action><Label>{showDate(first)} a {showDate(last)}</Label>
        <Action onPress={() => move(1)}>Próximo</Action></Grid>
      <Label weight="heavy" size={20}>{result.books} conclusões · {result.pages} páginas</Label>
      <Label>{result.minutes} min · {(result.ms/3600000).toLocaleString('pt-BR',{maximumFractionDigits:2})} h de leitura</Label>
      <Label>{readingDays ? Math.round(result.minutes/readingDays) : 0} min por dia com leitura · {result.ms ? Math.round(result.pages/(result.ms/3600000)) : 0} páginas/hora</Label>
    </Card>
    <Card><Label size={20} weight="heavy">Minutos de leitura no período</Label>
      {bars.map(({label,value}) => <View key={label} style={{gap:3}}><Label size={13}>{label} · {value} min</Label>
        <Progress label={label} value={percent(value,max)} /></View>)}
    </Card>
    <Card><Label size={20} weight="heavy">Seu ritmo literário</Label>
      <Label>Gêneros lidos: {readGenres.map(([v]) => v).slice(0,3).join(', ') || 'Sem registros'}</Label>
      <Label>Autores mais lidos: {authors.map(([v]) => v).slice(0,3).join(', ') || 'Sem registros'}</Label>
      <Label>Horários mais comuns: {hours.map(([v]) => v).slice(0,3).join(', ') || 'Sem registros'}</Label>
      <Label>Média das avaliações: {mean}</Label>
      <Label>Melhor sequência no período: {bestInPeriod} dias</Label>
      {!retrospective && <>
        <Label>Gêneros favoritos do perfil: {(JSON.parse(data.profile?.genres ?? '[]') as string[]).join(', ') || 'Sem gêneros selecionados'}</Label>
        <Label>Sequência atual: {personalSequence.current} · Recorde: {personalSequence.best} dias</Label>
        <Label>No total: {overall.pages} páginas · {overall.minutes} min · {data.books.filter((b) => b.status==='finished').length} livros concluídos</Label>
        <Label>{data.books.filter((b) => b.status==='reading').length} livros em leitura</Label>
      </>}
    </Card>
    <Grid><ModuleLink id={retrospective ? 'estatisticas' : 'retrospectiva'} label={retrospective ? 'Estatísticas' : 'Retrospectiva'} />
      <ModuleLink id="calendario" label="Calendário" /></Grid>
  </Page>;
}

export function Streak() {
  const { data } = useReading();
  const today = dayKey();
  const info = sequence(data,data.game.protections,today);
  const {repository}=useReading();
  const save=useSave();
  const {colors}=useAppearance();
  const reduce=useReducedMotion();
  const [month,setMonth]=useState(today.slice(0,7));
  const [monthFirst,monthLast]=periodRange('monthly',month+'-01');
  const protection=data.game.inventory.find((x) => x.item==='protection')?.quantity ?? 0;
  const [first] = periodRange('weekly',today);
  const week = Array.from({length:7},(_,i) => shiftDay(first,i));
  const next = [3,7,14,30,60,100,180,365].find((value) => value>info.current);
  const recent: Session[] = data.sessions.filter((s) => s.ended !== null);
  return <Page title="Sequência diária">
    <Card style={{backgroundColor:colors.cream}}>
      <Grid><View style={{width:83,height:79}}><Mascot pose="cheer"/></View>
        <Animated.View entering={reduce?undefined:FadeIn.duration(420)}><Jewel kind="flame" size={46}/></Animated.View></Grid><Label size={25} weight="heavy">{info.current} dias de sequência</Label>
      <Label>Recorde: {info.best} dias</Label>
      <Label>{next ? `Próximo marco: ${next} dias · faltam ${next-info.current}` : 'Você alcançou o marco de 365 dias!'}</Label>
      {next && <Progress label="Próximo marco" value={percent(info.current,next)} />}</Card>
    <Card><Label weight="heavy" size={19}>Esta semana</Label>
      <Grid>{week.map((day) => <Label key={day} weight={info.days.includes(day) ? 'heavy' : 'regular'}>
        {weekdays[fromDay(day).getDay()]} {info.days.includes(day) ? '✓' : '—'}
      </Label>)}</Grid>
      <Label>Um dia conta quando você registra sessões suficientes para alcançar a sua meta diária de minutos.</Label>
    </Card>
    <Card><Grid><Action onPress={() => {
      const d=fromDay(month+'-01'); setMonth(dayKey(new Date(d.getFullYear(),d.getMonth()-1,1,12)).slice(0,7));
    }}>Anterior</Action><Label weight="heavy">{fromDay(monthFirst).toLocaleDateString('pt-BR',{month:'long',year:'numeric'})}</Label>
      <Action onPress={() => {
        const d=fromDay(month+'-01'); setMonth(dayKey(new Date(d.getFullYear(),d.getMonth()+1,1,12)).slice(0,7));
      }}>Próximo</Action></Grid>
      <Grid>{Array.from({length:Number(monthLast.slice(-2))},(_,i) => shiftDay(monthFirst,i)).map((day) =>
        <View key={day} accessibilityLabel={showDate(day)+(info.days.includes(day)?', sequência mantida':'')}
          style={{width:29,height:29,borderRadius:15,backgroundColor:info.days.includes(day)?colors.green:colors.lavender,alignItems:'center',justifyContent:'center'}}>
          <Label size={12} weight="bold">{day.slice(-2)}</Label>
        </View>)}</Grid>
    </Card>
    <Card><Label size={19} weight="heavy">Trilha de recompensas</Label>
      <Grid>{milestones.map((m) => <View key={m.day} style={{alignItems:'center',padding:6,minWidth:51}}>
        <Jewel kind={data.game.transactions.some((x) => x.id==='streak:'+m.day)?'medal':'flame'} size={24}/><Label size={12}>{m.day} dias</Label>
      </View>)}</Grid><ModuleLink id="baus" label="Ver baús disponíveis"/>
    </Card>
    <Card><Label size={19} weight="heavy">Proteção de sequência</Label><Label>{protection} disponíveis</Label>
      {protection>0 ? <Action disabled={save.busy} onPress={() => void save.run(() => repository.game.useProtection())}>Proteger o dia anterior</Action> :
        <ModuleLink id="loja" label="Encontrar proteção na loja"/>}<ErrorMessage message={save.error}/>
    </Card>
    <Card><Label weight="heavy" size={19}>Histórico</Label>
      {info.qualified.length ? [...info.qualified].reverse().map((day) => <Label key={day}>{showDate(day)} · {totals(recent,[],day,day).minutes} min</Label>) :
        <Label>Seus dias com meta alcançada aparecem aqui.</Label>}</Card>
    <Grid><ModuleLink id="metas" label="Metas de leitura" /><ModuleLink id="calendario" label="Calendário" /></Grid>
  </Page>;
}
