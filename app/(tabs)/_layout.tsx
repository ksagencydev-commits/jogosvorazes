import Animated, { ZoomIn, useReducedMotion } from 'react-native-reanimated';
import { useReading } from '../../src/reading/context';
import { Action, ErrorMessage, Loading, Page } from '../../src/reading/ui';
import { Redirect, Tabs } from 'expo-router';
import { BookOpen, House, Swords, Trophy, UserRound } from 'lucide-react-native';
import { useAppearance } from '../../src/theme/provider';
import { font } from '../../src/theme/tokens';

const tabs = [
  { name: 'index', title: 'Início', Icon: House },
  { name: 'biblioteca', title: 'Biblioteca', Icon: BookOpen },
  { name: 'arena', title: 'Arena', Icon: Swords },
  { name: 'ranking', title: 'Ranking', Icon: Trophy },
  { name: 'perfil', title: 'Perfil', Icon: UserRound },
];

export default function MainTabs() {
  const { colors } = useAppearance();
  const reduce=useReducedMotion();
  const { data, loading, error, refresh } = useReading();
  if (loading) return <Loading />;
  if (error) return <Page><ErrorMessage message={error} /><Action onPress={() => void refresh()}>Tentar novamente</Action></Page>;
  if (!data.profile) return <Redirect href="/onboarding" />;
  return <Tabs screenOptions={{
    headerShown: false,
    tabBarActiveTintColor: colors.accent,
    tabBarInactiveTintColor: colors.muted,
    tabBarActiveBackgroundColor: colors.lavender,
    tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
    tabBarLabelStyle: { fontFamily: font.bold, fontSize: 11 },
  }}>
    {tabs.map(({ name, title, Icon }) => <Tabs.Screen key={name} name={name} options={{
      title, tabBarIcon: ({ color, focused }) => <Animated.View key={String(focused)} entering={focused && !reduce ? ZoomIn.duration(180) : undefined}><Icon size={22} color={color} strokeWidth={focused ? 2.7 : 1.9} /></Animated.View>,
    }} />)}
  </Tabs>;
}
