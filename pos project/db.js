// db.js — simple IndexedDB wrapper for matches, bets, customers
const Db = (function(){
  const DB_NAME = 'fbpos_db_v1';
  const DB_VERSION = 1;
  let db = null;

  function openDb(){
    return new Promise((resolve, reject) => {
      if (db) return resolve(db);
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onerror = e => reject(e);
      req.onupgradeneeded = e => {
        const idb = e.target.result;
        if (!idb.objectStoreNames.contains('matches')) {
          const s = idb.createObjectStore('matches', { keyPath: 'id', autoIncrement: true });
          s.createIndex('date', 'date', { unique: false });
        }
        if (!idb.objectStoreNames.contains('bets')) {
          const s = idb.createObjectStore('bets', { keyPath: 'id', autoIncrement: true });
          s.createIndex('match_id', 'match_id', { unique: false });
        }
        if (!idb.objectStoreNames.contains('customers')) {
          idb.createObjectStore('customers', { keyPath: 'id', autoIncrement: true });
        }
      };
      req.onsuccess = e => {
        db = e.target.result;
        resolve(db);
      };
    });
  }

  function tx(storeName, mode='readonly'){
    return openDb().then(database => database.transaction(storeName, mode).objectStore(storeName));
  }

  async function add(storeName, data){
    const store = await tx(storeName, 'readwrite');
    return new Promise((res, rej) => {
      const r = store.add(data);
      r.onsuccess = ev => res(ev.target.result);
      r.onerror = e => rej(e);
    });
  }

  async function put(storeName, data){
    const store = await tx(storeName, 'readwrite');
    return new Promise((res, rej) => {
      const r = store.put(data);
      r.onsuccess = ev => res(ev.target.result);
      r.onerror = e => rej(e);
    });
  }

  async function getAll(storeName){
    const store = await tx(storeName, 'readonly');
    return new Promise((res, rej) => {
      const r = store.getAll();
      r.onsuccess = e => res(e.target.result);
      r.onerror = e => rej(e);
    });
  }

  async function getByIndex(storeName, indexName, key){
    const store = await tx(storeName, 'readonly');
    return new Promise((res, rej) => {
      const idx = store.index(indexName);
      const r = idx.getAll(key);
      r.onsuccess = e => res(e.target.result);
      r.onerror = e => rej(e);
    });
  }

  async function del(storeName, key){
    const store = await tx(storeName, 'readwrite');
    return new Promise((res, rej) => {
      const r = store.delete(key);
      r.onsuccess = () => res(true);
      r.onerror = e => rej(e);
    });
  }

  return { openDb, add, put, getAll, getByIndex, del };
})();