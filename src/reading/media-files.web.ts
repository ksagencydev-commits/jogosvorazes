const prefix = 'opfs:letrinho-media/';

async function mediaDirectory() {
  return (await navigator.storage.getDirectory()).getDirectoryHandle('letrinho-media',{create:true});
}
export async function storePhoto(uri: string) {
  const response = await fetch(uri);
  if (!response.ok) throw new Error('Não foi possível preparar a imagem.');
  const directory = await mediaDirectory();
  const name = crypto.randomUUID()+'.jpg';
  const file = await directory.getFileHandle(name,{create:true});
  const writer = await file.createWritable();
  try {
    await writer.write(await response.blob());
    await writer.close();
  } catch (error) {
    await writer.abort().catch(() => {});
    await directory.removeEntry(name).catch(() => {});
    throw error;
  }
  return prefix+name;
}
export async function loadPhoto(uri: string) {
  if (!uri.startsWith(prefix)) return uri;
  const file = await (await mediaDirectory()).getFileHandle(uri.slice(prefix.length));
  return URL.createObjectURL(await file.getFile());
}
