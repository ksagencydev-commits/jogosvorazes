import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Star } from 'lucide-react-native';
import { Pressable } from 'react-native';
import { LocalImage } from './LocalImage';
import { safeCover } from '../components/BookCover';
import { Button, Card, Label } from '../components/ui';
import { useAppearance } from '../theme/provider';
import { useReading } from './context';
import { categories, dayKey, whole, type Bookmark, type Journal, type Review } from './domain';
import { Swatches } from './Library';
import { Action, Choices, Confirm, Empty, ErrorMessage, Field, Grid, modulePath, named, Page, PhotoPicker, useSave } from './ui';

type Filters = { book?: string; edit?: string; create?: boolean };

function BookChoices({ selected, onPick, all }: { selected: string; onPick: (id:string) => void; all?: string }) {
  const { data } = useReading();
  return <Choices options={[...(all ? [['',all] as const] : []),...data.books.map((b) => [b.id,b.title] as const)]}
    values={[selected]} onPick={onPick} />;
}

export function Bookmarks({ book,edit,create }: Filters) {
  const { data,repository } = useReading();
  const router = useRouter();
  const save = useSave();
  const [filter,setFilter] = useState(book ?? '');
  const {colors}=useAppearance();
  const [search,setSearch] = useState('');
  const [category,setCategory] = useState('');
  const [favorite,setFavorite] = useState(false);
  const item = data.bookmarks.find((b) => b.id === edit);
  if (create || item) return <BookmarkForm key={item?.id ?? book ?? 'new'} item={item} bookId={book} />;
  const list = data.bookmarks.filter((b) => (!filter || b.book===filter) && (!favorite || b.favorite) && (!category || b.category===category)
    && [b.title,b.quote,b.comment,b.chapter].join(' ').toLowerCase().includes(search.trim().toLowerCase()));
  return <Page title="Marca-páginas">
    <Button title="Criar marca-página" onPress={() => router.push(modulePath('marcacoes',{ new:'1',...(filter ? {book:filter} : {}) }))} />
    <Card><Field label="Pesquisar marcações" value={search} onChangeText={setSearch} />
      <BookChoices selected={filter} onPick={setFilter} all="Todos os livros" />
      <Choices options={ [['','Todas as categorias'],...named([...new Set(data.bookmarks.map((b) => b.category))])] } values={[category]} onPick={setCategory} />
      <Choices options={named(['Só favoritas'])} values={favorite ? ['Só favoritas'] : []} onPick={() => setFavorite((v) => !v)} />
    </Card>
    <ErrorMessage message={save.error} />
    {!list.length && <Empty>Nenhuma marcação encontrada.</Empty>}
    {list.map((b) => <Card key={b.id} style={{backgroundColor:colors.cream,borderLeftWidth:5,borderLeftColor:colors.accent}}>
      <Label size={19} weight="heavy">{b.title}</Label><Label>{data.books.find((item) => item.id===b.book)?.title} · Página {b.page} · {b.category}</Label>
      {b.chapter !== '' && <Label>Capítulo {b.chapter}</Label>}
      {b.quote !== '' && <Label>“{b.quote}”</Label>}{b.comment !== '' && <Label>{b.comment}</Label>}
      {b.photo && <LocalImage uri={b.photo} accessibilityLabel="Fotografia privada da marcação" resizeMode="contain" style={{ width:160,height:120 }} />}
      <Grid>
        <Action onPress={() => router.push(modulePath('marcacoes',{ edit:b.id }))}>Editar</Action>
        <Action onPress={() => void save.run(() => repository.saveBookmark({ ...b,favorite:1-b.favorite },b.id))}>{b.favorite ? 'Remover favorito' : 'Favoritar'}</Action>
        <Confirm label="Excluir marcação" message="Remover esta marcação privada?" onConfirm={() => void save.run(() => repository.deleteBookmark(b.id))} />
      </Grid>
    </Card>)}
  </Page>;
}

function BookmarkForm({ item,bookId }: { item?: Bookmark; bookId?: string }) {
  const { data,repository } = useReading();
  const router = useRouter();
  const save = useSave();
  const preselected = data.books.find((b) => b.id === (item?.book ?? bookId));
  const [book,setBook] = useState(preselected?.id ?? data.books[0]?.id ?? '');
  const [page,setPage] = useState(String(item?.page ?? preselected?.page ?? data.books[0]?.page ?? 0));
  const [form,setForm] = useState({
    title:item?.title ?? '',chapter:item?.chapter ?? '',category:item?.category ?? categories[0],
    color:item?.color ?? (data.game.equipped.some((x) => x.slot==='bookmark')?'Rosa pastel':'Roxo'),quote:item?.quote ?? '',comment:item?.comment ?? '',photo:item?.photo ?? null,
  });
  const change = <K extends keyof typeof form>(key:K,value:(typeof form)[K]) => setForm((previous) => ({...previous,[key]:value}));
  return <Page title={item ? 'Editar marca-página' : 'Criar marca-página'}>
    {!data.books.length ? <Empty>Adicione um livro antes de criar uma marcação.</Empty> : <Card>
      <BookChoices selected={book} onPick={(id) => { setBook(id); setPage(String(data.books.find((b) => b.id===id)?.page ?? 0)); }} />
      <Field label="Página" value={page} onChangeText={setPage} keyboardType="number-pad" />
      <Field label="Título da marcação" value={form.title} onChangeText={(value) => change('title',value)} />
      <Field label="Capítulo" value={form.chapter} onChangeText={(value) => change('chapter',value)} />
      <Label weight="bold">Categoria</Label>
      <Choices options={named([...categories,'Categoria personalizada'])}
        values={[categories.includes(form.category) ? form.category : 'Categoria personalizada']}
        onPick={(value) => change('category',value === 'Categoria personalizada' ? '' : value)} />
      {!categories.includes(form.category) && <Field label="Nome da categoria" value={form.category} onChangeText={(value) => change('category',value)} />}
      <Label weight="bold">Cor</Label><Swatches color={safeCover(form.color)} onPick={(color) => change('color',color)} />
      <Field label="Citação" value={form.quote} onChangeText={(value) => change('quote',value)} multiline />
      <Field label="Comentário" value={form.comment} onChangeText={(value) => change('comment',value)} multiline />
      <Label weight="bold">Fotografia privada do trecho</Label>
      <PhotoPicker photo={form.photo} onChange={(value) => change('photo',value)} />
      <ErrorMessage message={save.error} />
      <Button title="Salvar marcação" busy={save.busy} onPress={() => void save.run(
        () => repository.saveBookmark({ ...form,book,page:whole(page,0),favorite:item?.favorite ?? 0 },item?.id),() => router.canGoBack() ? router.back() : router.replace(modulePath('marcacoes')))} />
    </Card>}
  </Page>;
}

export function Diary({ book,edit,create }: Filters) {
  const { data,repository } = useReading();
  const router = useRouter();
  const save = useSave();
  const [filter,setFilter] = useState(book ?? '');
  const {colors}=useAppearance();
  const [search,setSearch] = useState('');
  const [oldest,setOldest] = useState(false);
  const item = data.journal.find((j) => j.id === edit);
  if (create || item) return <JournalForm key={item?.id ?? book ?? 'new'} item={item} bookId={book} />;
  const list = data.journal.filter((j) => (!filter || j.book===filter) && [j.title,j.emotions,j.theories,j.reflection,j.characters].join(' ')
    .toLowerCase().includes(search.trim().toLowerCase()));
  if (oldest) list.reverse();
  return <Page title="Diário literário">
    <Button title="Nova entrada" onPress={() => router.push(modulePath('diario',{ new:'1',...(filter ? { book:filter } : {}) }))} />
    <Card><Field label="Pesquisar no diário" value={search} onChangeText={setSearch} />
      <BookChoices selected={filter} onPick={setFilter} all="Todos os livros" />
      <Choices options={ [['newest','Mais recentes'],['oldest','Mais antigas']] } values={[oldest ? 'oldest' : 'newest']} onPick={(v) => setOldest(v==='oldest')} />
    </Card>
    <ErrorMessage message={save.error} />
    {!list.length && <Empty>Seu diário ainda está em branco para este filtro.</Empty>}
    {list.map((j) => <Card key={j.id} style={{backgroundColor:colors.lavender,borderLeftWidth:5,borderLeftColor:colors.accent}}>
      <Label weight="heavy" size={19}>{j.title}</Label>
      <Label>{j.day}{j.book ? ' · ' + (data.books.find((b) => b.id===j.book)?.title ?? '') : ''}{j.chapter ? ' · ' + j.chapter : ''}</Label>
      {j.emotions !== '' && <Label>Emoções: {j.emotions}</Label>}{j.theories !== '' && <Label>Teorias: {j.theories}</Label>}
      {j.reflection !== '' && <Label>{j.reflection}</Label>}{j.characters !== '' && <Label>Personagens: {j.characters}</Label>}
      <Grid><Action onPress={() => router.push(modulePath('diario',{ edit:j.id }))}>Editar</Action>
        <Confirm label="Excluir entrada" message="Remover esta anotação privada?" onConfirm={() => void save.run(() => repository.deleteJournal(j.id))} /></Grid>
    </Card>)}
  </Page>;
}

function JournalForm({ item,bookId }: { item?: Journal; bookId?: string }) {
  const { repository } = useReading();
  const router = useRouter();
  const save = useSave();
  const [book,setBook] = useState(item?.book ?? bookId ?? '');
  const [form,setForm] = useState({
    title:item?.title ?? '',chapter:item?.chapter ?? '',day:item?.day ?? dayKey(),emotions:item?.emotions ?? '',
    theories:item?.theories ?? '',reflection:item?.reflection ?? '',characters:item?.characters ?? '',
  });
  return <Page title={item ? 'Editar entrada' : 'Nova entrada no diário'}><Card>
    <BookChoices selected={book} onPick={setBook} all="Sem livro" />
    {([['title','Título'],['chapter','Capítulo'],['day','Data (AAAA-MM-DD)'],['emotions','Emoções'],
      ['theories','Teorias'],['reflection','Reflexões'],['characters','Personagens favoritos']] as const).map(([key,label]) =>
      <Field key={key} label={label} value={form[key]} multiline={key==='theories' || key==='reflection'}
        onChangeText={(value) => setForm((previous) => ({ ...previous,[key]:value }))} />)}
    <ErrorMessage message={save.error} />
    <Button title="Salvar entrada" busy={save.busy} onPress={() => void save.run(
      () => repository.saveJournal({ ...form,book:book || null },item?.id),() => router.canGoBack() ? router.back() : router.replace(modulePath('diario')))} />
  </Card></Page>;
}

export function Reviews({ book }: { book?: string }) {
  const { data } = useReading();
  const [selected,setSelected] = useState(book ?? '');
  return <Page title="Avaliação e resenha">
    <Card><BookChoices selected={selected} onPick={setSelected} /></Card>
    {selected ? <ReviewForm key={selected} book={selected} item={data.reviews.find((r) => r.book===selected)} /> : <Empty>Selecione um livro para avaliar.</Empty>}
  </Page>;
}

function ReviewForm({ book,item }: { book: string; item?: Review }) {
  const { repository } = useReading();
  const { colors } = useAppearance();
  const router = useRouter();
  const save = useSave();
  const [form,setForm] = useState<Review>(item ?? { book,rating:0,plot:0,characters:0,writing:0,review:'',spoiler:0 });
  return <Card>
    {([['rating','Avaliação geral'],['plot','Enredo'],['characters','Personagens'],['writing','Escrita']] as const).map(([key,label]) =>
      <Grid key={key}><Label weight="bold">{label}</Label>
        {[1,2,3,4,5].map((score) => <Pressable key={score} accessibilityRole="button" accessibilityLabel={`${label}, ${score} estrelas`}
          accessibilityState={{ selected:form[key]===score }} onPress={() => setForm((previous) => ({...previous,[key]:score}))}
          style={{ width:44,height:44,alignItems:'center',justifyContent:'center' }}>
          <Star color={colors.accent} fill={score<=form[key] ? colors.accent : 'none'} size={22} />
        </Pressable>)}
      </Grid>)}
    <Field label="Resenha privada" multiline value={form.review} onChangeText={(review) => setForm((old) => ({...old,review}))} />
    <Choices options={named(['Contém spoilers'])} values={form.spoiler ? ['Contém spoilers'] : []}
      onPick={() => setForm((old) => ({...old,spoiler:1-old.spoiler}))} />
    <ErrorMessage message={save.error} />
    <Button title="Salvar avaliação" busy={save.busy} onPress={() => void save.run(() => repository.saveReview(form),() => router.canGoBack() ? router.back() : router.replace(modulePath('avaliacoes',{book})))} />
    {item && <Confirm label="Excluir avaliação" message="Remover as notas e a resenha deste livro?"
      onConfirm={() => void save.run(() => repository.deleteReview(book),() => router.canGoBack() ? router.back() : router.replace(modulePath('avaliacoes',{book})))} />}
  </Card>;
}
