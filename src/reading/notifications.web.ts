export async function scheduleWeekly(_title: string, _time: string, _days: number[]): Promise<string[]> { return []; }
export async function scheduleLoan(_title: string, _day: string): Promise<string> { return ''; }
export async function cancelNotifications(_ids: string[]) {}
export async function testNotification() {
  if (!('Notification' in globalThis) || await Notification.requestPermission() !== 'granted') {
    throw new Error('O navegador não concedeu permissão. Use o app mobile para receber lembretes locais.');
  }
  new Notification('Lembrete de teste do Letrinho', { body: 'O navegador autorizou notificações.' });
}
