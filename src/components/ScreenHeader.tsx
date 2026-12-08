import { useRouter, type Href } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppearance } from '../theme/provider';
import { Label } from './ui';

export function ScreenHeader({ title, subtitle, icon, action, fallback = '/' }: {
  title: string; subtitle?: string; icon?: ReactNode; action?: ReactNode; fallback?: Href;
}) {
  const router = useRouter();
  const { colors } = useAppearance();
  return <SafeAreaView edges={['top','left','right']} style={{backgroundColor:colors.surface}}>
    <View style={{width:'100%',maxWidth:760,alignSelf:'center',padding:12,flexDirection:'row',alignItems:'center',gap:10}}>
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar"
        onPress={() => router.canGoBack() ? router.back() : router.replace(fallback)}
        style={({pressed}) => ({width:44,height:44,borderRadius:16,justifyContent:'center',alignItems:'center',backgroundColor:colors.lavender,opacity:pressed ? .65 : 1})}>
        <ArrowLeft color={colors.accent} size={22} strokeWidth={2.6} />
      </Pressable>
      {icon}
      <View style={{flex:1,minWidth:0}}>
        <Label size={19} weight="heavy">{title}</Label>
        {subtitle && <Label size={13} style={{color:colors.muted}}>{subtitle}</Label>}
      </View>{action}
    </View>
  </SafeAreaView>;
}
