// Documents saved on this device, encrypted with a passphrase that is never stored
const DB_NAME = "diginest-offline";
const ITERATIONS = 600_000;

const request = (req) =>
  new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

async function store(mode, query) {
  const open = indexedDB.open(DB_NAME, 1);
  open.onupgradeneeded = () => open.result.createObjectStore("documents", { keyPath: "id" });
  const db = await request(open);
  try {
    return await request(query(db.transaction("documents", mode).objectStore("documents")));
  } finally {
    db.close();
  }
}

async function deriveKey(passphrase, salt) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function seal(key, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  return { iv, data: await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, data) };
}
const unseal = (key, { iv, data }) => crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);

export async function saveOffline(document, fileBlob, passphrase) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await deriveKey(passphrase, salt);
  const { id, title, category, fields } = document;
  const details = await seal(key, new TextEncoder().encode(JSON.stringify({ title, category, fields, fileType: fileBlob?.type })));
  const file = fileBlob ? await seal(key, await fileBlob.arrayBuffer()) : null;
  await store("readwrite", (documents) => documents.put({ id, salt, details, file }));
}

export const countOffline = () => store("readonly", (documents) => documents.count());
export const clearOffline = () => store("readwrite", (documents) => documents.clear());

// Opens every document that this passphrase unlocks
export async function openOffline(passphrase) {
  const records = await store("readonly", (documents) => documents.getAll());
  const opened = await Promise.all(
    records.map(async ({ id, salt, details, file }) => {
      try {
        const key = await deriveKey(passphrase, salt);
        const info = JSON.parse(new TextDecoder().decode(await unseal(key, details)));
        return { id, ...info, file: file ? new Blob([await unseal(key, file)], { type: info.fileType }) : null };
      } catch {
        return null; // saved with a different passphrase
      }
    }),
  );
  return opened.filter(Boolean);
}
