/* Sauvegarde locale dans IndexedDB. Aucune donnée ne quitte l'appareil. */
const BASE = 'amenagement-maison';

function ouvrir() {
  return new Promise((ok, non) => {
    const r = indexedDB.open(BASE, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('courant');
      r.result.createObjectStore('versions', { keyPath: 'id', autoIncrement: true });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => non(r.error);
    r.onblocked = () => non(new Error('Base bloquée par un autre onglet.'));
  });
}

let base = null;
async function action(magasin, mode, fn) {
  base = base || await ouvrir();
  return new Promise((ok, non) => {
    const t = base.transaction(magasin, mode);
    const r = fn(t.objectStore(magasin));
    t.oncomplete = () => ok(r.result);
    t.onerror = () => non(t.error);
    t.onabort = () => non(t.error);
  });
}

export const lireCourant = () => action('courant', 'readonly', (s) => s.get('projet'));
export const ecrireCourant = (projet) => action('courant', 'readwrite', (s) => s.put(projet, 'projet'));
export const listerVersions = () => action('versions', 'readonly', (s) => s.getAll());
export const ajouterVersion = (v) => action('versions', 'readwrite', (s) => s.add(v));
export const supprimerVersion = (id) => action('versions', 'readwrite', (s) => s.delete(id));

export function demanderPersistance() {
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
