import { api, LONG_TIMEOUT } from "./api";

const EXPIRING_SOON_DAYS = 60;

const categoryEmotions = {
  Identity: "trust", Education: "intelligence", Health: "safety", Finance: "professional",
  Vehicle: "success", Property: "professional", Family: "family", Others: "professional",
};

export function getStatus(expiryDate, now = new Date()) {
  if (!expiryDate) return "No expiry";
  const [year, month, day] = expiryDate.split("-").map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const days = (Date.UTC(year, month - 1, day) - today) / 86400000;
  if (days < 0) return "Expired";
  if (days === 0) return "Expires today";
  if (days <= EXPIRING_SOON_DAYS) return `Expires in ${days} day${days === 1 ? "" : "s"}`;
  return "Current";
}

// Hides all but the last four letters and digits
export function maskNumber(number) {
  const visibleFrom = [...number].length > 4 ? number.length - 4 : number.length;
  return number.slice(0, visibleFrom).replace(/[^\s-]/g, "X") + (visibleFrom === number.length ? "" : number.slice(visibleFrom));
}

// Adds what the pages display to a document returned by the server
export function toViewDocument(document) {
  const expiry = document.expiryDate || "No expiry";
  return {
    ...document,
    expiry,
    status: getStatus(document.expiryDate),
    emotion: categoryEmotions[document.category],
    fields: {
      ...Object.fromEntries(document.customFields.map(({ name, value }) => [name, value])),
      "Document Number": document.number,
      "Issue Date": document.issueDate,
      "Expiry Date": expiry,
    },
  };
}

const url = (id) => `/documents/${encodeURIComponent(id)}`;
const upload = { timeout: LONG_TIMEOUT };

export const documentService = {
  create: (form, ownerId) => api.post("/documents", form, { ...upload, params: { owner: ownerId } }),
  update: (id, form) => api.put(url(id), form, upload),
  extract: (form) => api.post("/documents/extract", form, upload),
  ask: (id, body) => api.post(`${url(id)}/ask`, { ...body, consent: true }, upload),
  getFile: (id, version) => api.get(`${url(id)}/file`, { ...upload, responseType: "blob", params: { version } }),
  remove: (id) => api.delete(url(id)),
};
