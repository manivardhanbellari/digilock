// An express-rate-limit Store kept in MongoDB, so every server instance shares
// one count per client. Each limiter gets its own prefix in one collection.
import mongoose from "mongoose";

const COLLECTION = "ratelimits";
const indexes = new WeakMap();

// Expired windows are deleted by MongoDB's TTL monitor (it runs about once a minute)
function ensureIndex(collection) {
  if (!indexes.has(collection)) {
    indexes.set(collection, collection.createIndex({ resetTime: 1 }, { expireAfterSeconds: 0 }).catch((error) => {
      indexes.delete(collection);
      throw error;
    }));
  }
  return indexes.get(collection);
}

export class MongoStore {
  localKeys = false;

  constructor({ prefix, connection = mongoose.connection, collectionName = COLLECTION } = {}) {
    if (!prefix) throw new Error("MongoStore needs a prefix, one per limiter");
    this.prefix = `${prefix}:`;
    this.connection = connection;
    this.collectionName = collectionName;
  }

  get collection() {
    return this.connection.collection(this.collectionName);
  }

  init(options) {
    this.windowMs = options.windowMs;
    return ensureIndex(this.collection);
  }

  async get(key) {
    const doc = await this.collection.findOne({ _id: this.prefix + key });
    if (!doc || doc.resetTime <= new Date()) return undefined;
    return { totalHits: doc.totalHits, resetTime: doc.resetTime };
  }

  // One atomic update: start a new window if there is none or it has ended, else add one.
  // $$NOW is the database's clock, so instances with skewed clocks still agree.
  async increment(key, attempt = 0) {
    const expired = { $or: [{ $not: ["$resetTime"] }, { $lte: ["$resetTime", "$$NOW"] }] };
    try {
      const doc = await this.collection.findOneAndUpdate(
        { _id: this.prefix + key },
        [{
          $set: {
            totalHits: { $cond: [expired, 1, { $add: ["$totalHits", 1] }] },
            resetTime: { $cond: [expired, { $add: ["$$NOW", this.windowMs] }, "$resetTime"] },
          },
        }],
        { upsert: true, returnDocument: "after" },
      );
      const result = doc?.value !== undefined && doc?.ok !== undefined ? doc.value : doc;
      return { totalHits: result.totalHits, resetTime: result.resetTime };
    } catch (error) {
      // Two first hits at once can both try to insert; the loser retries as an update
      if (error.code === 11000 && attempt < 2) return this.increment(key, attempt + 1);
      throw error;
    }
  }

  async decrement(key) {
    await this.collection.updateOne({ _id: this.prefix + key, resetTime: { $gt: new Date() }, totalHits: { $gt: 0 } }, { $inc: { totalHits: -1 } });
  }

  async resetKey(key) {
    await this.collection.deleteOne({ _id: this.prefix + key });
  }

  async resetAll() {
    const escaped = this.prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    await this.collection.deleteMany({ _id: { $regex: `^${escaped}` } });
  }
}
