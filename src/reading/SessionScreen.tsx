import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAudioPlayer, type AudioPlayer } from 'expo-audio';
import { View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { BookCover, safeCover } from '../components/BookCover';
import { Mascot } from '../components/Mascot';
import { Button, Card, CircularProgress, Label, Progress } from '../components/ui';
import { useReading } from './context';
import { dayKey, duration, elapsed, modes, percent, totals, whole, type Book, type Session } from './domain';
import { Action, bookPath, Choices, Confirm, Empty, ErrorMessage, Field, Grid, modulePath, named, Page, pairs, useSave } from './ui';

const rain = require('../../assets/sounds/chuva-suave.wav');
function playRain(player: AudioPlayer, playing: boolean, soft: boolean) {
  player.loop = true;
  player.volume = soft ? 0.22 : 0.55;
  if (playing) player.play();
  else player.pause();
}

export function SessionRoute({ bookId }: { bookId?: string }) {
  const { data } = useReading();
  const active = data.sessions.find((s) => s.ended === null);
  const book = data.books.find((b) => b.id === active?.book) ?? data.books.find((b) => b.id === bookId);
  const router = useRouter();
  if (!book) return <Page title="Leitura"><Empty>Escolha um título na biblioteca para iniciar a leitura.</Empty>
    <Button title="Abrir biblioteca" onPress={() => router.replace('/biblioteca')} /></Page>;
  return <ReadingSession key={book.id} book={book} active={active} />;
}

function ReadingSession({ book,active }: { book: Book; active?: Session }) {
  const { repository,data } = useReading();
  const soft=data.game.equipped.some((x) => x.slot==='sound');
  const save = useSave();
  const router = useRouter();
  const [now,setNow] = useState(Date.now);
  const [mode,setMode] = useState<Session['mode']>('stopwatch');
  const [minutes,setMinutes] = useState('25');
  const [focus,setFocus] = useState(false);
  const [sound,setSound] = useState(false);
  const audio = useAudioPlayer(rain);

  useEffect(() => {
    if (!active?.running) return;
    const timer = setInterval(() => setNow(Date.now()),500);
    return () => clearInterval(timer);
  },[active?.running]);
  const read = active ? elapsed(active,now) : 0;
  const running = active?.running != null;
  const reached = !!active && active.mode !== 'stopwatch' && read >= active.target;
  useEffect(() => {
    playRain(audio,sound && running && !reached,soft);
  },[audio,sound,running,reached,soft]);

  if (active?.finishing) return <SessionSummary key={active.id} book={book} active={active} />;
  const display = !active || active.mode === 'stopwatch' ? read : Math.max(0,active.target-read);
  const rest = active?.mode === 'pomodoro' && reached && active.running !== null
    ? Math.max(0,300000 - Math.max(0,now - active.running - (active.target - active.elapsed))) : 0;
  return <Page title={focus ? undefined : 'Sessão de leitura'}>
    {!focus && <Card><Grid><BookCover color={safeCover(book.color)} photo={book.photo} bookId={book.id} width={68} />
      <View style={{flex:1,gap:4}}><Label size={21} weight="heavy">{book.title}</Label><Label>{book.author}</Label>
        <Label>Página {book.page} de {book.pages}</Label>
        <Progress label="Progresso do livro" value={percent(book.page,book.pages)} /></View></Grid></Card>}
    <Card>
      <View style={{ width:focus ? 178 : 140,height:focus ? 164 : 129,alignSelf:'center' }}><Mascot /></View>
      <CircularProgress value={active && active.target>0 ? percent(read,active.target) : percent(book.page,book.pages)} size={156}
        label={active && active.target>0?'Tempo da sessão':'Progresso do livro'}>
        <Label size={32} weight="heavy">{duration(display)}</Label>
      </CircularProgress>
      <Label style={{textAlign:'center'}}>{active ? modes[active.mode] + (reached ? ' · Meta da sessão alcançada' : active.running === null ? ' · Em pausa' : '') : 'Escolha como quer acompanhar o tempo.'}</Label>
      {active?.mode === 'pomodoro' && reached && <Label style={{textAlign:'center'}}>Pausa de 5 min · {duration(rest)}</Label>}
      {!active && <>
        <Choices options={pairs(modes)} values={[mode]} onPick={(value) => setMode(value)} />
        {mode === 'timer' && <Field label="Duração da sessão em minutos" value={minutes} onChangeText={setMinutes} keyboardType="number-pad" />}
        {mode === 'pomodoro' && <Label>25 minutos de leitura e 5 minutos de pausa.</Label>}
        <Button title="Iniciar" busy={save.busy} onPress={() => void save.run(
          () => repository.start(book.id,mode,mode === 'timer' ? whole(minutes,1,180) : 25),() => setNow(Date.now()))} />
      </>}
      {active && <Grid>
        {!reached && <Action disabled={save.busy} onPress={() => void save.run(
          () => running ? repository.pause(active.id) : repository.resume(active.id),() => setNow(Date.now()))}>{running ? 'Pausar' : 'Continuar'}</Action>}
        <Action disabled={save.busy} onPress={() => void save.run(() => repository.pause(active.id,true))}>Finalizar sessão</Action>
        <Confirm disabled={save.busy} label="Cancelar sessão" message="O tempo desta sessão será descartado."
          onConfirm={() => void save.run(() => repository.cancel(active.id),() => router.dismissTo(bookPath(book.id)))} />
      </Grid>}
      <ErrorMessage message={save.error} />
    </Card>
    <Card><Grid>
      <Action onPress={() => setFocus((v) => !v)}>{focus ? 'Sair do foco' : 'Modo foco'}</Action>
      <Action onPress={() => setSound((v) => !v)}>{sound ? 'Desligar chuva' : 'Som de chuva'}</Action>
      <Action onPress={() => router.push(modulePath('marcacoes',{ book:book.id,new:'1' }))}>Criar marca-página</Action>
    </Grid></Card>
  </Page>;
}

function SessionSummary({ book,active }: { book: Book; active: Session }) {
  const { data,repository } = useReading();
  const router = useRouter();
  const save = useSave();
  const reduced = useReducedMotion();
  const [initial,setInitial] = useState(String(active.initial));
  const [final,setFinal] = useState(String(Math.max(active.initial,book.page)));
  const [note,setNote] = useState('');
  const [finishBook,setFinishBook] = useState(true);
  const first = Number(initial), last = Number(final);
  const pageRangeValid = /^\d+$/.test(initial.trim()) && /^\d+$/.test(final.trim()) && first>=0 && last>=first && last<=book.pages;
  const atEnd = pageRangeValid && last === book.pages;
  const date = dayKey();
  const currentMs = totals(data.sessions,data.completions,date,date).ms;
  const target = data.goals.find((g) => !g.archived && g.period === 'daily' && g.unit === 'minutes')?.target ?? 30;
  const nextMinutes = Math.floor((currentMs + active.elapsed) / 60000);
  return <Page title="Resumo da sessão">
    <Card>
      <Label size={21} weight="heavy">{book.title}</Label>
      <Label>Tempo lido: {duration(active.elapsed)}</Label>
      <Field label="Página inicial" value={initial} onChangeText={setInitial} keyboardType="number-pad" />
      <Field label="Página final" value={final} onChangeText={setFinal} keyboardType="number-pad" />
      <Field label="Anotação opcional" value={note} onChangeText={setNote} multiline />
      {pageRangeValid && <>
        <Label>{last-first} páginas lidas · {book.pages-last} restantes</Label>
        <Label>Progresso: {percent(book.page,book.pages)}% → {percent(last,book.pages)}%</Label>
      </>}
      <Label>Meta após salvar: {nextMinutes} de {target} min</Label>
      <Progress label="Meta após salvar" value={percent(nextMinutes,target)} />
      {atEnd && <Animated.View entering={reduced ? undefined : FadeIn.duration(350)} style={{gap:8}}>
        <View style={{width:128,height:118,alignSelf:'center'}}><Mascot /></View>
        <Label weight="heavy">Você chegou à última página!</Label>
        <Choices options={named(['Concluir livro ao salvar'])} values={finishBook ? ['Concluir livro ao salvar'] : []} onPick={() => setFinishBook((v) => !v)} />
      </Animated.View>}
      <ErrorMessage message={save.error} />
      <Button title="Salvar sessão" busy={save.busy} onPress={() => void save.run(() => {
        const from = whole(initial,0,book.pages);
        return repository.finish(active.id,from,whole(final,from,book.pages),note,finishBook);
      },() => router.dismissTo(bookPath(book.id)))} />
      <Grid><Action disabled={save.busy} onPress={() => void save.run(() => repository.pause(active.id,false))}>Voltar para a sessão</Action>
        <Confirm disabled={save.busy} label="Descartar sessão" message="Esta sessão não vai entrar no histórico."
          onConfirm={() => void save.run(() => repository.cancel(active.id),() => router.dismissTo(bookPath(book.id)))} /></Grid>
    </Card>
  </Page>;
}
