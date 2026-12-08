import { useRef, useState, type PropsWithChildren } from 'react';
import { Link, useRouter, type Href } from 'expo-router';
import { Camera, ImagePlus, X } from 'lucide-react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Modal, Pressable, ScrollView, TextInput, useWindowDimensions, View, type TextInputProps } from 'react-native';
import { Card, Button, Label, Screen } from '../components/ui';
import { useAppearance } from '../theme/provider';
import { font, radius, space } from '../theme/tokens';
import { savedMessage } from './copy';
import { useReading } from './context';
import { LocalImage } from './LocalImage';
import { pickPhoto } from './media';

export function Page({ title, children, top }: PropsWithChildren<{ title?: string; top?: React.ReactNode }>) {
  const reduce = useReducedMotion();
  const {width}=useWindowDimensions();
  const { colors } = useAppearance();
  return <Screen noTop={!!title && !top}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{
    width: '100%', maxWidth: 760, alignSelf: 'center', padding: width<=360 ? space.md : space.lg, paddingBottom: space.xxl, gap: space.md,
  }}>
    {top}{title && <Animated.View entering={reduce ? undefined : FadeIn.duration(230)}
      style={{backgroundColor:colors.lavender,borderRadius:24,paddingHorizontal:16,paddingVertical:12}}>
      <Label size={26} weight="heavy">{title}</Label></Animated.View>}{children}
  </ScrollView></KeyboardAvoidingView></Screen>;
}

export function Field({ label, multiline, ...props }: TextInputProps & { label: string }) {
  const { colors } = useAppearance();
  return <View style={{ gap: space.xs }}>
    <Label weight="bold">{label}</Label>
    <TextInput {...props} accessibilityLabel={label} multiline={multiline} placeholderTextColor={colors.muted}
      style={{ color: colors.text, backgroundColor: colors.canvas, borderColor: colors.border, borderWidth: 1.5,
        borderRadius: radius.small, padding: space.md, fontFamily: font.regular, fontSize: 16,
        minHeight: multiline ? 90 : 46, textAlignVertical: multiline ? 'top' : 'center' }} />
  </View>;
}

export function Choices<T extends string>({ options, values, onPick }: { options: readonly (readonly [T,string])[];
  values: readonly T[]; onPick: (value: T) => void }) {
  const { colors } = useAppearance();
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
    {options.map(([value,label]) => {
      const selected = values.includes(value);
      return <Pressable accessibilityRole="button" accessibilityState={{ selected }} key={value} onPress={() => onPick(value)}
        style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: space.md, paddingVertical: space.sm,
          borderRadius: radius.small, backgroundColor: selected ? colors.lavender : colors.surface,
          borderWidth: 1.5, borderColor: selected ? colors.accent : colors.border }}>
        <Label weight={selected ? 'heavy' : 'bold'}>{label}</Label>
      </Pressable>;
    })}
  </View>;
}
export function pairs<T extends string>(map: Record<T,string>) {
  return Object.entries(map) as [T,string][];
}
export function named<T extends string>(list: readonly T[]) { return list.map((name) => [name,name] as const); }
export function Grid({ children }: PropsWithChildren) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm }}>{children}</View>;
}
export function Action({ children, onPress, disabled }: PropsWithChildren<{ onPress: () => void; disabled?: boolean }>) {
  const { colors } = useAppearance();
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ minHeight: 44, paddingHorizontal: space.md, paddingVertical: space.sm, justifyContent:'center',
      borderRadius: radius.small, backgroundColor: colors.lavender, opacity: disabled || pressed ? 0.6 : 1 })}>
    <Label weight="bold" style={{ color: colors.accent }}>{children}</Label>
  </Pressable>;
}
export function Go({ href, label }: { href: Href; label: string }) {
  const router = useRouter();
  return <Action onPress={() => router.push(href)}>{label}</Action>;
}
export function ModuleLink({ id, label }: { id: string; label: string }) {
  return <Go href={modulePath(id)} label={label} />;
}
export function modulePath(id: string, params: Record<string,string> = {}): Href {
  return { pathname: '/modulo/[id]', params: { id, ...params } };
}
export function bookPath(id: string): Href { return { pathname: '/livro/[id]', params: { id } }; }

export function TextLink({ href, label }: { href: Href; label: string }) {
  const { colors } = useAppearance();
  return <Link href={href} style={{ color: colors.accent, fontFamily: font.bold, paddingVertical: 13, fontSize: 16 }}>{label}</Link>;
}

export function useSave() {
  const { refresh,announce } = useReading();
  const saving=useRef(false);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  async function run<T>(action: () => Promise<T>, done?: (value: T) => void) {
    if (saving.current) return;
    saving.current=true;
    setBusy(true); setError('');
    try {
      const value = await action();
      await refresh();
      done?.(value);
      if (done) announce(savedMessage);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Não foi possível salvar. Tente novamente.');
    } finally { saving.current=false; setBusy(false); }
  }
  return { run, error, busy };
}

export function ErrorMessage({ message }: { message: string }) {
  if (!message) return null;
  return <View accessibilityLiveRegion="polite"><Label weight="bold">{message}</Label></View>;
}
export function Loading() {
  return <Page><ActivityIndicator /><Label>Carregando seus registros…</Label></Page>;
}
export function Empty({ children }: PropsWithChildren) { return <Card><Label>{children}</Label></Card>; }

export function Confirm({ label, message, onConfirm, disabled }: { label: string; message: string; onConfirm: () => void; disabled?: boolean }) {
  const [open,setOpen] = useState(false);
  const { colors } = useAppearance();
  return <>
    <Action disabled={disabled} onPress={() => setOpen(true)}>{label}</Action>
    <Modal transparent visible={open} animationType="none" onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, backgroundColor: '#130A23A6', justifyContent: 'center', padding: space.xl }}>
        <Card style={{ maxWidth: 420, width: '100%', alignSelf: 'center', backgroundColor: colors.surface }}>
          <Label size={20} weight="heavy">{label}</Label><Label>{message}</Label>
          <Button title="Confirmar" onPress={() => { setOpen(false); onConfirm(); }} />
          <Action onPress={() => setOpen(false)}>Voltar</Action>
        </Card>
      </View>
    </Modal>
  </>;
}
export function PhotoPicker({ photo, onChange, cover, gallery = true }: {
  photo: string | null; onChange: (value: string | null) => void; cover?: boolean; gallery?: boolean;
}) {
  const { colors } = useAppearance();
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(false);
  async function choose(camera: boolean) {
    setLoading(true); setError('');
    try {
      const value = await pickPhoto(camera,cover);
      if (value) onChange(value);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível abrir a imagem.'); }
    finally { setLoading(false); }
  }
  return <>
    {photo && <LocalImage accessibilityLabel="Prévia da imagem" uri={photo} resizeMode="cover"
      style={{ width: 76, height: cover ? 114 : 76, borderRadius: radius.small }} />}
    <Grid>
      {gallery && <Action disabled={loading} onPress={() => void choose(false)}><ImagePlus size={14} color={colors.accent} /> Galeria</Action>}
      <Action disabled={loading} onPress={() => void choose(true)}><Camera size={14} color={colors.accent} /> Câmera</Action>
      {photo && <Action disabled={loading} onPress={() => onChange(null)}><X size={14} color={colors.accent} /> Remover</Action>}
    </Grid>
    {loading && <ActivityIndicator />}
    <ErrorMessage message={error} />
  </>;
}
