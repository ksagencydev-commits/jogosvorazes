export const statuses = { reading: 'Estou lendo', wanted: 'Quero ler', finished: 'Concluído', paused: 'Pausado', abandoned: 'Abandonado' } as const;
export const modes = { stopwatch: 'Cronômetro', timer: 'Temporizador', pomodoro: 'Pomodoro' } as const;
export const periods = { daily: 'Diária', weekly: 'Semanal', monthly: 'Mensal', annual: 'Anual', custom: 'Personalizada' } as const;
export const units = { minutes: 'Minutos', pages: 'Páginas', books: 'Livros' } as const;
export const genres = ['Fantasia', 'Romance', 'Suspense', 'Ficção científica', 'Não ficção', 'Mistério', 'Poesia', 'Biografia', 'Outros'];
export const categories = ['Frase favorita', 'Romance', 'Reflexão', 'Informação importante', 'Teoria', 'Momento emocionante', 'Momento triste'];
export const avatars = ['Roxo', 'Amarelo', 'Rosa', 'Azul'];
export type Profile = { id: string; display_name: string; avatar: string; photo: string | null; genres: string };
export type Book = { id: string; title: string; author: string; publisher: string; genre: string; isbn: string; synopsis: string;
  pages: number; page: number; format: 'physical' | 'digital'; status: keyof typeof statuses; started: string;
  color: string; photo: string | null; favorite: number; cycle: number; updated: number };
export type BookInput = Omit<Book, 'id' | 'favorite' | 'cycle' | 'updated'>;
export type Session = { id: string; book: string; cycle: number; started: number; running: number | null; elapsed: number;
  mode: keyof typeof modes; target: number; initial: number; final: number | null; ended: number | null; day: string | null; note: string; finishing: number };
export type Goal = { id: string; title: string; unit: keyof typeof units; period: keyof typeof periods; target: number; since: string; until: string | null; archived: string | null };
export type Completion = { book: string; cycle: number; day: string };
export type Bookmark = { id: string; book: string; page: number; chapter: string; color: string; category: string; title: string;
  quote: string; comment: string; photo: string | null; favorite: number; created: number };
export type Journal = { id: string; book: string | null; chapter: string; day: string; title: string; emotions: string; theories: string; reflection: string; characters: string };
export type Review = { book: string; rating: number; plot: number; characters: number; writing: number; review: string; spoiler: number };
export type Reminder = { id: string; title: string; time: string; weekdays: string; enabled: number; scheduled: string };
export type Wish = { id: string; title: string; author: string; category: string; priority: number; acquired: number };
export type Loan = { id: string; book: string; person: string; lent: string; due: string; returned: string | null; notification: string | null };

export function dayKey(date = new Date()) {
  return [date.getFullYear(), date.getMonth()+1, date.getDate()].map((part) => String(part).padStart(2,'0')).join('-');
}
export function fromDay(value: string) { return new Date(value + 'T12:00:00'); }
export function shiftDay(value: string, days: number) {
  const date = fromDay(value);
  date.setDate(date.getDate() + days);
  return dayKey(date);
}
export function validDay(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && dayKey(fromDay(value)) === value;
}
export function whole(value: string | number, min: number, max = 100000) {
  if (typeof value === 'string' && !/^\d+$/.test(value.trim())) throw new Error('Informe um número inteiro.');
  const result = Number(value);
  if (!Number.isSafeInteger(result) || result < min || result > max) throw new Error(`Informe um número de ${min} a ${max}.`);
  return result;
}
export function required(value: string, label: string, max = 180) {
  const result = value.trim();
  if (!result || result.length > max) throw new Error(`Informe ${label} com até ${max} caracteres.`);
  return result;
}
export const percent = (value: number, total: number) => total > 0 ? Math.min(100, Math.max(0, Math.floor(value / total * 100))) : 0;
export function elapsed(session: Session, now = Date.now()) {
  const running = session.running === null ? 0 : Math.max(0, now - session.running);
  const total = session.elapsed + running;
  return session.mode === 'stopwatch' ? total : Math.min(total, session.target);
}
export function duration(ms: number) {
  const seconds = Math.floor(ms / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map((value) => String(value).padStart(2,'0')).join(':');
}

export function totals(sessions: Session[], completions: Completion[], first = '', last = '9999-12-31') {
  const selected = sessions.filter((session) => session.day && session.day >= first && session.day <= last);
  const ms = selected.reduce((sum, session) => sum + session.elapsed, 0);
  return { selected, ms, minutes: Math.floor(ms / 60000), pages: selected.reduce((sum, s) => sum + ((s.final ?? s.initial) - s.initial), 0),
    books: completions.filter((c) => c.day >= first && c.day <= last).length };
}
export function periodRange(period: Goal['period'], day: string, since = day, until = day): [string, string] {
  const date = fromDay(day);
  const month = day.slice(0, 7);
  switch (period) {
    case 'daily': return [day, day];
    case 'weekly': {
      const first = shiftDay(day, -((date.getDay() + 6) % 7));
      return [first, shiftDay(first, 6)];
    }
    case 'monthly': return [month + '-01', dayKey(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12))];
    case 'annual': return [day.slice(0, 4) + '-01-01', day.slice(0, 4) + '-12-31'];
    case 'custom': return [since, until];
  }
}
export function goalValue(goal: Goal, sessions: Session[], completions: Completion[], day = dayKey()) {
  const [first, last] = periodRange(goal.period, day, goal.since, goal.until ?? day);
  return totals(sessions, completions, first, last > day ? day : last)[goal.unit];
}
export function streak(sessions: Session[], goals: Goal[], today = dayKey()) {
  const days = new Map<string, number>();
  for (const session of sessions) if (session.day) days.set(session.day, (days.get(session.day) ?? 0) + session.elapsed);
  const daily = goals.filter((g) => g.period === 'daily' && g.unit === 'minutes').sort((a,b) => b.since.localeCompare(a.since));
  const qualified = [...days.keys()].sort().filter((day) => {
    const goal = daily.find((g) => g.since <= day && (!g.archived || g.archived > day));
    return goal !== undefined && (days.get(day) ?? 0) >= goal.target * 60000;
  });
  let best = 0, current = 0, previous = '';
  for (const day of qualified) {
    current = previous === shiftDay(day, -1) ? current + 1 : 1;
    best = Math.max(best, current);
    previous = day;
  }
  return { current: [today, shiftDay(today, -1)].includes(previous) ? current : 0, best, qualified };
}
