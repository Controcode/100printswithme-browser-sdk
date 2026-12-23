/**
 * Bounded LRU cache and key-digest utilities for Vector PDF export resources.
 *
 * Enforces both entry-count and byte-size limits so static assets stay warm
 * across records while unique personalized photos or dynamic shadows never grow
 * memory unboundedly.
 */

export interface BoundedCacheStats {
  entries: number;
  totalBytes: number;
  maxEntries: number;
  maxBytes: number;
  hits: number;
  misses: number;
  evictions: number;
}

export interface BoundedLruOptions<V> {
  maxEntries: number;
  maxBytes: number;
  /** Skip caching individual entries larger than this byte limit (defaults to maxBytes). */
  maxEntryBytes?: number;
  onEvict?: (value: V, key: string) => void;
}

interface CacheRecord<V> {
  value: V;
  bytes: number;
}

export class BoundedLruCache<V> {
  private readonly map = new Map<string, CacheRecord<V>>();
  private readonly maxEntries: number;
  private readonly maxBytes: number;
  private readonly maxEntryBytes: number;
  private readonly onEvict?: (value: V, key: string) => void;
  private totalBytes = 0;
  private hits = 0;
  private misses = 0;
  private evictions = 0;

  constructor(options: BoundedLruOptions<V>) {
    this.maxEntries = Math.max(1, options.maxEntries);
    this.maxBytes = Math.max(1, options.maxBytes);
    this.maxEntryBytes = Math.max(1, options.maxEntryBytes ?? this.maxBytes);
    this.onEvict = options.onEvict;
  }

  has(key: string): boolean {
    return this.map.has(key);
  }

  /** Read without recording a hit/miss or changing LRU recency. */
  peek(key: string): V | undefined {
    return this.map.get(key)?.value;
  }

  get(key: string): V | undefined {
    const rec = this.map.get(key);
    if (!rec) {
      this.misses += 1;
      return undefined;
    }
    this.hits += 1;
    // Refresh recency in Map iteration order (O(1)).
    this.map.delete(key);
    this.map.set(key, rec);
    return rec.value;
  }

  set(key: string, value: V, bytes: number): boolean {
    const safeBytes = Math.max(0, Math.ceil(Number.isFinite(bytes) ? bytes : 0));
    if (safeBytes > this.maxEntryBytes || safeBytes > this.maxBytes) {
      // Do not flush reusable cached items for one giant personalized entry.
      return false;
    }

    const existing = this.map.get(key);
    if (existing) {
      this.totalBytes -= existing.bytes;
      this.map.delete(key);
      if (existing.value !== value) {
        try { this.onEvict?.(existing.value, key); } catch { /* ignore cleanup error */ }
      }
    }

    while (this.map.size >= this.maxEntries || this.totalBytes + safeBytes > this.maxBytes) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey === undefined) break;
      this.evictKey(oldestKey, true);
    }

    this.map.set(key, { value, bytes: safeBytes });
    this.totalBytes += safeBytes;
    return true;
  }

  delete(key: string): boolean {
    if (!this.map.has(key)) return false;
    this.evictKey(key, false);
    return true;
  }

  clear(): void {
    if (this.onEvict) {
      for (const [key, rec] of this.map.entries()) {
        try { this.onEvict(rec.value, key); } catch { /* ignore cleanup error */ }
      }
    }
    this.map.clear();
    this.totalBytes = 0;
  }

  recordHit(): void {
    this.hits += 1;
  }

  recordMiss(): void {
    this.misses += 1;
  }

  getStats(): BoundedCacheStats {
    return {
      entries: this.map.size,
      totalBytes: this.totalBytes,
      maxEntries: this.maxEntries,
      maxBytes: this.maxBytes,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
    };
  }

  private evictKey(key: string, countAsEviction: boolean): void {
    const rec = this.map.get(key);
    if (!rec) return;
    this.map.delete(key);
    this.totalBytes = Math.max(0, this.totalBytes - rec.bytes);
    if (countAsEviction) this.evictions += 1;
    try { this.onEvict?.(rec.value, key); } catch { /* ignore cleanup error */ }
  }
}

const KEY_DIGEST_THRESHOLD = 256;

/**
 * Normalizes potentially large cache keys (e.g., Base64 data URLs or large SVGs)
 * into a compact fixed-size digest so huge personalized strings are never
 * pinned as Map keys after their payload is evicted.
 */
export function cacheKeyDigest(rawKey: string): string {
  if (rawKey.length <= KEY_DIGEST_THRESHOLD) return rawKey;

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < rawKey.length; i++) {
    const code = rawKey.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ ((code << 5) | (code >>> 11)), 0x85ebca6b) >>> 0;
  }
  const head = rawKey.slice(0, 24);
  const tail = rawKey.slice(-16);
  return `#dg:${rawKey.length}:${h1.toString(16)}:${h2.toString(16)}:${head}|${tail}`;
}
