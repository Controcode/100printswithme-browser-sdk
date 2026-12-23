import { ApiClient } from './api/sdk-client';
import { TemplateCache } from './templates/template-cache';
import { RenderEngine } from './render/render-engine';
import { BulkRenderer } from './render/bulk-renderer';

import { FontLoader } from './fonts/font-loader';
import { collectTemplateFonts } from './fonts/template-fonts';
import { cleanFontFamily } from './fonts/font-loader';
import { VectorPdfCacheContext, type VectorPdfCacheStats } from './export/vector-cache';
import { 
  BrowserSDKOptions, 
  BrowserSDKTemplateOptions,
  BrowserModeInput,
  RenderOptions, 
  RenderResult, 
  BulkRenderOptions, 
  BulkRenderResult, 
  PreviewOptions,
  DocumentTemplate,
  Layer
} from './types';
import type { SdkRenderResponse } from './api/types';

function validateTemplatePayload(payload: unknown): asserts payload is SdkRenderResponse {
  const data = payload as SdkRenderResponse | null;
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      !data.template_data || typeof data.template_data !== 'object' || Array.isArray(data.template_data) ||
      !Array.isArray(data.frontLayers) ||
      (data.backLayers !== undefined && !Array.isArray(data.backLayers)) ||
      !Array.isArray(data.fontManifest) ||
      !data.dimensions || typeof data.dimensions !== 'object' ||
      !Number.isFinite(data.dimensions.width) || data.dimensions.width <= 0 ||
      !Number.isFinite(data.dimensions.height) || data.dimensions.height <= 0) {
    throw new Error('templateData must be a complete SDK rendering payload with template_data, dimensions, frontLayers, and fontManifest.');
  }
}

async function scanAndLoadTemplateFonts(template: DocumentTemplate, fontLoader: FontLoader, backendManifest: any[] = []): Promise<void> {
  const genericFallbacks = await fontLoader.loadFonts(collectTemplateFonts(template,
    Array.isArray(backendManifest) ? backendManifest : []));
  if (!genericFallbacks.size) return;

  // An unknown family with no usable web/default font needs an explicit CSS
  // generic in the existing layer stack. Clone changed layers so the cached API
  // template remains intact for a later render that can retry the font source.
  const familyWithGeneric = (value: string | undefined): string | undefined =>
    value && genericFallbacks.has(cleanFontFamily(value).toLowerCase()) && !/\b(sans-serif|serif|monospace)\b/i.test(value)
      ? `${value}, sans-serif` : value;
  const patchLayers = (layers: Layer[]): Layer[] => layers.map(layer => {
    const fontFamily = familyWithGeneric(layer.fontFamily);
    const children = (layer as Layer & { layers?: Layer[] }).layers;
    const tableData = layer.tableData?.cells ? {
      ...layer.tableData,
      cells: layer.tableData.cells.map(row => row.map(cell => cell && {
        ...cell, fontFamily: familyWithGeneric(cell.fontFamily) || cell.fontFamily,
      })),
    } : layer.tableData;
    const chartData = layer.chartData?.fontFamily ? {
      ...layer.chartData, fontFamily: familyWithGeneric(layer.chartData.fontFamily),
    } : layer.chartData;
    return { ...layer, fontFamily, tableData, chartData,
      ...(Array.isArray(children) ? { layers: patchLayers(children) } : {}),
    };
  });
  template.frontLayers = patchLayers(template.frontLayers || []);
  template.backLayers = patchLayers(template.backLayers || []);
}

/** @deprecated Use HundredPrints for new integrations. */
export class BrowserSDK<Options extends BrowserSDKOptions | BrowserSDKTemplateOptions = BrowserSDKOptions> {
  private apiClient?: ApiClient;
  private templateCache: TemplateCache;
  private fontLoader: FontLoader;
  private vectorCache: VectorPdfCacheContext;
  private directTemplate?: SdkRenderResponse;
  private destroyed = false;

  constructor(options: Options) {
    if (options && 'templateData' in options) {
      if ('key' in options || 'baseUrl' in options) {
        throw new Error('templateData cannot be combined with key or baseUrl.');
      }
      validateTemplatePayload(options.templateData);
      this.directTemplate = JSON.parse(JSON.stringify(options.templateData)) as SdkRenderResponse;
    } else {
      if (!(options as BrowserSDKOptions)?.key) {
        throw new Error('BrowserSDK requires a valid key');
      }
      const apiOptions = options as BrowserSDKOptions;
      this.apiClient = new ApiClient({ key: apiOptions.key, baseUrl: apiOptions.baseUrl });
    }
    
    this.templateCache = new TemplateCache();
    this.fontLoader = new FontLoader();
    this.vectorCache = new VectorPdfCacheContext();
  }

  private async fetchTemplateData(templateId?: string) {
    if (this.destroyed) {
      throw new Error('BrowserSDK has been destroyed.');
    }
    if (this.directTemplate) {
      return this.directTemplate;
    }
    if (!this.apiClient) {
      throw new Error('BrowserSDK has been destroyed.');
    }
    let data = this.templateCache.get(templateId as string);
    if (!data) {
      data = await this.apiClient.getTemplate(templateId as string);
      this.templateCache.set(templateId as string, data);
    }
    return data;
  }

  private getTemplateFromResponse(data: any): DocumentTemplate {
    const templateData = data.template_data || {};
    return {
      id: templateData.id || '',
      name: templateData.name || '100Prints',
      description: templateData.description,
      type: templateData.type || 'id-card',
      category: templateData.category,
      backgroundColor: data.backgroundColor || templateData.backgroundColor || '#ffffff',
      accentColor: templateData.accentColor || '#000000',
      frontLayers: data.frontLayers || templateData.frontLayers || [],
      backLayers: data.backLayers || templateData.backLayers || [],
      dimensions: data.dimensions || templateData.dimensions || { width: 856, height: 540, label: 'Custom' },
      showCropMarks: templateData.showCropMarks || false,
    } as DocumentTemplate;
  }

  async render(options: BrowserModeInput<Options, RenderOptions>): Promise<RenderResult> {
    const response = await this.fetchTemplateData(options.templateId);
    const template = this.getTemplateFromResponse(response);
    
    await scanAndLoadTemplateFonts(template, this.fontLoader, response.fontManifest);
    
    const engine = new RenderEngine();
    return engine.renderSingle(template, options as RenderOptions, response.fontManifest, this.vectorCache);
  }

  async renderBulk(options: BrowserModeInput<Options, BulkRenderOptions>): Promise<BulkRenderResult> {
    const response = await this.fetchTemplateData(options.templateId);
    const template = this.getTemplateFromResponse(response);
    
    await scanAndLoadTemplateFonts(template, this.fontLoader, response.fontManifest);

    const renderer = new BulkRenderer();
    return renderer.renderBulk(template, options as BulkRenderOptions, response.fontManifest, this.vectorCache);
  }

  async preview(options: BrowserModeInput<Options, PreviewOptions>): Promise<HTMLCanvasElement> {
    const response = await this.fetchTemplateData(options.templateId);
    const template = this.getTemplateFromResponse(response);
    
    await scanAndLoadTemplateFonts(template, this.fontLoader, response.fontManifest);

    const engine = new RenderEngine();
    return engine.renderPreview(template, options as PreviewOptions);
  }

  /** @internal */
  getCacheStats(): VectorPdfCacheStats {
    return this.vectorCache.getStats();
  }

  destroy(): void {
    this.destroyed = true;
    this.templateCache.clear();
    this.fontLoader.clearCache();
    this.vectorCache.clear();
    this.directTemplate = undefined;
    this.apiClient = undefined;
  }
}
