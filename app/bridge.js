/* Inside the iPhone app the page's storage is a file on the phone, kept by KaashApp.swift.
   This gives the page the same small interface it uses on the web. */
(() => {
  const h = window.webkit.messageHandlers;
  const isO = v => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (a, b) => { const o = { ...(isO(a) ? a : {}) }; for (const k in b) o[k] = isO(b[k]) ? merge(o[k], b[k]) : b[k]; return o };
  const copy = v => JSON.parse(JSON.stringify(v));
  let docs = null; const subs = [];
  const snap = () => ({ metadata: { fromCache: false }, docs: Object.keys(docs).map(id => ({ id, data: () => copy(docs[id]) })) });
  const commit = async next => {
    try { await h.store.postMessage({ op: 'save', json: JSON.stringify(next) }) } catch (e) { throw { code: 'unavailable', message: String(e) } }
    docs = next; subs.forEach(f => f(snap()));
  };
  const doc = id => ({
    get: async () => ({ exists: id in docs, data: () => id in docs ? copy(docs[id]) : undefined }),
    set: v => commit({ ...docs, [id]: copy(v) }),
    update: v => id in docs ? commit({ ...docs, [id]: merge(docs[id], copy(v)) }) : Promise.reject({ code: 'invalid_argument' }),
    delete: () => { const n = { ...docs }; delete n[id]; return commit(n) }
  });
  const load = (async () => { docs = JSON.parse(await h.store.postMessage({ op: 'load' })) })();
  const db = { collection: () => ({ doc, onSnapshot: f => { subs.push(f); setTimeout(() => f(snap()), 0) } }) };
  window.kaashHost = { use: async n => {
    if (n === 'db') { await load; return db }
    if (n === 'user') return { id: async () => 'me' };
    if (n === 'downloads') return { save: o => h.share.postMessage({ filename: o.filename, data: o.data }) };
    return null;
  } };
  window.kaashInbox = {
    list: async () => JSON.parse(await h.store.postMessage({ op: 'inbox' })),
    done: keys => h.store.postMessage({ op: 'inboxDone', keys })
  };
})();
