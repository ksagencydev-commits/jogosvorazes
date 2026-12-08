import { Jewel } from '../../game/Art';
import { achievements, levelInfo, missions, missionProgress, sequence } from '../../game/catalog';
import { useRouter } from 'expo-router';
import { BarChart3, Bookmark, BookOpen, CalendarDays, Flame, Heart, Play, Target } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { BookCover, safeCover } from '../../components/BookCover';
import { Mascot } from '../../components/Mascot';
import { ResourceBar } from '../../components/ResourceBar';
import { Button, Card, Label, Progress } from '../../components/ui';
import { useReading } from '../../reading/context';
import { dayKey, percent, totals } from '../../reading/domain';
import { bookPath, Go, Grid, modulePath, Page } from '../../reading/ui';
import { useAppearance } from '../../theme/provider';
import { palette } from '../../theme/tokens';

const shortcuts = [
  { id:'marcacoes',label:'Marcações',Icon:Bookmark }, { id:'diario',label:'Diário',Icon:Heart },
  { id:'calendario',label:'Calendário',Icon:CalendarDays }, { id:'estatisticas',label:'Estatísticas',Icon:BarChart3 },
  { id:'metas',label:'Metas',Icon:Target },
];

export function HomeScreen() {
  const { data } = useReading();
  const { colors } = useAppearance();
  const router = useRouter();
  const active = data.sessions.find((session) => session.ended === null);
  const last = data.books.find((item) => item.id === active?.book) ?? data.books.find((item) => item.status === 'reading');
  const today = dayKey();
  const daily = totals(data.sessions,data.completions,today,today);
  const target = data.goals.find((goal) => !goal.archived && goal.period === 'daily' && goal.unit === 'minutes')?.target ?? 30;
  const current = sequence(data,data.game.protections).current;
  const level=levelInfo(data.game.wallet.xp);
  const dailyMissions=missions.filter((m) => m.period==='daily').map((m) => missionProgress(m,data));
  const upcoming=achievements.find((a) => !data.game.achievements.some((x) => x.id===a.id));
  const chests=data.game.chests.filter((x) => !x.opened).length;
  return <Page top={<ResourceBar />}>
    <Card style={{ flexDirection:'row',flexWrap:'wrap',alignItems:'center',backgroundColor:colors.lavender }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Personalizar Letrinho" onPress={() => router.push(modulePath('mascote'))} style={{width:'43%',minWidth:92,maxWidth:190,aspectRatio:1.08}}><Mascot /></Pressable>
      <View style={{ flex:1,minWidth:128,gap:6 }}>
        <Label size={29} weight="heavy">Olá, {data.profile?.display_name}!</Label>
        <Label>Que tal continuar sua leitura hoje?</Label>
      </View>
    </Card>
    {last ? <Card>
      <Grid><BookCover color={safeCover(last.color)} photo={last.photo} bookId={last.id} width={75} />
        <View style={{ flex:1,gap:5 }}>
          <Label size={12} weight="heavy" style={{color:colors.accent}}>LENDO AGORA</Label>
          <Label size={22} weight="heavy">{last.title}</Label><Label>{last.author}</Label>
          <Label>Página {last.page} de {last.pages} · {percent(last.page,last.pages)}%</Label>
          <Progress label="Progresso do livro" value={percent(last.page,last.pages)} />
        </View></Grid>
      <Button title={active?.finishing ? 'Abrir resumo da sessão' : last.page >= last.pages ? 'Ver detalhes do livro' : 'Continuar lendo'}
        icon={<Play size={17} color="#fff" />} onPress={() => router.push(last.page >= last.pages && !active ? bookPath(last.id) : modulePath('leitura',{book:last.id}))} />
    </Card> : <Card>
      <Label size={20} weight="heavy">{data.books.length ? 'Sua próxima leitura' : 'Adicione seu primeiro livro'}</Label>
      <Label>{data.books.length ? 'Escolha um título na biblioteca para iniciar uma leitura.' : 'O Letrinho vai acompanhar cada página da sua jornada.'}</Label>
      <Button title={data.books.length ? 'Abrir biblioteca' : 'Adicionar livro'} icon={<BookOpen size={18} color="#fff" />}
        onPress={() => router.push(data.books.length ? '/biblioteca' : modulePath('adicionar-livro'))} />
    </Card>}
    <Card style={{ backgroundColor:colors.green }}>
      <Grid><Target color={palette.successDark} size={23} /><Label size={20} weight="heavy">Meta diária</Label></Grid>
      <Label>{daily.minutes} de {target} min · {daily.pages} páginas hoje</Label>
      <Progress label="Meta diária" value={percent(daily.minutes,target)} color={palette.successDark} />
    </Card>
    <Card style={{ backgroundColor:colors.cream }}>
      <Grid><Flame color={palette.streak} size={23} /><Label weight="heavy">{current} {current === 1 ? 'dia' : 'dias'} de sequência</Label>
        <Label>· {data.books.filter((b) => b.status === 'finished').length} livros concluídos</Label></Grid>
    </Card>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:10}}>
      {[
        {id:'missoes',name:'Suas missões',value:`${dailyMissions.filter((m) => m.value>=m.target).length} de ${dailyMissions.length} concluídas`,tone:colors.lavender,kind:'xp'},
        {id:'conquistas',name:'Próxima conquista',value:upcoming?.name ?? 'Coleção completa',tone:colors.pink,kind:'medal'},
        {id:'niveis',name:`Nível ${level.level}`,value:`${data.game.wallet.xp} / ${level.next} XP`,tone:colors.blue,kind:'xp'},
        {id:'baus',name:'Recompensas',value:`${chests} ${chests===1?'baú disponível':'baús disponíveis'}`,tone:colors.cream,kind:'gold'},
      ].map((tile) => <Pressable key={tile.id} accessibilityRole="button" onPress={() => router.push(modulePath(tile.id))}
        style={{flexGrow:1,flexBasis:'46%'}}><Card style={{backgroundColor:tile.tone,minHeight:108}}>
        <Jewel kind={tile.kind as 'xp'|'medal'|'gold'} size={24}/><Label weight="heavy">{tile.name}</Label><Label size={13}>{tile.value}</Label>
      </Card></Pressable>)}
    </View>
    <Grid><Go href={modulePath('loja')} label="Loja do Letrinho"/><Go href={modulePath('inventario')} label="Inventário"/></Grid>
    <Label size={21} weight="heavy">Acesso rápido</Label>
    <Grid>{shortcuts.map(({id,label,Icon}) => <Pressable key={id} accessibilityRole="button" onPress={() => router.push(modulePath(id))}
      style={{padding:10,minWidth:80,minHeight:64,borderRadius:18,backgroundColor:colors.lavender,justifyContent:'center',alignItems:'center',gap:4}}>
      <Icon size={22} color={colors.accent}/><Label size={12} weight="bold">{label}</Label></Pressable>)}</Grid>
  </Page>;
}
