import { ProfileExtras } from '../game/Screens';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Mascot } from '../components/Mascot';
import { Button, Card, Label } from '../components/ui';
import { useAppearance } from '../theme/provider';
import type { ThemePreference } from '../repositories/local';
import { useReading } from './context';
import { avatars, genres, whole } from './domain';
import { Action, Choices, ErrorMessage, Field, Grid, ModuleLink, named, Page, PhotoPicker, useSave } from './ui';

export function ProfileForm({ onboarding = false }: { onboarding?: boolean }) {
  const { data, repository } = useReading();
  const router = useRouter();
  const save = useSave();
  const profile = data.profile;
  const [name,setName] = useState(profile?.display_name ?? '');
  const [avatar,setAvatar] = useState(profile?.avatar ?? avatars[0]);
  const [photo,setPhoto] = useState<string|null>(profile?.photo ?? null);
  const [selected,setSelected] = useState<string[]>(profile ? JSON.parse(profile.genres) as string[] : []);
  const [daily,setDaily] = useState(String(data.goals.find((g) => !g.archived && g.period === 'daily' && g.unit === 'minutes')?.target ?? 30));
  const [annual,setAnnual] = useState(String(data.goals.find((g) => !g.archived && g.period === 'annual' && g.unit === 'books')?.target ?? 12));
  const [reminder,setReminder] = useState(false);

  return <Page title={onboarding ? 'Bem-vindo ao Letrinho!' : 'Editar perfil'}>
    {onboarding && <Card><View style={{ width: 145, height: 132, alignSelf: 'center' }}><Mascot /></View>
      <Label>Organize sua biblioteca, acompanhe suas leituras e cultive seu hábito no seu ritmo.</Label></Card>}
    <Card>
      <Field label="Nome do leitor" value={name} onChangeText={setName} maxLength={80} />
      <Label weight="bold">Avatar</Label>
      <Choices options={named(avatars)} values={[avatar]} onPick={setAvatar} />
      <Label weight="bold">Foto opcional</Label>
      <PhotoPicker photo={photo} onChange={setPhoto} />
      <Label weight="bold">Gêneros favoritos</Label>
      <Choices options={named(genres)} values={selected}
        onPick={(value) => setSelected((previous) => previous.includes(value) ? previous.filter((v) => v !== value) : [...previous,value])} />
      <Field label="Meta diária em minutos" value={daily} keyboardType="number-pad" onChangeText={setDaily} />
      <Field label="Meta anual de livros" value={annual} keyboardType="number-pad" onChangeText={setAnnual} />
      {onboarding && <Choices options={named(['Configurar lembrete após salvar'])} values={reminder ? ['Configurar lembrete após salvar'] : []}
        onPick={() => setReminder((v) => !v)} />}
      <ErrorMessage message={save.error} />
      <Button title={onboarding ? 'Salvar e começar' : 'Salvar perfil'} busy={save.busy} onPress={() => void save.run(
        () => repository.saveProfile({ display_name: name, avatar, photo, genres: JSON.stringify(selected) },whole(daily,1,1440),whole(annual,1,10000)),
        () => {
          if (onboarding) router.replace(reminder ? { pathname:'/modulo/[id]',params:{ id:'notificacoes' } } : '/');
          else if (router.canGoBack()) router.back();
          else router.replace('/perfil');
        },
      )} />
    </Card>
  </Page>;
}

export function ProfileScreen() {
  const { data } = useReading();
  const router = useRouter();
  return <Page title={data.profile?.display_name ?? 'Perfil'}>
    <ProfileExtras/>
    <Card>
      <Label weight="heavy">Meu perfil</Label>
      <Label>{data.profile ? (JSON.parse(data.profile.genres) as string[]).join(' · ') || 'Escolha seus gêneros favoritos.' : ''}</Label>
      <Grid>
        <ModuleLink id="perfil" label="Editar perfil" />
        <Action onPress={() => router.push({ pathname:'/onboarding', params:{ redo:'1' } })}>Reconfigurar perfil</Action>
      </Grid>
    </Card>
    <ModuleLink id="configuracoes" label="Configurações"/>
    <Grid><ModuleLink id="metas" label="Metas" /><ModuleLink id="notificacoes" label="Lembretes" />
      <ModuleLink id="estatisticas" label="Estatísticas" /><ModuleLink id="retrospectiva" label="Retrospectiva" /></Grid>
  </Page>;
}

export function Settings() {
  const {preference,setTheme}=useAppearance();
  const save=useSave();
  return <Page title="Configurações">
    <Card><Label size={19} weight="heavy">Aparência</Label>
      <Choices<ThemePreference> options={ [['system','Sistema'],['light','Claro'],['dark','Escuro']] } values={[preference]}
        onPick={(value) => void save.run(() => setTheme(value))} />
      <ErrorMessage message={save.error} />
    </Card>
    <Grid><ModuleLink id="perfil" label="Editar perfil"/><ModuleLink id="notificacoes" label="Lembretes"/></Grid>
  </Page>;
}
