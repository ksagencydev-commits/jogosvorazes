import { Bell, UserRound } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { Pressable, View } from 'react-native';
import { LocalImage } from '../reading/LocalImage';
import { useReading } from '../reading/context';
import { findItem, sequence } from '../game/catalog';
import { Jewel } from '../game/Art';
import { modulePath } from '../reading/ui';
import { useAppearance } from '../theme/provider';
import { palette, radius, space } from '../theme/tokens';
import { Label } from './ui';

const avatarColors: Record<string,string> = { Roxo:'#EBDDF8', Amarelo:'#FFF0D6', Rosa:'#FCE6F2', Azul:'#E1F4FC' };

export function ResourceBar() {
  const router = useRouter();
  const { colors } = useAppearance();
  const { data } = useReading();
  const current = sequence(data,data.game.protections).current;
  const frame=findItem(data.game.equipped.find((x) => x.slot==='frame')?.item ?? '');
  const avatar=data.game.equipped.some((x) => x.slot==='avatar');
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: space.xs }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Perfil" onPress={() => router.navigate('/perfil')}
      style={{ minWidth: 44, minHeight: 44, borderRadius: radius.pill, backgroundColor: avatarColors[data.profile?.avatar ?? ''] ?? colors.lavender,
        alignItems:'center',justifyContent:'center',overflow:'hidden',borderWidth:frame?2:0,borderColor:frame?.color }}>
      {avatar ? <Jewel kind="gold" size={29}/> : data.profile?.photo ? <LocalImage uri={data.profile.photo} style={{ width:44,height:44 }} /> : <UserRound color={palette.primaryDark} size={22} />}
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`Sequência de ${current} dias`} onPress={() => router.push(modulePath('sequencia'))}
      style={{ minHeight:44, paddingHorizontal:14, flexDirection:'row', gap:6, alignItems:'center', backgroundColor:colors.cream,borderRadius:radius.pill }}>
      <Jewel kind="flame" size={20} /><Label weight="heavy">{current} {current === 1 ? 'dia' : 'dias'}</Label>
    </Pressable>
    {(['gold','gems'] as const).map((key) => <Pressable key={key} accessibilityRole="button"
      accessibilityLabel={`${key==='gold'?'Ouro':'Gemas'}: ${data.game.wallet[key]}`}
      onPress={() => router.push(modulePath('carteira'))}
      style={{ minHeight:44,minWidth:44,paddingHorizontal:8,flexDirection:'row',alignItems:'center',justifyContent:'center',gap:3,
        borderRadius:22,backgroundColor:key==='gold'?colors.cream:colors.blue }}>
      <Jewel kind={key} size={20}/><Label size={13} weight="heavy">{data.game.wallet[key].toLocaleString('pt-BR')}</Label>
    </Pressable>)}
    <Pressable accessibilityRole="button" accessibilityLabel="Lembretes" onPress={() => router.push(modulePath('notificacoes'))}
      style={{ minWidth:44,minHeight:44,borderRadius:radius.pill,backgroundColor:colors.lavender,alignItems:'center',justifyContent:'center' }}>
      <Bell color={colors.accent} size={21} />
    </Pressable>
  </View>;
}
