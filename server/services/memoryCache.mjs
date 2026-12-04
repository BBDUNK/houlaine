export function memoryCache(limit) {
  const entries = new Map();
  return {
    get(key) {
      const entry = entries.get(key);
      if (!entry) return undefined;
      entries.delete(key);
      if (entry.expires <= Date.now()) return undefined;
      entries.set(key, entry);
      return entry.value;
    },
    put(key, value, lifetime) {
      entries.delete(key);
      entries.set(key, { value, expires: Date.now() + lifetime });
      if (entries.size > limit) entries.delete(entries.keys().next().value);
    }
  };
}
