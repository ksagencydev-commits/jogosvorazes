import * as Picker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { storePhoto } from './media-files';

export async function pickPhoto(camera: boolean, cover = false) {
  if (camera) {
    const permission = await Picker.requestCameraPermissionsAsync();
    if (!permission.granted) throw new Error('Permita o acesso à câmera para tirar a fotografia.');
  }
  const options: Picker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: cover, aspect: cover ? [2,3] : undefined, quality: 1 };
  const result = camera ? await Picker.launchCameraAsync(options) : await Picker.launchImageLibraryAsync(options);
  if (result.canceled) return undefined;
  const { uri, width, height } = result.assets[0];
  if (width < 2 || height < 3) throw new Error('A imagem é pequena demais.');
  const context = ImageManipulator.manipulate(uri);
  const w = cover ? Math.max(2, Math.floor(Math.min(width, height * 2 / 3) / 2) * 2) : width;
  const h = cover ? w * 3 / 2 : height;
  if (cover && (w !== width || h !== height)) {
    context.crop({ originX: Math.max(0,Math.floor((width-w)/2)), originY: Math.max(0,Math.floor((height-h)/2)), width: w, height: h });
  }
  if (w > 720 || h > 1080) context.resize(w / h > 2/3 ? { width: 720 } : { height: 1080 });
  const resultImage = await context.renderAsync();
  const saved = await resultImage.saveAsync({ format: SaveFormat.JPEG, compress: 0.76 });
  return storePhoto(saved.uri);
}
