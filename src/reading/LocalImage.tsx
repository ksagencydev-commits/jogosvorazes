import { useEffect, useState } from 'react';
import { Image, type ImageProps } from 'react-native';
import { loadPhoto } from './media-files';

export function LocalImage({ uri, ...props }: Omit<ImageProps,'source'> & { uri: string }) {
  const [loaded,setLoaded] = useState<{ source: string; uri: string }>();
  useEffect(() => {
    let active = true;
    let result: string | undefined;
    void loadPhoto(uri).then((value) => {
      result = value;
      if (active) setLoaded({source:uri,uri:value});
      else if (value.startsWith('blob:')) URL.revokeObjectURL(value);
    }).catch(() => {});
    return () => {
      active = false;
      if (result?.startsWith('blob:')) URL.revokeObjectURL(result);
    };
  },[uri]);
  return loaded?.source === uri ? <Image {...props} source={{ uri:loaded.uri }} /> : null;
}
