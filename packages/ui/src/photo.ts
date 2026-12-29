import { must } from '@cleenfleet/shared'
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator'
import * as ImagePicker from 'expo-image-picker'
import { db } from './client'

/** Takes or chooses a photo and shrinks it, so it sends quickly on mobile data. Null when nothing was chosen. */
export async function getPhoto(from: 'camera' | 'gallery', max = 1280): Promise<string | null> {
  if (from === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) return null
  const r = await (from === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync)({ mediaTypes: ['images'], quality: 1 })
  if (r.canceled) return null
  const { uri, width } = r.assets[0], img = await ImageManipulator.manipulate(uri).resize({ width: Math.min(width || max, max) }).renderAsync()
  return (await img.saveAsync({ compress: 0.7, format: SaveFormat.JPEG })).uri
}
/** Saves a photo in the person's own private folder and returns its path. */
export async function sendPhoto(user: string, uri: string): Promise<string> {
  const path = `${user}/${Date.now()}-${Math.floor(Math.random() * 1e4)}.jpg`
  await must(db.storage.from('report-photos').upload(path, await (await fetch(uri)).arrayBuffer(), { contentType: 'image/jpeg' }))
  return path
}
