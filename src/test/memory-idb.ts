/** An in-memory stand-in for lib/storage/idb, for tests (jsdom has no IndexedDB). */
const stores = new Map<string, Map<string, unknown>>();
const store = (name: string) => stores.get(name) ?? stores.set(name, new Map()).get(name)!;

export const memoryIdb = {
  get: async (name: string, key: string) => store(name).get(key),
  all: async (name: string) => [...store(name).values()],
  put: async (name: string, value: { id: string }) => void store(name).set(value.id, value),
  delete: async (name: string, key: string) => void store(name).delete(key),
  clear: async (name: string) => void store(name).clear(),
};
