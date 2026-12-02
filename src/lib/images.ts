import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'

// Large enough for the 224×224 model input after cropping, small enough to upload on a slow connection.
const MAX_DIMENSION = 2048
const JPEG_QUALITY = 0.92

export interface CapturedImage {
  uri: string
  width: number
  height: number
}

// Re-encodes as JPEG, which also drops metadata such as GPS location.
async function toJpeg(asset: ImagePicker.ImagePickerAsset): Promise<CapturedImage> {
  const context = ImageManipulator.manipulate(asset.uri, {
    maxWidth: MAX_DIMENSION * 2,
    maxHeight: MAX_DIMENSION * 2,
  })
  if (Math.max(asset.width, asset.height) > MAX_DIMENSION) {
    context.resize(
      asset.width >= asset.height
        ? { width: MAX_DIMENSION, height: null }
        : { width: null, height: MAX_DIMENSION },
    )
  }
  const rendered = await context.renderAsync()
  const saved = await rendered.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY })
  return { uri: saved.uri, width: saved.width, height: saved.height }
}

// Returns null when the user cancels. Throws with a readable message when permission is denied.
export async function pickImage(source: 'camera' | 'library'): Promise<CapturedImage | null> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync()
  if (!permission.granted) {
    throw new Error(
      source === 'camera'
        ? 'Camera access is off. Turn it on in Settings to capture images.'
        : 'Photo access is off. Turn it on in Settings to choose images.',
    )
  }

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1, exif: false }
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options)
  if (result.canceled) return null
  return toJpeg(result.assets[0])
}
