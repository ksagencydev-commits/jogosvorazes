import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({ handleNotification: async () => ({
    shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
  }) });

export async function scheduleWeekly(title: string, time: string, days: number[]) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) throw new Error('Informe um horário válido no formato HH:MM.');
  if (!days.length) throw new Error('Selecione os dias da semana.');
  await prepare();
  const [hour,minute] = time.split(':').map(Number);
  const ids: string[] = [];
  try {
    for (const weekday of days) ids.push(await Notifications.scheduleNotificationAsync({
      content: { title, body: 'Reserve alguns minutos para o seu livro.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday, hour, minute, channelId: 'reading' },
    }));
    return ids;
  } catch (error) {
    await cancelNotifications(ids);
    throw error;
  }
}
export async function scheduleLoan(title: string, day: string) {
  const at = new Date(day + 'T09:00:00');
  if (!Number.isFinite(at.getTime()) || at.getTime() <= Date.now()) throw new Error('Escolha uma devolução futura para programar o lembrete às 09:00.');
  await prepare();
  return Notifications.scheduleNotificationAsync({
    content: { title, body: 'Confira o prazo deste empréstimo.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'reading' },
  });
}
export async function cancelNotifications(ids: string[]) {
  await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
}
export async function testNotification() {
  await prepare();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Lembrete de teste do Letrinho', body: 'Seu lembrete está funcionando.' }, trigger: null,
  });
}
async function prepare() {
  await Notifications.setNotificationChannelAsync('reading', { name: 'Lembretes do Letrinho', importance: 3 });
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted) permission = await Notifications.requestPermissionsAsync();
  if (!permission.granted) throw new Error('Permita notificações nas configurações para receber lembretes.');
}
