import { Feedback } from '../src/game/Feedback';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_900Black } from '@expo-google-fonts/nunito/900Black';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Component, Suspense, type PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Mascot } from '../src/components/Mascot';
import { StorageProvider } from '../src/repositories/StorageProvider';
import { useAppearance } from '../src/theme/provider';

function Startup({ failed = false, retry }: { failed?: boolean; retry?: () => void }) {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: '#FAF7FC' }}>
    {!failed && <View style={{ width:128,height:118 }}><Mascot /></View>}
    {!failed && <ActivityIndicator color="#69349B" />}
    <Text accessibilityRole="header" style={{ color: '#30163F', fontSize: 20 }}>
      {failed ? 'Não foi possível abrir o Letrinho.' : 'Abrindo o Letrinho…'}
    </Text>
    {retry && <Pressable accessibilityRole="button" onPress={retry} style={{ padding: 14 }}>
      <Text style={{ color: '#69349B', fontWeight: 'bold' }}>Tentar novamente</Text>
    </Pressable>}
  </View>;
}

class StartupBoundary extends Component<PropsWithChildren, { failed: boolean; attempt: number }> {
  state = { failed: false, attempt: 0 };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (this.state.failed) {
      return <Startup failed retry={() => this.setState(({ attempt }) => ({ failed: false, attempt: attempt + 1 }))} />;
    }
    return <Suspense key={this.state.attempt} fallback={<Startup />}>{this.props.children}</Suspense>;
  }
}

function Navigation() {
  const { colors, isDark } = useAppearance();
  return <>
    <StatusBar style={isDark ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.canvas } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="livro/[id]" options={{ headerShown:true,title:'Livro',header:({ options }) =>
        <ScreenHeader title={options.title ?? 'Livro'} fallback="/biblioteca" /> }} />
      <Stack.Screen name="modulo/[id]" options={{ headerShown:true,title:'Letrinho',header:({ options,route }) =>
        <ScreenHeader title={options.title ?? 'Letrinho'} fallback={['adicionar-livro','editar-livro','capa','colecoes','desejos','emprestimos'].includes(
          (route.params as { id?:string } | undefined)?.id ?? '') ? '/biblioteca' : '/'} /> }} />
    </Stack>
    <Feedback/>
  </>;
}

function Bootstrap() {
  const [ready, error] = useFonts({ Nunito_400Regular, Nunito_700Bold, Nunito_900Black });
  if (error) throw error;
  if (!ready) return <Startup />;
  return <StorageProvider><Navigation /></StorageProvider>;
}

export default function RootLayout() {
  return <GestureHandlerRootView style={{ flex: 1 }}>
    <StartupBoundary><Bootstrap /></StartupBoundary>
  </GestureHandlerRootView>;
}
