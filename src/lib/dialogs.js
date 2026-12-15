// Promise-based dialogs and toasts that any module can call, including ones
// outside React (such as the API client). <DialogHost /> renders them.

let host = null;
const pending = [];

export function attachDialogHost(handlers) {
  host = handlers;
  while (pending.length) pending.shift()(host);
  return () => {
    if (host === handlers) host = null;
  };
}

const withHost = (call) => (host ? call(host) : new Promise((resolve) => pending.push((h) => resolve(call(h)))));

/**
 * Asks the person to confirm an action. Resolves to true or false.
 * @param {{ title: string, message?: string, confirmLabel?: string, tone?: "danger" | "primary" }} options
 */
export const confirmAction = (options) => withHost((h) => h.confirm(options));

/**
 * Asks for a two-step (authenticator or recovery) code. Resolves to the code, or "" if cancelled.
 * @param {{ title?: string, message?: string }} [options]
 */
export const askForCode = (options = {}) => withHost((h) => h.askCode(options));

/**
 * Shows a short message that disappears by itself.
 * @param {string} message
 * @param {"success" | "error" | "info"} [tone]
 */
export function toast(message, tone = "success") {
  if (host) host.toast(message, tone);
}
