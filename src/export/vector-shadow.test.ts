import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  clearShadowCache,
  computeShadowPadding,
  computeShadowSampleRate,
  peekShadowCache,
  releaseShadowCanvas,
  renderShadowRaster,
  type ShadowSilhouette,
  type ShadowSpec,
} from './vector-shadow';

afterEach(() => {
  clearShadowCache();
  vi.unstubAllGlobals();
});

describe('computeShadowSampleRate', () => {
  it('selects 4x/3x/2x based on blur when within the shadow pixel budget', () => {
    expect(computeShadowSampleRate(180, 110, { blur: 2, offsetX: 4, offsetY: 4, color: 'rgba(0,0,0,0.4)' })).toBe(4);
    expect(computeShadowSampleRate(180, 110, { blur: 10, offsetX: 0, offsetY: 4, color: 'rgba(0,0,0,0.4)' })).toBe(3);
    expect(computeShadowSampleRate(180, 110, { blur: 20, offsetX: 0, offsetY: 4, color: 'rgba(0,0,0,0.4)' })).toBe(2);
  });

  it('steps down sample rate to keep large layers inside SHADOW_PIXEL_BUDGET', () => {
    const chartSpec: ShadowSpec = { blur: 10, offsetX: 4, offsetY: 8, color: 'rgba(0,0,0,0.3)' };
    const pad = computeShadowPadding(chartSpec);
    const ratio = computeShadowSampleRate(698, 370, chartSpec);
    expect(ratio).toBe(2);
    expect((698 + pad * 2) * ratio * (370 + pad * 2) * ratio).toBeLessThanOrEqual(2_500_000);
    expect(computeShadowSampleRate(2400, 2400, chartSpec)).toBe(1);
  });
});

describe('renderShadowRaster cache and canvas cleanup', () => {
  it('releases all temporary canvases after generating a shadow and populates peekShadowCache', () => {
    const createdCanvases: Array<{ width: number; height: number }> = [];
    const mockCtx = {
      scale: vi.fn(),
      translate: vi.fn(),
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      rect: vi.fn(),
      roundRect: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
      drawImage: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn(() => ({ width: 50 })),
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetX: 0,
      shadowOffsetY: 0,
      fillStyle: '',
      globalCompositeOperation: 'source-over',
    };

    vi.stubGlobal('document', {
      createElement: (tag: string) => {
        if (tag !== 'canvas') throw new Error(`Unexpected tag: ${tag}`);
        const c = {
          width: 0,
          height: 0,
          getContext: () => mockCtx,
          toDataURL: () => 'data:image/png;base64,iVBORw0KGgo=',
        };
        createdCanvases.push(c);
        return c;
      },
    });

    const spec: ShadowSpec = { blur: 10, offsetX: 0, offsetY: 6, color: 'rgba(0,0,0,0.3)' };
    const probe: ShadowSilhouette = {
      kind: 'group',
      parts: [{ kind: 'image', key: 'svg-1', image: undefined as unknown as CanvasImageSource, x: 10, y: 20, width: 200, height: 100, fit: 'stretch', clipRadius: null }],
    };
    expect(peekShadowCache(probe, spec)).toEqual({ hit: false });

    const sil: ShadowSilhouette = {
      kind: 'group',
      parts: [{ kind: 'image', key: 'svg-1', image: { width: 600, height: 300 } as unknown as CanvasImageSource, x: 10, y: 20, width: 200, height: 100, fit: 'stretch', clipRadius: null }],
    };
    const raster = renderShadowRaster(sil, spec);
    expect(raster?.dataUrl).toBe('data:image/png;base64,iVBORw0KGgo=');
    expect(createdCanvases.length).toBe(3);
    for (const c of createdCanvases) {
      expect(c.width).toBe(0);
      expect(c.height).toBe(0);
    }

    const cached = peekShadowCache(probe, spec);
    expect(cached).toEqual({ hit: true, raster });
  });

  it('releaseShadowCanvas safely handles null and zeroes canvas dimensions', () => {
    expect(() => releaseShadowCanvas(null)).not.toThrow();
    expect(() => releaseShadowCanvas(undefined)).not.toThrow();
    const fakeCanvas = { width: 512, height: 256 } as unknown as HTMLCanvasElement;
    releaseShadowCanvas(fakeCanvas);
    expect(fakeCanvas.width).toBe(0);
    expect(fakeCanvas.height).toBe(0);
  });
});
