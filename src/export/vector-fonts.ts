import { BoundedLruCache, cacheKeyDigest, type BoundedCacheStats } from './bounded-cache';
import { getUsWeightClass, instanceFontAtWeight } from './font-instancer';
import { PLATFORM_DEFAULT_FONT, resolvePlatformFont } from '../fonts/platform-fonts';

export interface VectorFontManifestItem {
  family: string;
  weight: number;
  style?: 'normal' | 'italic';
  url?: string;
}

export const FONT_BYTES_MAX_ENTRIES = 32;
export const FONT_BYTES_MAX_BYTES = 32 * 1024 * 1024;
export const FONT_PREPARED_MAX_ENTRIES = 48;
export const FONT_PREPARED_MAX_BYTES = 48 * 1024 * 1024;

export interface FontCacheStats {
  rawBytes: BoundedCacheStats;
  preparedStaticFonts: BoundedCacheStats;
  webFontUrls: BoundedCacheStats;
  cssFontLoads: BoundedCacheStats;
  downloads: number;
  preparations: number;
}

export interface FontCacheStore {
  rawBytes: BoundedLruCache<ArrayBuffer>;
  preparedStaticFonts: BoundedLruCache<{ buffer: ArrayBuffer; instanced: boolean }>;
  webFontUrls: BoundedLruCache<Promise<string | null>>;
  cssFontLoads: BoundedLruCache<Promise<void>>;
  inFlightDownloads: Map<string, Promise<ArrayBuffer | null>>;
  downloads: number;
  preparations: number;
  clear(): void;
  getStats(): FontCacheStats;
}

export function createFontCacheStore(): FontCacheStore {
  const rawBytes = new BoundedLruCache<ArrayBuffer>({
    maxEntries: FONT_BYTES_MAX_ENTRIES,
    maxBytes: FONT_BYTES_MAX_BYTES,
    maxEntryBytes: 16 * 1024 * 1024,
  });
  const preparedStaticFonts = new BoundedLruCache<{ buffer: ArrayBuffer; instanced: boolean }>({
    maxEntries: FONT_PREPARED_MAX_ENTRIES,
    maxBytes: FONT_PREPARED_MAX_BYTES,
    maxEntryBytes: 16 * 1024 * 1024,
  });
  const webFontUrls = new BoundedLruCache<Promise<string | null>>({
    maxEntries: 128,
    maxBytes: 1024 * 1024,
  });
  const cssFontLoads = new BoundedLruCache<Promise<void>>({
    maxEntries: 128,
    maxBytes: 1024 * 1024,
  });
  const inFlightDownloads = new Map<string, Promise<ArrayBuffer | null>>();

  const store: FontCacheStore = {
    rawBytes,
    preparedStaticFonts,
    webFontUrls,
    cssFontLoads,
    inFlightDownloads,
    downloads: 0,
    preparations: 0,
    clear() {
      rawBytes.clear();
      preparedStaticFonts.clear();
      webFontUrls.clear();
      cssFontLoads.clear();
      inFlightDownloads.clear();
      store.downloads = 0;
      store.preparations = 0;
    },
    getStats() {
      return {
        rawBytes: rawBytes.getStats(),
        preparedStaticFonts: preparedStaticFonts.getStats(),
        webFontUrls: webFontUrls.getStats(),
        cssFontLoads: cssFontLoads.getStats(),
        downloads: store.downloads,
        preparations: store.preparations,
      };
    },
  };
  return store;
}

const defaultFontCacheStore = createFontCacheStore();

async function resolveWebFontUrl(
  family: string,
  weight: string | number,
  style: string,
  store: FontCacheStore,
): Promise<string | null> {
  const cleanFamily = family.split(',')[0].trim().replace(/^['"]|['"]$/g, '');
  if (!cleanFamily || /^(arial|helvetica|times|times new roman|courier|courier new|serif|sans-serif|monospace)$/i.test(cleanFamily)) return null;
  const numericWeight = Number(weight) || (String(weight).toLowerCase() === 'bold' ? 700 : 400);
  const key = `${cleanFamily}::${numericWeight}::${style}`;
  let request = store.webFontUrls.get(key);
  if (!request) {
    request = (async () => {
      try {
        const familyQuery = encodeURIComponent(cleanFamily).replace(/%20/g, '+');
        const axis = style === 'italic' ? `ital,wght@1,${numericWeight}` : `wght@${numericWeight}`;
        const response = await fetch(`https://fonts.googleapis.com/css2?family=${familyQuery}:${axis}&display=swap`, { mode: 'cors' });
        if (!response.ok) return null;
        const css = await response.text();
        const urls = [...css.matchAll(/url\(([^)]+)\)\s*format\(['"]?(?:woff2|truetype|opentype)/gi)];
        return urls.length ? urls[urls.length - 1][1].replace(/^['"]|['"]$/g, '') : null;
      } catch {
        return null;
      }
    })();
    store.webFontUrls.set(key, request, 128);
    void request.then(url => {
      if (!url && store.webFontUrls.peek(key) === request) store.webFontUrls.delete(key);
    });
  }
  return request;
}

export async function fetchFontBuffer(
  family: string,
  weight: string | number,
  style: string,
  fontUrl?: string | null,
  options?: { instanceVariableFonts?: boolean; fontCache?: FontCacheStore },
): Promise<{ buffer: ArrayBuffer; embedKey: string; syntheticOblique: boolean; syntheticBold: boolean } | null> {
  const store = options?.fontCache ?? defaultFontCacheStore;
  const numericWeight = Number(weight) || (String(weight).toLowerCase() === 'bold' ? 700 : 400);
  const platform = fontUrl ? null : resolvePlatformFont(family.split(',')[0].trim().replace(/^['"]|['"]$/g, ''),
    numericWeight, style === 'italic' ? 'italic' : 'normal');
  let sourceUrl = fontUrl || platform?.url || await resolveWebFontUrl(family, weight, style, store);
  const loadSource = async (url: string): Promise<ArrayBuffer | null> => {
    const cacheKey = cacheKeyDigest(url);
    const cached = store.rawBytes.get(cacheKey);
    if (cached) return cached;
    const inflight = store.inFlightDownloads.get(cacheKey);
    if (inflight) return inflight;
    let pending: Promise<ArrayBuffer | null> | null = null;
    pending = (async () => {
      try {
        store.downloads += 1;
        const response = await fetch(url, { mode: 'cors' });
        if (!response.ok) return null;
        const buffer = await response.arrayBuffer();
        // PDFKit's fontkit accepts WOFF2 directly. Keep its table structure intact.
        store.rawBytes.set(cacheKey, buffer, buffer.byteLength);
        return buffer;
      } catch {
        return null;
      } finally {
        if (store.inFlightDownloads.get(cacheKey) === pending) {
          store.inFlightDownloads.delete(cacheKey);
        }
      }
    })();
    store.inFlightDownloads.set(cacheKey, pending);
    return pending;
  };
  let buffer = sourceUrl ? await loadSource(sourceUrl) : null;
  if (!buffer && !fontUrl) {
    const fallback = resolvePlatformFont(PLATFORM_DEFAULT_FONT, numericWeight,
      style === 'italic' ? 'italic' : 'normal');
    if (fallback && fallback.url !== sourceUrl) {
      buffer = await loadSource(fallback.url);
      if (buffer) {
        console.warn(`[100Prints] Could not embed "${family}". Using fallback "${PLATFORM_DEFAULT_FONT}" in vector PDF.`);
        sourceUrl = fallback.url;
      }
    }
  }
  if (!buffer || !sourceUrl) return null;
  const sourceKey = cacheKeyDigest(sourceUrl);
  const embedKey = `${sourceKey}::${numericWeight}::${options?.instanceVariableFonts ? 'pin' : 'raw'}`;
  let preparedEntry = store.preparedStaticFonts.get(embedKey);
  if (!preparedEntry) {
    store.preparations += 1;
    const pinned = options?.instanceVariableFonts ? await instanceFontAtWeight(buffer, numericWeight) : null;
    preparedEntry = { buffer: pinned || buffer, instanced: !!pinned };
    store.preparedStaticFonts.set(embedKey, preparedEntry, preparedEntry.buffer.byteLength);
  }
  const { buffer: prepared, instanced } = preparedEntry;
  const actualWeight = getUsWeightClass(prepared);
  // A regular static face may need browser-like synthetic bold and italic.
  return {
    buffer: prepared.slice(0), embedKey,
    syntheticOblique: style === 'italic' && !/italic|oblique|ital,wght@1/i.test(sourceUrl),
    syntheticBold: numericWeight >= 600 && !instanced && actualWeight !== null && actualWeight < 600,
  };
}

export function clearFontCache(): void {
  defaultFontCacheStore.clear();
}
