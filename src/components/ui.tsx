import Svg, { Circle } from 'react-native-svg';
import { useEffect, type PropsWithChildren } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useAppearance } from '../theme/provider';
import { font, motion, radius, space } from '../theme/tokens';

export function Label({ children, size = 15, weight = 'regular', style }: PropsWithChildren<{
  size?: number; weight?: keyof typeof font; style?: StyleProp<TextStyle>;
}>) {
  const { colors } = useAppearance();
  return <Text style={[{ color: colors.text, fontFamily: font[weight], fontSize: size }, style]}>{children}</Text>;
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  const { colors } = useAppearance();
  return <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, style]}>{children}</View>;
}

export function Button({ title, onPress, icon, disabled = false, busy = false }: {
  title: string; onPress: () => void; icon?: React.ReactNode; disabled?: boolean; busy?: boolean;
}) {
  const offset = useSharedValue(0);
  const reduce = useReducedMotion();
  const effect = useAnimatedStyle(() => ({ transform: [{ translateY: offset.get() }] }));
  return <Pressable accessibilityRole="button" accessibilityLabel={title}
    accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy}
    onPress={onPress} onPressIn={() => { if (!reduce) offset.set(withTiming(4, { duration: motion.press })); }}
    onPressOut={() => { offset.set(withTiming(0, { duration: reduce ? 0 : motion.press })); }}
    style={[styles.buttonBase, { opacity: disabled ? 0.5 : 1 }]}>
    <Animated.View style={[styles.button, effect]}>
      {busy ? <ActivityIndicator color="#fff" /> : icon}
      <Label weight="heavy" style={{ color: '#fff', flexShrink: 1 }}>{title}</Label>
    </Animated.View>
  </Pressable>;
}

export function Progress({ value, color = '#9954C6', label }: { value: number; color?: string; label: string }) {
  const { colors } = useAppearance();
  const percent = Math.round(Math.min(100, Math.max(0, Number.isFinite(value) ? value : 0)));
  const animated=useSharedValue(percent);
  const reduce=useReducedMotion();
  useEffect(() => { animated.set(reduce ? percent : withTiming(percent,{duration:260})); },[animated,percent,reduce]);
  const width=useAnimatedStyle(() => ({width:`${animated.get()}%` as const}));
  return <View accessibilityRole="progressbar" accessibilityLabel={label}
    accessibilityValue={{ min: 0, max: 100, now: percent }}
    style={[styles.track, { backgroundColor: colors.track }]}>
    <Animated.View style={[{ height: '100%', backgroundColor: color, borderRadius: radius.pill },width]} />
  </View>;
}

export function Screen({ children, noTop = false }: PropsWithChildren<{ noTop?: boolean }>) {
  const { colors } = useAppearance();
  return <SafeAreaView edges={noTop ? ['left','right'] : ['top','left','right']} style={{ flex: 1, backgroundColor: colors.canvas }}>
    {children}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.card, padding: space.lg, borderWidth: 1, gap: space.sm },
  buttonBase: { backgroundColor: '#572581', borderRadius: radius.small, paddingBottom: 5 },
  button: { backgroundColor: '#8137BA', minHeight: 48, padding: space.md, borderRadius: radius.small,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm },
  track: { height: 9, borderRadius: radius.pill, overflow: 'hidden' },
});

export function CircularProgress({ value, label, size=105, children }: PropsWithChildren<{value:number;label:string;size?:number}>) {
  const {colors}=useAppearance();
  const circumference=2*Math.PI*43;
  const progress=Math.min(100,Math.max(0,value));
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityValue={{min:0,max:100,now:progress}}
    style={{width:size,height:size,alignItems:'center',justifyContent:'center',alignSelf:'center'}}>
    <Svg width={size} height={size} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
      <Circle cx="50" cy="50" r="43" stroke={colors.track} strokeWidth="8" fill="none"/>
      <Circle cx="50" cy="50" r="43" stroke={colors.accent} strokeWidth="8" fill="none" strokeLinecap="round"
        rotation="-90" origin="50, 50" strokeDasharray={[circumference,circumference]} strokeDashoffset={circumference*(1-progress/100)}/>
    </Svg>{children}
  </View>;
}
