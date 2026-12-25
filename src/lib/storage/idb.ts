import { OFFLINE_DB } from "@/constants/storage-keys";

/**
 * A very small wrapper over IndexedDB, used for claims waiting to upload
 * (their photos do not fit in plain storage). Every call rejects when the
 * browser has no IndexedDB; callers treat that as "nothing saved".
 */
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not available"));
      return;
    }
    const request = indexedDB.open(OFFLINE_DB.name, OFFLINE_DB.version);
    request.onupgradeneeded = () => {
      for (const store of [OFFLINE_DB.outbox, OFFLINE_DB.cache]) {
        if (!request.result.objectStoreNames.contains(store)) {
          request.result.createObjectStore(store, { keyPath: "id" });
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB failed"));
  });
}

async function run<T>(
  store: string,
  mode: IDBTransactionMode,
  action: (objectStore: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const database = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction(store, mode);
      const request = action(transaction.objectStore(store));
      transaction.oncomplete = () => resolve(request.result);
      transaction.onerror = () => reject(transaction.error ?? new Error("IndexedDB failed"));
      transaction.onabort = () => reject(transaction.error ?? new Error("IndexedDB aborted"));
    });
  } finally {
    database.close();
  }
}

export const idb = {
  get: <T>(store: string, key: string) =>
    run<T | undefined>(store, "readonly", (s) => s.get(key) as IDBRequest<T | undefined>),
  all: <T>(store: string) => run<T[]>(store, "readonly", (s) => s.getAll() as IDBRequest<T[]>),
  put: (store: string, value: unknown) => run(store, "readwrite", (s) => s.put(value)),
  delete: (store: string, key: string) => run(store, "readwrite", (s) => s.delete(key)),
  clear: (store: string) => run(store, "readwrite", (s) => s.clear()),
};
