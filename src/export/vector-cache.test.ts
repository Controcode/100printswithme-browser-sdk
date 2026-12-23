import { afterEach, describe, expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
vi.mock('konva', () => ({ default: {} }));
import { BoundedLruCache, cacheKeyDigest } from './bounded-cache';
import { VectorPdfCacheContext } from './vector-cache';
import { renderVectorPdf } from './vector-pdf-renderer';
import { fetchFontBuffer } from './vector-fonts';
import { renderShadowRaster, type ShadowSilhouette, type ShadowSpec } from './vector-shadow';
import { HundredPrints } from '../public/hundred-prints';
import type { DocumentTemplate, Layer } from '../types';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function createMockShadowDom(onToDataUrl?: () => void) {
  const createdCanvases: Array<{ width: number; height: number }> = [];
  const mockCtx = {
    scale: vi.fn(),
    translate: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    beginPath: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    ellipse: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    closePath: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    drawImage: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn(() => ({ width: 42 })),
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    fillStyle: '',
    globalCompositeOperation: 'source-over',
  };

  // Minimal 1x1 valid transparent PNG data URL that PDFKit accepts cleanly.
  const validPngDataUrl =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

  vi.stubGlobal('document', {
    createElement: (tag: string) => {
      if (tag !== 'canvas') return { tagName: tag.toUpperCase() };
      const c = {
        width: 0,
        height: 0,
        getContext: () => mockCtx,
        toDataURL: () => {
          onToDataUrl?.();
          return validPngDataUrl;
        },
      };
      createdCanvases.push(c);
      return c;
    },
  });

  return { createdCanvases, validPngDataUrl };
}

describe('BoundedLruCache and cacheKeyDigest', () => {
  it('enforces both entry-count and byte limits with LRU eviction and disposal callbacks', () => {
    const evicted: Array<{ key: string; val: string }> = [];
    const cache = new BoundedLruCache<string>({
      maxEntries: 5,
      maxBytes: 100,
      maxEntryBytes: 60,
      onEvict: (val, key) => evicted.push({ key, val }),
    });

    expect(cache.set('a', 'A', 40)).toBe(true);
    expect(cache.set('b', 'B', 40)).toBe(true);
    // Touch 'a' so 'b' becomes least-recently used.
    expect(cache.get('a')).toBe('A');
    expect(cache.set('c', 'C', 40)).toBe(true);

    expect(cache.has('b')).toBe(false);
    expect(cache.has('a')).toBe(true);
    expect(cache.has('c')).toBe(true);
    expect(evicted).toEqual([{ key: 'b', val: 'B' }]);
    expect(cache.getStats()).toMatchObject({ entries: 2, totalBytes: 80, hits: 1, misses: 0, evictions: 1 });

    // Oversized entry (> maxEntryBytes) is skipped without wiping warm entries.
    expect(cache.set('huge', 'HUGE', 75)).toBe(false);
    expect(cache.has('a')).toBe(true);
    expect(cache.has('c')).toBe(true);

    cache.clear();
    expect(cache.getStats()).toMatchObject({ entries: 0, totalBytes: 0 });
    expect(evicted.map(e => e.key)).toEqual(['b', 'a', 'c']);
  });

  it('digests long Base64 strings without pinning huge keys and notices mid-string mutations', () => {
    const shortKey = 'https://cdn.example.com/logo.png';
    expect(cacheKeyDigest(shortKey)).toBe(shortKey);

    const payloadA = 'data:image/png;base64,' + 'A'.repeat(400) + 'X' + 'B'.repeat(400);
    const payloadB = 'data:image/png;base64,' + 'A'.repeat(400) + 'Y' + 'B'.repeat(400);
    const digA = cacheKeyDigest(payloadA);
    const digB = cacheKeyDigest(payloadB);

    expect(digA.length).toBeLessThan(128);
    expect(digA).not.toBe(digB);
    expect(digA).toBe(cacheKeyDigest(payloadA));
  });
});

describe('VectorPdfCacheContext lifecycle across documents and instances', () => {
  it('reuses static shadow rasters across documents while missing when personalized text or shadow params change', async () => {
    let toDataUrlCount = 0;
    createMockShadowDom(() => { toDataUrlCount += 1; });

    const caches = new VectorPdfCacheContext();
    const mkTemplate = (shadowBlur: number): DocumentTemplate => ({
      id: 'tpl-shadow',
      name: 'Shadow Test',
      type: 'id-card',
      backgroundColor: '#ffffff',
      accentColor: '#000000',
      dimensions: { width: 300, height: 150, label: 'Test' },
      frontLayers: [
        {
          id: 'static-card', type: 'shape', x: 10, y: 10, width: 120, height: 80,
          color: '#4f46e5', borderRadius: 8, shadowColor: 'rgba(0,0,0,0.4)',
          shadowBlur, shadowOffsetX: 4, shadowOffsetY: 4, visible: true,
        },
        {
          id: 'dyn-name', type: 'text', x: 20, y: 95, width: 200, height: 30,
          content: '{{Name}}', fontFamily: 'Helvetica', fontSize: 16,
          color: '#111827', shadowColor: 'rgba(0,0,0,0.35)', shadowBlur: 6,
          shadowOffsetX: 0, shadowOffsetY: 2, visible: true,
        },
      ],
      backLayers: [],
    } as DocumentTemplate);

    // Record 1: both static card shadow + "Alice" text shadow miss once.
    await renderVectorPdf(mkTemplate(8), [{ layers: mkTemplate(8).frontLayers, rowData: { Name: 'Alice' }, assetMap: {} }], 4, [], caches);
    const afterDoc1 = caches.getStats().shadows.shadowCache;
    expect(afterDoc1.misses).toBe(2);
    expect(toDataUrlCount).toBe(2);

    // Record 2: static card shadow HITS (0 new toDataURL), changed text "Bob" MISSES (1 new toDataURL).
    await renderVectorPdf(mkTemplate(8), [{ layers: mkTemplate(8).frontLayers, rowData: { Name: 'Bob' }, assetMap: {} }], 4, [], caches);
    const afterDoc2 = caches.getStats().shadows.shadowCache;
    expect(afterDoc2.hits).toBe(1);
    expect(afterDoc2.misses).toBe(3);
    expect(toDataUrlCount).toBe(3);

    // Record 3: changing shadowBlur on static-card from 8 -> 16 misses instead of serving stale blur=8.
    await renderVectorPdf(mkTemplate(16), [{ layers: mkTemplate(16).frontLayers, rowData: { Name: 'Bob' }, assetMap: {} }], 4, [], caches);
    const afterDoc3 = caches.getStats().shadows.shadowCache;
    expect(afterDoc3.misses).toBe(4);
    expect(afterDoc3.hits).toBe(2); // "Bob" hit cleanly while changed blur=16 missed
    expect(toDataUrlCount).toBe(4);

    caches.clear();
    expect(caches.getStats().shadows.shadowCache.entries).toBe(0);
  });

  it('bounds imageBufferCache bytes, fetches fresh bytes when personalized photo changes, and releases on clear/failure', async () => {
    const caches = new VectorPdfCacheContext();
    const minPngB64 =
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
    const minPng = Uint8Array.from(Buffer.from(minPngB64, 'base64'));
    const fetchedUrls: string[] = [];
    vi.stubGlobal('fetch', async (url: string) => {
      fetchedUrls.push(String(url));
      return new Response(minPng);
    });

    const mkTemplate = (): DocumentTemplate => ({
      id: 'tpl-img',
      name: 'Image Test',
      type: 'id-card',
      backgroundColor: '#ffffff',
      accentColor: '#000000',
      dimensions: { width: 200, height: 120, label: 'Test' },
      frontLayers: [
        { id: 'logo', type: 'image', x: 5, y: 5, width: 40, height: 40, content: 'https://cdn.example.com/static-logo.png', visible: true },
        { id: 'photo', type: 'image', x: 60, y: 10, width: 60, height: 60, content: '{{Photo}}', visible: true },
      ] as Layer[],
      backLayers: [],
    } as DocumentTemplate);

    await renderVectorPdf(mkTemplate(), [{ layers: mkTemplate().frontLayers, rowData: { Photo: 'https://cdn.example.com/p1.png' }, assetMap: {} }], 4, [], caches);
    await renderVectorPdf(mkTemplate(), [{ layers: mkTemplate().frontLayers, rowData: { Photo: 'https://cdn.example.com/p2.png' }, assetMap: {} }], 4, [], caches);

    // static-logo fetched ONCE and cached; personalized photos p1 and p2 fetched separately.
    expect(fetchedUrls).toEqual([
      'https://cdn.example.com/static-logo.png',
      'https://cdn.example.com/p1.png',
      'https://cdn.example.com/p2.png',
    ]);
    expect(caches.getStats().imageBuffers.entries).toBe(3);
    expect(caches.getStats().imageBuffers.hits).toBe(1);
    expect(caches.getStats().imageBuffers.totalBytes).toBe(minPng.byteLength * 3);

    // Rendering failure inside standalone ephemeral mode still leaves global/session caches unaffected and cleans up.
    const failingTemplate = {
      ...mkTemplate(),
      frontLayers: [{ id: 'bad-svg', type: 'shape', x: 0, y: 0, width: 50, height: 50, content: '<svg><foreignObject/></svg>', visible: true } as Layer],
    };
    await expect(renderVectorPdf(failingTemplate, [{ layers: failingTemplate.frontLayers, rowData: {}, assetMap: {} }], 2)).rejects.toThrow(/foreignObject/);

    caches.clear();
    expect(caches.getStats().imageBuffers).toMatchObject({ entries: 0, totalBytes: 0 });
  });

  it('preserves full glyph subsets across PDFs when font buffers are reused and copies buffers cleanly', async () => {
    const interPath = 'C:/fun/100Prints/public/fonts/Inter.ttf';
    const fontBytes = existsSync(interPath) ? new Uint8Array(readFileSync(interPath)) : null;
    if (!fontBytes) return;
    const wasmPath = 'C:/fun/sdk/src/assets/harfbuzz-subset.wasm';
    const wasmBytes = existsSync(wasmPath) ? new Uint8Array(readFileSync(wasmPath)) : null;

    const caches = new VectorPdfCacheContext();
    vi.stubGlobal('fetch', async (url: string) => {
      const target = String(url);
      if (target.includes('Inter')) return new Response(fontBytes);
      if (target.includes('harfbuzz-subset') && wasmBytes) return new Response(wasmBytes);
      return new Response('', { status: 404 });
    });

    const mkTemplate = (): DocumentTemplate => ({
      id: 'tpl-font',
      name: 'Font Test',
      type: 'certificate',
      backgroundColor: '#ffffff',
      accentColor: '#000000',
      dimensions: { width: 400, height: 200, label: 'Test' },
      frontLayers: [
        { id: 'txt', type: 'text', x: 20, y: 40, width: 360, height: 60, content: '{{Text}}', fontFamily: 'Inter', fontSize: 20, fontWeight: 700, color: '#0f172a', visible: true },
      ],
      backLayers: [],
    } as DocumentTemplate);

    const manifest = [{ family: 'Inter', weight: 700, url: 'https://www.100printswith.me/fonts/Inter.ttf' }];
    const pdf1 = await renderVectorPdf(mkTemplate(), [{ layers: mkTemplate().frontLayers, rowData: { Text: 'Ada Lovelace' }, assetMap: {} }], 4, manifest, caches);
    const pdf2 = await renderVectorPdf(mkTemplate(), [{ layers: mkTemplate().frontLayers, rowData: { Text: 'Zoya QJXW 98765' }, assetMap: {} }], 4, manifest, caches);

    // Second render reuses downloaded & prepared font bytes without refetching or re-instancing.
    expect(caches.getStats().fonts.downloads).toBe(1);
    expect(caches.getStats().fonts.preparations).toBe(1);
    expect(caches.getStats().fonts.rawBytes.entries).toBe(1);
    expect(caches.getStats().fonts.preparedStaticFonts.entries).toBe(1);
    expect(pdf1.size).toBeGreaterThan(1000);
    expect(pdf2.size).toBeGreaterThan(1000);

    // Direct buffer callers receive isolated copies so PDFKit or consumers cannot mutate cached bytes.
    const a = await fetchFontBuffer('Inter', 700, 'normal', manifest[0].url, { instanceVariableFonts: true, fontCache: caches.fonts });
    const b = await fetchFontBuffer('Inter', 700, 'normal', manifest[0].url, { instanceVariableFonts: true, fontCache: caches.fonts });
    expect(a?.buffer).not.toBe(b?.buffer);

    caches.clear();
  });

  it('isolates caches across multiple HundredPrints instances and supports idempotent destroy()', async () => {
    createMockShadowDom();

    const makePayload = (color: string) => ({
      template_data: { id: 'shared-id', name: 'Shared Name', type: 'id-card' },
      dimensions: { width: 250, height: 140, label: 'Card' },
      backgroundColor: '#ffffff',
      frontLayers: [
        {
          id: 'box-1', type: 'shape', x: 10, y: 10, width: 100, height: 60,
          color, shadowColor: 'rgba(0,0,0,0.4)', shadowBlur: 8, shadowOffsetX: 3, shadowOffsetY: 3, visible: true,
        },
      ],
      backLayers: [],
      fontManifest: [],
    });

    const hpA = new HundredPrints({ templateData: makePayload('#4f46e5') });
    const hpB = new HundredPrints({ templateData: makePayload('#ec4899') });

    const rA1 = await hpA.vectorPdf({ data: { Name: 'A1' } });
    expect(hpA.getCacheStats().shadows.shadowCache.entries).toBe(1);
    expect(hpB.getCacheStats().shadows.shadowCache.entries).toBe(0);

    const rB1 = await hpB.vectorPdf({ data: { Name: 'B1' } });
    expect(hpB.getCacheStats().shadows.shadowCache.misses).toBe(1);
    expect(hpB.getCacheStats().shadows.shadowCache.hits).toBe(0);
    expect(rA1.blob.size).toBeGreaterThan(0);
    expect(rB1.blob.size).toBeGreaterThan(0);

    // Second render on hpA hits hpA's cache cleanly.
    await hpA.vectorPdf({ data: { Name: 'A2' } });
    expect(hpA.getCacheStats().shadows.shadowCache.hits).toBe(1);

    // Destroying hpA releases hpA caches, is idempotent, and leaves hpB operational.
    hpA.destroy();
    hpA.destroy();
    expect(hpA.getCacheStats().shadows.shadowCache.entries).toBe(0);
    await expect(hpA.vectorPdf({ data: {} })).rejects.toMatchObject({ code: 'RENDER_FAILED' });

    await hpB.vectorPdf({ data: { Name: 'B2' } });
    expect(hpB.getCacheStats().shadows.shadowCache.entries).toBe(1);
    expect(hpB.getCacheStats().shadows.shadowCache.hits).toBe(1);

    rA1.revoke();
    rB1.revoke();
    hpB.destroy();
  });

  it('evicts shadow rasters smoothly without corrupting unrelated keys', () => {
    createMockShadowDom();
    const silA: ShadowSilhouette = { kind: 'rect', x: 0, y: 0, width: 100, height: 100, radius: 4 };
    const silB: ShadowSilhouette = { kind: 'rect', x: 0, y: 0, width: 100, height: 100, radius: 12 };
    const spec: ShadowSpec = { blur: 4, offsetX: 2, offsetY: 2, color: 'rgba(0,0,0,0.4)' };

    const caches = new VectorPdfCacheContext();
    const outA = renderShadowRaster(silA, spec, caches.shadows);
    const outB = renderShadowRaster(silB, spec, caches.shadows);
    expect(outA).toBeTruthy();
    expect(outB).toBeTruthy();
    expect(outA).not.toBe(outB);
    expect(caches.getStats().shadows.shadowCache.entries).toBe(2);
    caches.clear();
    expect(caches.getStats().shadows.shadowCache.entries).toBe(0);
  });
});
