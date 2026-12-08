import { Redirect, useLocalSearchParams } from 'expo-router';
import { ProfileForm } from '../src/reading/Profile';
import { useReading } from '../src/reading/context';
import { Loading } from '../src/reading/ui';

export default function Onboarding() {
  const { data,loading } = useReading();
  const { redo } = useLocalSearchParams<{ redo?: string }>();
  if (loading) return <Loading />;
  if (data.profile && redo !== '1') return <Redirect href="/" />;
  return <ProfileForm onboarding />;
}
