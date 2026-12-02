/**
 * @fileoverview Lightweight in-memory Least Recently Used (LRU) cache.
 */

/**
 * Fixed-capacity in-memory LRU cache backed by JavaScript Map insertion order.
 */
export class SimpleLRU {
  /**
   * Creates an LRU cache instance.
   *
   * @param {number} [max=50] - Maximum number of entries retained in cache.
   */
  constructor(max = 50) {
    this.max = max;
    this.cache = new Map();
  }

  /**
   * Retrieves a cached entry and promotes it to most-recently-used.
   *
   * @param {string} key - Cache lookup key.
   * @returns {*} Cached value or null when absent.
   */
  get(key) {
    if (!this.cache.has(key)) return null;
    const value = this.cache.get(key);
    this.cache.delete(key);
    this.cache.set(key, value);
    return value;
  }

  /**
   * Inserts or updates a cached entry, evicting the oldest entry if capacity is full.
   *
   * @param {string} key - Cache entry key.
   * @param {*} value - Value to store.
   * @returns {void}
   */
  set(key, value) {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.max) {
      const firstKey = this.cache.keys().next().value;
      this.cache.delete(firstKey);
    }
    this.cache.set(key, value);
  }

  /**
   * Clears all cached entries.
   *
   * @returns {void}
   */
  clear() {
    this.cache.clear();
  }
}
