import { afterEach, describe, expect, it, vi } from 'vitest';
vi.mock('konva', () => ({ default: {} }));
import { ApiClient } from '../api/sdk-client';
import { BrowserSDK } from '../browser-sdk';
import { FontLoader } from '../fonts/font-loader';
import { RenderEngine } from '../render/render-engine';
import { BulkRenderer } from '../render/bulk-renderer';
import { HundredPrints } from './hundred-prints';
import type { TemplateRenderPayload } from './types';

const payload = (): TemplateRenderPayload => ({
  template_data: { id: 'tpl', name: 'Fixture', type: 'id-card' },
  dimensions: { width: 200, height: 100, label: 'Test' },
  backgroundColor: '#ffffff',
  frontLayers: [{ id: 'name', type: 'text', content: '{{Name}}', fontFamily: 'Arial' }],
  backLayers: [],
  fontManifest: [],
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('direct template initialization', () => {
  it('rejects missing, malformed, and conflicting options', () => {
    expect(() => new HundredPrints({ templateData: { ...payload(), frontLayers: null } as any })).toThrow(/complete SDK rendering payload/);
    expect(() => new HundredPrints({ templateData: payload(), publishableKey: 'pk_test' } as any)).toThrow(/cannot be combined/);
    expect(() => new BrowserSDK({ templateData: payload(), key: 'pk_test' } as any)).toThrow(/cannot be combined/);
  });

  it('uses the same render input and font loading without fetching the template', async () => {
    const data = payload();
    const getTemplate = vi.spyOn(ApiClient.prototype, 'getTemplate').mockResolvedValue(data);
    const fonts = vi.spyOn(FontLoader.prototype, 'loadFonts').mockResolvedValue(new Set());
    const rendered = { blob: new Blob(['png']), mimeType: 'image/png', sizeKB: 1, width: 200, height: 100 };
    const render = vi.spyOn(RenderEngine.prototype, 'renderSingle').mockResolvedValue(rendered);
    vi.stubGlobal('URL', { createObjectURL: vi.fn(() => 'blob:fixture'), revokeObjectURL: vi.fn() });
    const keyed = new HundredPrints({ publishableKey: 'pk_test' });
    const direct = new HundredPrints({ templateData: data });

    await keyed.png({ templateId: 'tpl', data: { Name: 'Ada' }, side: 'front' });
    await direct.png({ data: { Name: 'Ada' }, side: 'front' });

    expect(getTemplate).toHaveBeenCalledOnce();
    expect(render).toHaveBeenCalledTimes(2);
    expect(render.mock.calls[1][0]).toEqual(render.mock.calls[0][0]);
    expect(render.mock.calls[1][1]).toMatchObject({ payload: { Name: 'Ada' }, format: 'png', side: 'front' });
    expect(fonts).toHaveBeenCalledTimes(2);
    expect(fonts.mock.calls[1]).toEqual(fonts.mock.calls[0]);
    expect(data.frontLayers[0].content).toBe('{{Name}}');
  });

  it('keeps caller data and instances separate, including bulk, preview, and cleanup', async () => {
    const data = payload();
    const otherData = payload();
    otherData.frontLayers[0].content = 'Second template';
    const first = new BrowserSDK({ templateData: data });
    const second = new BrowserSDK({ templateData: otherData });
    vi.spyOn(FontLoader.prototype, 'loadFonts').mockResolvedValue(new Set());
    const seenContents: string[] = [];
    const single = vi.spyOn(RenderEngine.prototype, 'renderSingle').mockImplementation(async template => {
      seenContents.push(String(template.frontLayers[0].content));
      template.frontLayers[0].content = 'changed';
      return { blob: new Blob(['png']), mimeType: 'image/png', sizeKB: 1 };
    });
    const bulk = vi.spyOn(BulkRenderer.prototype, 'renderBulk').mockResolvedValue({ blob: new Blob(['pdf']), filename: 'bulk.pdf', sizeKB: 1 });
    const preview = vi.spyOn(RenderEngine.prototype, 'renderPreview').mockResolvedValue({} as HTMLCanvasElement);
    const getTemplate = vi.spyOn(ApiClient.prototype, 'getTemplate');

    await first.render({ format: 'png' });
    await second.render({ format: 'png' });
    await first.renderBulk({ rows: [{ Name: 'Ada' }] });
    await first.preview({ container: {} as HTMLElement });
    expect(seenContents).toEqual(['{{Name}}', 'Second template']);
    expect(single.mock.calls[0][0]).not.toBe(single.mock.calls[1][0]);
    expect(data.frontLayers[0].content).toBe('{{Name}}');
    expect(otherData.frontLayers[0].content).toBe('Second template');
    expect(bulk).toHaveBeenCalledOnce();
    expect(preview).toHaveBeenCalledOnce();
    expect(getTemplate).not.toHaveBeenCalled();
    first.destroy();
    await expect(first.render({})).rejects.toThrow(/destroyed/);
  });
});
