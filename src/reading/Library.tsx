import { useState } from 'react';
import { useRouter } from 'expo-router';
import { BookOpen, Check, Heart, Plus, LibraryBig } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { BookCover, coverColors, safeCover, type CoverColor } from '../components/BookCover';
import { Mascot } from '../components/Mascot';
import { ResourceBar } from '../components/ResourceBar';
import { Button, Card, Label, Progress } from '../components/ui';
import { useAppearance } from '../theme/provider';
import { useReading } from './context';
import { dayKey, genres, percent, statuses, whole, type Book, type BookInput } from './domain';
import { Action, bookPath, Choices, Confirm, Empty, ErrorMessage, Field, Go, Grid, ModuleLink, modulePath, named, Page, pairs, PhotoPicker, useSave } from './ui';

export function LibraryScreen() {
  const { data, repository } = useReading();
  const { colors } = useAppearance();
  const router = useRouter();
  const save = useSave();
  const [search,setSearch] = useState('');
  const [status,setStatus] = useState('all');
  const [collection,setCollection] = useState('all');
  const [sort,setSort] = useState('recent');
  const [layout,setLayout] = useState('grid');
  const [favorites,setFavorites] = useState(false);
  const [format,setFormat]=useState('all');
  const normal = (value:string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR');
  const books = data.books.filter((book) => (status === 'all' || book.status === status) && (!favorites || book.favorite) && (format==='all' || format===book.format)
    && (collection === 'all' || data.members.some((member) => member.book === book.id && member.collection === collection))
    && normal(book.title + ' ' + book.author).includes(normal(search.trim())));
  if (sort === 'title') books.sort((a,b) => a.title.localeCompare(b.title,'pt-BR'));
  if (sort === 'author') books.sort((a,b) => a.author.localeCompare(b.author,'pt-BR'));

  return <Page top={<ResourceBar />}>
    <Card style={{backgroundColor:colors.lavender,borderWidth:0,flexDirection:'row',alignItems:'center'}}>
      <View style={{width:'34%',height:110,maxWidth:130}}><Mascot/></View>
      <View style={{flex:1,minWidth:0,gap:3}}><LibraryBig color={colors.accent} size={22}/>
        <Label size={25} weight="heavy">Minha biblioteca</Label><Label>{data.books.length} {data.books.length===1?'livro na estante':'livros na estante'}</Label>
      </View>
    </Card>
    <Button title="Adicionar livro" icon={<Plus size={18} color="#fff" />} onPress={() => router.push(modulePath('adicionar-livro'))} />
    <Grid><ModuleLink id="colecoes" label="Minhas coleções" /><ModuleLink id="desejos" label="Lista de desejos" />
      <ModuleLink id="emprestimos" label="Empréstimos" /></Grid>
    <Card>
      <Field label="Buscar por título ou autor" value={search} onChangeText={setSearch} />
      <Choices options={[['all','Todos'],...pairs(statuses)]} values={[status]} onPick={setStatus} />
      <Choices options={ [['all','Todos os formatos'],['physical','Físicos'],['digital','Digitais']] } values={[format]} onPick={setFormat} />
      <Label weight="bold">Ordenar e exibir</Label>
      <Choices options={ [['recent','Recentes'],['title','Título'],['author','Autor']] } values={[sort]} onPick={setSort} />
      <Choices options={ [['grid','Grade'],['list','Lista']] } values={[layout]} onPick={setLayout} />
      <Choices options={named(['Favoritos'])} values={favorites ? ['Favoritos'] : []} onPick={() => setFavorites((v) => !v)} />
      {data.collections.length > 0 && <Choices options={[['all','Todas as coleções'],...data.collections.map(({id,name}) => [id,name] as const)]}
        values={[collection]} onPick={setCollection} />}
    </Card>
    <ErrorMessage message={save.error} />
    {!books.length && <Card>
      {!data.books.length && <View style={{ width: 118, height: 108, alignSelf: 'center' }}><Mascot /></View>}
      <Label>{data.books.length ? 'Nenhum livro corresponde aos filtros.' : 'Sua estante está pronta para o primeiro livro.'}</Label>
    </Card>}
    <View style={{ flexDirection: layout === 'grid' ? 'row' : 'column', flexWrap: 'wrap', gap: 10 }}>
      {books.map((book) => <View key={book.id} style={{ flexGrow: 1, flexBasis: layout === 'grid' ? '45%' : 'auto' }}>
        <Card style={{ flexDirection: layout === 'list' ? 'row' : 'column', alignItems: layout === 'list' ? 'center' : 'stretch' }}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Abrir ${book.title}`} onPress={() => router.push(bookPath(book.id))}
            style={{ flex: 1, gap: 6, alignItems: layout === 'grid' ? 'center' : 'flex-start' }}>
            <BookCover color={safeCover(book.color)} photo={book.photo} bookId={book.id} width={layout === 'grid' ? 76 : 51} />
            <Label weight="heavy">{book.title}</Label><Label>{book.author}</Label>
            <Label size={12}>{statuses[book.status]} · {percent(book.page,book.pages)}%</Label>
            <View style={{width:'100%'}}><Progress label={'Progresso: '+book.title} value={percent(book.page,book.pages)} /></View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ selected: !!book.favorite }}
            accessibilityLabel={book.favorite ? `Remover ${book.title} dos favoritos` : `Favoritar ${book.title}`}
            onPress={() => void save.run(() => repository.toggleFavorite(book.id))}
            style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Heart color={colors.accent} fill={book.favorite ? colors.accent : 'none'} size={20} />
          </Pressable>
        </Card>
      </View>)}
    </View>
  </Page>;
}

export function BookForm({ book, wishId, coverOnly }: { book?: Book; wishId?: string; coverOnly?: boolean }) {
  const { data,repository } = useReading();
  const router = useRouter();
  const save = useSave();
  const wish = data.wishes.find((item) => item.id === wishId);
  const [form,setForm] = useState<Omit<BookInput,'pages'|'page'>>(() => ({
    title: book?.title ?? wish?.title ?? '', author: book?.author ?? wish?.author ?? '', publisher: book?.publisher ?? '',
    genre: book?.genre ?? wish?.category ?? '', isbn: book?.isbn ?? '', synopsis: book?.synopsis ?? '',
    format: book?.format ?? 'physical', status: book?.status ?? 'wanted', started: book?.started ?? '',
    color: book?.color ?? 'Roxo', photo: book?.photo ?? null,
  }));
  const [pages,setPages] = useState(book ? String(book.pages) : '');
  const [page,setPage] = useState(String(book?.page ?? 0));
  const set = <K extends keyof typeof form>(key: K,value: (typeof form)[K]) => setForm((old) => ({ ...old,[key]:value }));
  return <Page title={coverOnly ? 'Alterar capa' : book ? 'Editar livro' : 'Adicionar livro'}>
    {!coverOnly && <Card>
      {([['title','Título'],['author','Autor'],['publisher','Editora (opcional)'],['genre','Gênero'],
        ['isbn','ISBN (opcional)'],['synopsis','Sinopse (opcional)']] as const).map(([key,label]) =>
        <Field key={key} label={label} value={form[key]} multiline={key === 'synopsis'} onChangeText={(value) => set(key,value)} />)}
      <Choices options={named(genres)} values={[form.genre]} onPick={(value) => set('genre',value)} />
      <Field label="Total de páginas" value={pages} keyboardType="number-pad" onChangeText={setPages} />
      <Field label="Página atual" value={page} keyboardType="number-pad" onChangeText={setPage} />
      <Label weight="bold">Formato</Label>
      <Choices<Book['format']> options={ [['physical','Físico'],['digital','Digital']] } values={[form.format]} onPick={(value) => set('format',value)} />
      <Label weight="bold">Status de leitura</Label>
      <Choices options={pairs(statuses)} values={[form.status]} onPick={(value) => set('status',value)} />
      <Field label="Data de início (AAAA-MM-DD)" value={form.started} onChangeText={(value) => set('started',value)} />
      <Action onPress={() => set('started',dayKey())}>Usar data de hoje</Action>
    </Card>}
    <Card>
      <Label size={19} weight="heavy">Capa do livro</Label>
      <Grid><BookCover color={safeCover(form.color)} photo={form.photo} /><Label>{form.photo ? 'Imagem personalizada' : form.color}</Label></Grid>
      <Swatches color={safeCover(form.color)} onPick={(color) => { set('color',color); set('photo',null); }} />
      <PhotoPicker photo={form.photo} cover onChange={(value) => set('photo',value)} />
    </Card>
    <ErrorMessage message={save.error} />
    <Button title={coverOnly ? 'Salvar capa' : 'Salvar livro'} busy={save.busy} onPress={() => void save.run(async () => {
      const total = whole(pages,1);
      return repository.saveBook({ ...form,pages: total,page:whole(page,0,total) },book?.id,wish?.id);
    }, (id) => book ? router.dismissTo(bookPath(id)) : router.replace(bookPath(id)))} />
  </Page>;
}

export function Swatches({ color,onPick }: { color: CoverColor; onPick: (color: CoverColor) => void }) {
  return <Grid>{(Object.keys(coverColors) as CoverColor[]).map((item) => <Pressable key={item} accessibilityRole="button"
    accessibilityLabel={item} accessibilityState={{ selected: item === color }} onPress={() => onPick(item)}
    style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: coverColors[item], alignItems: 'center', justifyContent: 'center' }}>
    {item === color && <Check color={['Roxo','Azul escuro','Preto'].includes(item) ? '#fff' : '#30163F'} size={20} />}
  </Pressable>)}</Grid>;
}

export function Collections() {
  const { data,repository } = useReading();
  const save = useSave();
  const [name,setName] = useState('');
  return <Page title="Minhas coleções">
    <Card><Field label="Nome da coleção" value={name} onChangeText={setName} />
      <Button title="Criar coleção" busy={save.busy} onPress={() => void save.run(() => repository.saveCollection(name), () => setName(''))} /></Card>
    <ErrorMessage message={save.error} />
    {!data.collections.length && <Empty>Crie uma coleção para agrupar suas leituras.</Empty>}
    {data.collections.map((c) => <Card key={c.id}><Label size={20} weight="heavy">{c.name}</Label>
      <Choices options={data.books.map((b) => [b.id,b.title] as const)}
        values={data.members.filter((m) => m.collection === c.id).map((m) => m.book)}
        onPick={(id) => void save.run(() => repository.toggleCollection(c.id,id))} />
      {!data.books.length && <Label>Cadastre livros para adicioná-los à coleção.</Label>}
    </Card>)}
  </Page>;
}

export function BookDetails({ book }: { book: Book }) {
  const { data,repository } = useReading();
  const router = useRouter();
  const save = useSave();
  const [editing,setEditing] = useState(false);
  const [page,setPage] = useState(String(book.page));
  const sessions = data.sessions.filter((s) => s.book === book.id && s.ended !== null);
  const minutes = Math.floor(sessions.reduce((sum,s) => sum + s.elapsed,0) / 60000);
  const review = data.reviews.find((r) => r.book === book.id);
  const active = data.sessions.find((s) => s.ended === null);
  const open = (id: string) => router.push(modulePath(id,{ book:book.id }));
  return <Page title={book.title}>
    <Card><Grid><BookCover color={safeCover(book.color)} photo={book.photo} bookId={book.id} width={89} />
      <View style={{ flex: 1, gap: 4 }}>
        <Label size={19} weight="heavy">{book.author}</Label><Label>{book.genre} · {statuses[book.status]}</Label>
        <Label>{book.format === 'physical' ? 'Físico' : 'Digital'}{book.publisher ? ' · ' + book.publisher : ''}</Label>
        {book.started !== '' && <Label>Início: {book.started}</Label>}
        {book.isbn !== '' && <Label>ISBN {book.isbn}</Label>}
      </View></Grid>
      {book.synopsis !== '' && <Label>{book.synopsis}</Label>}
      <Label weight="heavy">Página {book.page} de {book.pages} · {percent(book.page,book.pages)}%</Label>
      <Progress label="Progresso do livro" value={percent(book.page,book.pages)} />
      <Label>{book.pages-book.page} páginas restantes · {minutes} min de leitura</Label>
      {review && <Label weight="bold">Avaliação: {review.rating} de 5 estrelas</Label>}
      {book.status !== 'finished' && (book.page < book.pages || active?.book === book.id) && <Button
        title={active?.book === book.id || book.page > 0 ? 'Continuar lendo' : 'Iniciar leitura'}
        icon={<BookOpen color="#fff" size={17} />} onPress={() => open('leitura')} />}
      {editing && <><Field label="Nova página atual" value={page} onChangeText={setPage} keyboardType="number-pad" />
        <Button title="Salvar progresso" busy={save.busy} onPress={() => void save.run(
          () => repository.saveBook({ ...book,page:whole(page,0,book.pages) },book.id),() => setEditing(false))} /></>}
      <Grid><Action onPress={() => { setPage(String(book.page)); setEditing((v) => !v); }}>{editing ? 'Fechar' : 'Atualizar progresso'}</Action>
        <Action onPress={() => open('editar-livro')}>Editar livro</Action>
        <Action onPress={() => open('capa')}>Alterar capa</Action>
        <Action onPress={() => void save.run(() => repository.toggleFavorite(book.id))}>{book.favorite ? 'Remover favorito' : 'Favoritar'}</Action></Grid>
    </Card>
    <Card><Label weight="heavy">Status de leitura</Label>
      <Choices options={pairs(statuses).filter(([value]) => value !== 'finished' || book.status === 'finished')}
        values={[book.status]} onPick={(value) => void save.run(() => repository.saveBook({ ...book,status:value },book.id))} />
      <Grid>{book.status === 'finished' ? <Confirm label="Registrar releitura" message="A nova leitura começa na página zero. O histórico é preservado."
        onConfirm={() => void save.run(() => repository.reread(book.id))} /> : <Confirm label="Concluir livro"
        message="Marcar o livro como concluído e mover o progresso para a última página?" onConfirm={() => void save.run(() => repository.saveBook({ ...book,status:'finished' },book.id))} />}</Grid>
    </Card>
    <Card><Label size={19} weight="heavy">Registros privados</Label>
      <Grid><Action onPress={() => router.push(modulePath('marcacoes',{ book:book.id,new:'1' }))}>Criar marca-página</Action>
        <Action onPress={() => router.push(modulePath('diario',{ book:book.id,new:'1' }))}>Escrever anotação</Action>
        <Action onPress={() => open('avaliacoes')}>{review ? 'Editar avaliação' : 'Avaliar livro'}</Action></Grid>
      {data.bookmarks.filter((b) => b.book === book.id).map((b) => <Go key={b.id} href={modulePath('marcacoes',{ book:book.id,edit:b.id })} label={`${b.title} · pág. ${b.page}`} />)}
      {data.journal.filter((j) => j.book === book.id).map((j) => <Go key={j.id} href={modulePath('diario',{ book:book.id,edit:j.id })} label={j.title} />)}
    </Card>
    <Card><Label size={19} weight="heavy">Histórico de sessões</Label>
      {sessions.length ? sessions.map((s) => <Label key={s.id}>{s.day} · {Math.floor(s.elapsed / 60000)} min · páginas {s.initial}–{s.final}{s.note ? ' · ' + s.note : ''}</Label>)
        : <Label>Você ainda não registrou sessões neste livro.</Label>}
    </Card>
    <ErrorMessage message={save.error} />
    <Confirm label="Excluir livro" message="A exclusão remove sessões, marcações e avaliações vinculadas a este livro."
      onConfirm={() => void save.run(() => repository.deleteBook(book.id),() => router.replace('/biblioteca'))} />
  </Page>;
}
