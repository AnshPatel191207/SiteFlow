async function access<T>(mode: IDBTransactionMode, operation: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('siteflow-documents', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('files');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => resolve(open.result);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction('files', mode);
      const request = operation(tx.objectStore('files'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error || request.error);
    });
  } finally { db.close(); }
}
export const storeFile = (id: string, data: string) => access('readwrite', store => store.put(data, id));
export const removeFile = (id: string) => access('readwrite', store => store.delete(id));
export async function readFile(id: string): Promise<string> {
  const data = await access('readonly', store => store.get(id));
  if (typeof data !== 'string') throw new Error('File content unavailable');
  return data;
}
