import { forReading } from '../store.js';

const cache = new Map();

async function fetchJson(name) {
  if (!cache.has(name)) {
    const promise = fetch(import.meta.env.BASE_URL + 'data/' + name + '.json')
      .then(res => {
        if (!res.ok) throw new Error('Failed to load ' + name);
        return res.json();
      })
      .catch(err => {
        cache.delete(name);
        throw err;
      });
    cache.set(name, promise);
  }
  return cache.get(name);
}

export async function loadWorldlines() {
  const data = await fetchJson('worldlines');
  return data.worldlines.map(forReading);
}

export async function loadAnswerCollections() {
  const data = await fetchJson('answer-collections');
  return data.collections ?? [];
}

export async function loadAuditSample() {
  return fetchJson('audit-sample');
}
