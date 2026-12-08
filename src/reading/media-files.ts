import { Directory, File, Paths } from 'expo-file-system';
import { randomUUID } from 'expo-crypto';

const prefix = 'letrinho-media:';

export async function storePhoto(uri: string) {
  const directory = new Directory(Paths.document,'letrinho-media');
  directory.create({ idempotent:true,intermediates:true });
  const name = randomUUID()+'.jpg';
  const target = new File(directory,name);
  new File(uri).copy(target);
  return prefix+name;
}
export async function loadPhoto(uri: string) {
  return uri.startsWith(prefix)
    ? new File(Paths.document,'letrinho-media',uri.slice(prefix.length)).uri
    : uri;
}
