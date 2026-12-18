import type { DirectoryHandle } from '../campaigns/localFolder';

/** Merkt sich den zuletzt gewählten Ordner (nur File System Access API), damit er nach dem Neuladen nicht erneut gesucht werden muss. */
const DATABASE = 'map-presenter-folder';
const STORE = 'handles';
const KEY = 'campaigns-folder';

export async function loadFolderHandle(): Promise<DirectoryHandle | undefined> {
  try {
    const database = await openDatabase();
    return await new Promise((resolve, reject) => {
      const request = database.transaction(STORE, 'readonly').objectStore(STORE).get(KEY);
      request.onsuccess = () => resolve(request.result ?? undefined);
      request.onerror = () => reject(request.error);
    });
  } catch { return undefined; }
}

export async function saveFolderHandle(handle: DirectoryHandle | undefined): Promise<void> {
  try {
    const database = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(STORE, 'readwrite');
      if (handle) transaction.objectStore(STORE).put(handle, KEY); else transaction.objectStore(STORE).delete(KEY);
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
  } catch { /* Merken ist optional */ }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
