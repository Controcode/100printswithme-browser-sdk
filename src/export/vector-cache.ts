/**
 * Session/instance-scoped cache container for Vector PDF generation.
 *
 * Owned by each `BrowserSDK` / `HundredPrints` instance so static fonts, images,
 * and shadows are reused across multiple personalized records without leaking
 * data across independent SDK instances or retaining unbounded memory.
 */

import { BoundedLruCache, type BoundedCacheStats } from './bounded-cache';
import { createFontCacheStore, type FontCacheStats, type FontCacheStore } from './vector-fonts';
import {
  createShadowCacheStore,
  releaseShadowCanvas,
  type ShadowCacheStats,
  type ShadowCacheStore,
} from './vector-shadow';

export const IMAGE_BUFFER_MAX_ENTRIES = 48;
export const IMAGE_BUFFER_MAX_BYTES = 48 * 1024 * 1024;
export const IMAGE_BUFFER_MAX_ENTRY_BYTES = 16 * 1024 * 1024;
export const CURVED_SHADOW_MASK_MAX_ENTRIES = 16;
export const CURVED_SHADOW_MASK_MAX_BYTES = 24 * 1024 * 1024;

export interface VectorPdfCacheStats {
  fonts: FontCacheStats;
  shadows: ShadowCacheStats;
  imageBuffers: BoundedCacheStats;
  curvedShadowMasks: BoundedCacheStats;
}

export class VectorPdfCacheContext {
  readonly fonts: FontCacheStore;
  readonly shadows: ShadowCacheStore;
  readonly imageBuffers: BoundedLruCache<ArrayBuffer>;
  readonly curvedShadowMasks: BoundedLruCache<Promise<HTMLCanvasElement>>;

  constructor() {
    this.fonts = createFontCacheStore();
    this.shadows = createShadowCacheStore();
    this.imageBuffers = new BoundedLruCache<ArrayBuffer>({
      maxEntries: IMAGE_BUFFER_MAX_ENTRIES,
      maxBytes: IMAGE_BUFFER_MAX_BYTES,
      maxEntryBytes: IMAGE_BUFFER_MAX_ENTRY_BYTES,
    });
    this.curvedShadowMasks = new BoundedLruCache<Promise<HTMLCanvasElement>>({
      maxEntries: CURVED_SHADOW_MASK_MAX_ENTRIES,
      maxBytes: CURVED_SHADOW_MASK_MAX_BYTES,
      onEvict: (pending) => {
        void pending.then((canvas) => releaseShadowCanvas(canvas)).catch(() => {});
      },
    });
  }

  clear(): void {
    this.fonts.clear();
    this.shadows.clear();
    this.imageBuffers.clear();
    this.curvedShadowMasks.clear();
  }

  getStats(): VectorPdfCacheStats {
    return {
      fonts: this.fonts.getStats(),
      shadows: this.shadows.getStats(),
      imageBuffers: this.imageBuffers.getStats(),
      curvedShadowMasks: this.curvedShadowMasks.getStats(),
    };
  }
}
