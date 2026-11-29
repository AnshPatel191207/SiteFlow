export interface PreviewDocument {
  title: string;
  html: string;
  share: () => Promise<void>;
}
let current: PreviewDocument | null = null;
const listeners = new Set<() => void>();
export function showDocumentPreview(document: PreviewDocument | null) {
  current = document;
  listeners.forEach(listener => listener());
}
export const getPreview = () => current;
export function subscribePreview(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
