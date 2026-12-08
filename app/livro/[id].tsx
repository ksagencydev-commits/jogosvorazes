import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { BookDetails } from '../../src/reading/Library';
import { useReading } from '../../src/reading/context';
import { Empty, Loading, Page } from '../../src/reading/ui';

export default function BookRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data,loading,error } = useReading();
  const book = data.books.find((item) => item.id === id);
  if (loading) return <Loading />;
  if (error) return <Page><Empty>{error}</Empty></Page>;
  if (!data.profile) return <Redirect href="/onboarding" />;
  if (!book) return <Page><Empty>Livro indisponível.</Empty></Page>;
  return <><Stack.Screen options={{ title: book.title }} /><BookDetails key={book.id} book={book} /></>;
}
