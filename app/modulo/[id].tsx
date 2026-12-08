import { Achievements, Chests, Levels, Missions, MyMascot, Quiz, Room, Shop, WalletScreen } from '../../src/game/Screens';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { BookOpen } from 'lucide-react-native';
import { Card, Label } from '../../src/components/ui';
import { findModule } from '../../src/features/modules';
import { BookForm, Collections } from '../../src/reading/Library';
import { Loans, Reminders, Wishlist } from '../../src/reading/Planning';
import { Calendar, Goals, Statistics, Streak } from '../../src/reading/Productivity';
import { ProfileForm, Settings } from '../../src/reading/Profile';
import { Bookmarks, Diary, Reviews } from '../../src/reading/Records';
import { SessionRoute } from '../../src/reading/SessionScreen';
import { useReading } from '../../src/reading/context';
import { Empty, ErrorMessage, Loading, ModuleLink, Page } from '../../src/reading/ui';
import { useAppearance } from '../../src/theme/provider';

export default function ModuleRoute() {
  const { id, book:bookId, edit, new: create, wish } = useLocalSearchParams<{ id:string; book?:string; edit?:string; new?:string; wish?:string }>();
  const { data,loading,error } = useReading();
  const { colors } = useAppearance();
  if (loading) return <Loading />;
  if (error) return <Page><ErrorMessage message={error} /></Page>;
  if (!data.profile) return <Redirect href="/onboarding" />;
  const book = data.books.find((b) => b.id===bookId);
  const entry = findModule(id);
  const records = { book:bookId,edit,create:create==='1' };
  let title: string = entry?.title ?? 'Letrinho';
  let view: React.ReactNode;
  switch (id) {
    case 'splash':
    case 'inicio': return <Redirect href="/"/>;
    case 'onboarding': return <Redirect href={{pathname:'/onboarding',params:{redo:'1'}}}/>;
    case 'biblioteca': return <Redirect href="/biblioteca"/>;
    case 'arena': return <Redirect href="/arena"/>;
    case 'ranking': return <Redirect href="/ranking"/>;
    case 'livro': return <Redirect href={book ? {pathname:'/livro/[id]',params:{id:book.id}} : '/biblioteca'}/>;
    case 'ajuda': view=<Page title="Ajuda e suporte"><Card><Label weight="heavy">Primeiros passos</Label>
      <Label>Adicione um livro na Biblioteca e abra seus detalhes para começar a ler. O cronômetro continua disponível quando você voltar ao aplicativo.</Label>
      <ModuleLink id="adicionar-livro" label="Adicionar livro"/><ModuleLink id="notificacoes" label="Configurar lembretes"/></Card></Page>; break;
    case 'adicionar-livro': view = <BookForm key={wish ?? 'new'} wishId={wish} />; break;
    case 'editar-livro':
    case 'capa':
      title = id==='capa' ? 'Alterar capa' : 'Editar livro';
      view = book ? <BookForm key={id+book.id} book={book} coverOnly={id==='capa'} /> : <Page><Empty>Livro indisponível.</Empty></Page>;
      break;
    case 'colecoes': title = 'Coleções'; view = <Collections />; break;
    case 'configuracoes': title='Configurações'; view=<Settings/>; break;
    case 'perfil': title = 'Editar perfil'; view = <ProfileForm />; break;
    case 'leitura':
    case 'finalizar-leitura': view = <SessionRoute bookId={bookId} />; break;
    case 'marcacoes': view = <Bookmarks key={edit ?? (create ? 'new' : 'list')} {...records} />; break;
    case 'diario': view = <Diary key={edit ?? (create ? 'new' : 'list')} {...records} />; break;
    case 'avaliacoes': view = <Reviews key={bookId} book={bookId} />; break;
    case 'metas': view = <Goals />; break;
    case 'calendario': view = <Calendar />; break;
    case 'sequencia': view = <Streak />; break;
    case 'estatisticas': view = <Statistics />; break;
    case 'retrospectiva': view = <Statistics retrospective />; break;
    case 'notificacoes': title = 'Lembretes'; view = <Reminders key={edit ?? 'list'} edit={edit} />; break;
    case 'missoes': view=<Missions/>; break;
    case 'desafios': view=<Missions challenge/>; break;
    case 'conquistas': view=<Achievements/>; break;
    case 'niveis': view=<Levels/>; break;
    case 'carteira': view=<WalletScreen/>; break;
    case 'loja': view=<Shop/>; break;
    case 'inventario': view=<Shop inventory/>; break;
    case 'baus': title='Baús'; view=<Chests/>; break;
    case 'mascote': view=<MyMascot/>; break;
    case 'cantinho': view=<Room/>; break;
    case 'quiz': view=<Quiz/>; break;
    case 'desejos': view = <Wishlist />; break;
    case 'emprestimos': view = <Loans />; break;
    default: view = <Page><Card style={{backgroundColor:colors.lavender}}>
      <BookOpen size={30} color={colors.accent} /><Label size={24} weight="heavy">{entry?.title ?? 'Página indisponível'}</Label>
      <Label>{entry ? 'Em breve, em uma atualização futura.' : 'Volte para continuar no Letrinho.'}</Label></Card></Page>;
  }
  return <><Stack.Screen options={{ title }} />{view}</>;
}
