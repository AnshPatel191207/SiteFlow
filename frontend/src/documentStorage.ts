import * as FS from 'expo-file-system/legacy';

function pathFor(id: string) {
  if (!FS.documentDirectory) throw new Error('Document storage unavailable');
  return FS.documentDirectory + 'siteflow-file-' + encodeURIComponent(id);
}
export function storeFile(id: string, base64: string) {
  return FS.writeAsStringAsync(pathFor(id), base64, { encoding: FS.EncodingType.Base64 });
}
export function readFile(id: string) {
  return FS.readAsStringAsync(pathFor(id), { encoding: FS.EncodingType.Base64 });
}
export function removeFile(id: string) {
  return FS.deleteAsync(pathFor(id), { idempotent: true });
}
