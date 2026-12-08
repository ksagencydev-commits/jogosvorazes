import { Swords, Trophy } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';
import { Mascot } from './Mascot';
import { ResourceBar } from './ResourceBar';
import { Card, Label, Screen } from './ui';
import { useAppearance } from '../theme/provider';
import { palette, radius, space } from '../theme/tokens';

export function CompetitionPreview({ arena = false }: { arena?: boolean }) {
  const { colors } = useAppearance();
  const Icon = arena ? Swords : Trophy;
  return <Screen>
    <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg, maxWidth: 660, width: '100%', alignSelf: 'center' }}>
      <ResourceBar />
      <View style={{ borderRadius: radius.large, padding: space.xl, gap: space.sm, backgroundColor: colors.lavender }}>
        <Icon size={34} color={palette.goldDark} />
        <Label weight="heavy" style={{ color: colors.accent }}>Em breve</Label>
        <Label size={30} weight="heavy">{arena ? 'Arena literária' : 'Ranking literário'}</Label>
        <Label>{arena ? 'Dispute duelos de leitura, desafios de foco e batalhas de conhecimento em uma atualização futura.' :
          'As ligas vão reunir leitores em classificações por temporada.'}</Label>
        {arena && <View style={{ width: 170, height: 156, alignSelf: 'center' }}><Mascot pose="arena" /></View>}
      </View>
      <Card>
        <Label size={19} weight="heavy">{arena ? 'Modos planejados' : 'Patentes planejadas'}</Label>
        <Label>{arena ? 'Duelo 1v1, batalha de foco, quiz competitivo e batalha em equipe.' :
          'Bronze, Prata, Ouro, Platina, Esmeralda, Diamante, Mestre e Lenda Literária.'}</Label>
      </Card>
      {arena && <Card>
        <Label size={19} weight="heavy">Patentes planejadas</Label>
        <Label>Bronze, Prata, Ouro, Platina, Esmeralda, Diamante, Mestre e Lenda Literária.</Label>
      </Card>}
    </ScrollView>
  </Screen>;
}
