import mongoose from "mongoose";

// An error whose message is safe to show to the user
export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const fail = (status, message, code) => {
  throw new HttpError(status, message, code);
};

// Express 4 doesn't catch errors from async handlers by itself
export const handle = (handler) => async (req, res, next) => {
  try {
    await handler(req, res, next);
  } catch (error) {
    next(error);
  }
};

// Requiring strings also stops MongoDB operators such as {"$ne": null} reaching a query.
export function text(value, label, { max = 200, optional = false } = {}) {
  if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
    return optional ? "" : fail(400, `${label} is required`);
  }
  if (typeof value !== "string") fail(400, `${label} is not valid`);
  const trimmed = value.trim();
  if (trimmed.length > max) fail(400, `${label} is too long`);
  return trimmed;
}

export function email(value) {
  const address = text(value, "Email", { max: 254 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) fail(400, "Please provide a valid email");
  return address;
}

export function oneOf(value, options, label) {
  return options.includes(value) ? value : fail(400, `Please choose a valid ${label}`);
}

export function integer(value, label, min, max) {
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) fail(400, `${label} must be from ${min} to ${max}`);
  return number;
}

export function calendarDate(value, label) {
  const date = text(value, label);
  const parsed = new Date(`${date}T00:00:00Z`);
  const valid = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(date);
  return valid ? date : fail(400, `${label} is not a valid date`);
}

export const isId = (value) => typeof value === "string" && mongoose.isObjectIdOrHexString(value);

// Finds a record by id that also matches the filter, or responds with 404
export async function findOr404(Model, id, filter, label = "Item") {
  const record = isId(id) ? await Model.findOne({ ...filter, _id: id }) : null;
  return record || fail(404, `${label} not found`);
}
