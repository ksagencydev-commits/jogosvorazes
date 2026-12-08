import { createContext, useCallback, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { initialSnapshot, type ReadingRepository, type Snapshot } from './repository';

type Data = { data: Snapshot; repository: ReadingRepository; loading: boolean; error: string; refresh: () => Promise<void>; notice: {text:string; id:number} | null; announce: (text:string) => void };
const ReadingContext = createContext<Data | null>(null);

export function ReadingProvider({ repository, children }: PropsWithChildren<{ repository: ReadingRepository }>) {
  const [data, setData] = useState(initialSnapshot);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice,setNotice]=useState<{text:string;id:number}|null>(null);
  const refresh = useCallback(async () => {
    try {
      setData(await repository.snapshot());
      setError('');
    } catch {
      setError('Não foi possível carregar os seus registros.');
    } finally {
      setLoading(false);
    }
  },[repository]);
  useEffect(() => { void Promise.resolve().then(refresh); },[refresh]);
  return <ReadingContext.Provider value={{ data, repository, loading, error, refresh, notice, announce:(text) => setNotice((old) => ({text,id:(old?.id ?? 0)+1})) }}>{children}</ReadingContext.Provider>;
}
export function useReading() {
  const context = useContext(ReadingContext);
  if (!context) throw new Error('Repositório de leitura indisponível.');
  return context;
}

export function useOptionalReading() {
  return useContext(ReadingContext);
}
