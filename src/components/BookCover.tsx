import { ItemArt } from '../game/Art';
import { findItem } from '../game/catalog';
import { useOptionalReading } from '../reading/context';
import { LocalImage } from '../reading/LocalImage';
import { BookOpen } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

export const coverColors = {
  Lavanda: '#B39ADD', Roxo: '#9954C6', 'Rosa pastel': '#EFA5C1', 'Azul pastel': '#9DC8E9',
  'Verde menta': '#A8D6B5', Amarelo: '#F6D477', Pêssego: '#F3B79B', Vermelho: '#DF8589',
  Bege: '#E4D3B7', Marrom: '#AA806D', 'Azul escuro': '#536A91', Preto: '#45434C',
} as const;

export type CoverColor = keyof typeof coverColors;

export function safeCover(value: string | undefined): CoverColor {
  return value && Object.prototype.hasOwnProperty.call(coverColors,value) ? value as CoverColor : 'Roxo';
}

export function BookCover({ color = 'Roxo', width = 82, photo, bookId }: { color?: CoverColor; width?: number; photo?: string | null; bookId?: string }) {
  const reading=useOptionalReading();
  const styleId=reading?.data.game.covers.find((x) => x.book===bookId)?.item;
  const special=styleId ? findItem(styleId) : undefined;
  const icon = ['Roxo', 'Azul escuro', 'Preto'].includes(color) ? '#FFFFFF' : '#30163F';
  return <View accessible accessibilityRole="image" accessibilityLabel={`Capa ${color}`}
    style={[styles.cover, { backgroundColor: special?.color ?? coverColors[color], width }]}>
    <View style={styles.spine} />
    <View style={styles.ribbon} />
    <BookOpen color={icon} size={width * 0.36} strokeWidth={1.8} />
    {special && <View style={StyleSheet.absoluteFill}><ItemArt item={special} /></View>}
    {!special && photo && <LocalImage uri={photo} resizeMode="cover" style={StyleSheet.absoluteFill} />}
  </View>;
}

const styles = StyleSheet.create({
  cover: { aspectRatio: 2 / 3, borderRadius: 10, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  spine: { position: 'absolute', top: 0, bottom: 0, left: 0, width: 8, backgroundColor: '#30163F38' },
  ribbon: { position: 'absolute', top: 0, right: 13, width: 11, height: 23, backgroundColor: '#FFCF55',
    borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
});
