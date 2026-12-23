import { RenderController, validateOutput } from '../runtime/render-controller';
import type { VectorPdfCacheStats } from '../export/vector-cache';
import { HundredPrintsError } from './errors';
import type {
  DownloadInput,
  HundredPrintsOptions,
  HundredPrintsTemplateOptions,
  ImageRenderInput,
  ImageRenderRequest,
  ImageRenderResult,
  ModeInput,
  PdfRenderInput,
  PdfRenderRequest,
  PdfRenderResult,
  PublicRenderResult,
  RenderInput,
  DirectInput,
} from './types';

export class HundredPrints<Options extends HundredPrintsOptions | HundredPrintsTemplateOptions = HundredPrintsOptions> {
  private readonly controller: RenderController;

  constructor(options: Options) {
    if (options && 'templateData' in options) {
      if ('publishableKey' in options || 'baseUrl' in options) {
        throw new HundredPrintsError('INVALID_INPUT', 'templateData cannot be combined with publishableKey or baseUrl.');
      }
    } else {
      if (!options || typeof options.publishableKey !== 'string' || !options.publishableKey.trim()) {
        throw new HundredPrintsError('AUTH_INVALID', 'publishableKey is required.');
      }
      if (/^sk_/i.test(options.publishableKey)) {
        throw new HundredPrintsError('AUTH_INVALID', 'Secret keys must not be used in the browser SDK. Use a publishable key.');
      }
    }
    try {
      this.controller = new RenderController(options);
    } catch (error) {
      if (options && 'templateData' in options) {
        throw new HundredPrintsError('INVALID_INPUT', (error as Error).message, { cause: error });
      }
      throw error;
    }
  }

  render(input: ModeInput<Options, ImageRenderRequest>): Promise<ImageRenderResult>;
  render(input: ModeInput<Options, PdfRenderRequest>): Promise<PdfRenderResult>;
  render(input: RenderInput | DirectInput<RenderInput>): Promise<PublicRenderResult> {
    return this.controller.render(input);
  }

  png(input: ModeInput<Options, ImageRenderInput>): Promise<ImageRenderResult> {
    return this.render({
      templateId: input.templateId,
      data: input.data,
      output: { format: 'png', side: input.side, quality: input.quality },
    } as ModeInput<Options, ImageRenderRequest>);
  }

  jpeg(input: ModeInput<Options, ImageRenderInput>): Promise<ImageRenderResult> {
    return this.render({
      templateId: input.templateId,
      data: input.data,
      output: { format: 'jpeg', side: input.side, quality: input.quality },
    } as ModeInput<Options, ImageRenderRequest>);
  }

  pdf(input: ModeInput<Options, PdfRenderInput>): Promise<PdfRenderResult> {
    return this.render({
      templateId: input.templateId,
      data: input.data,
      output: { format: 'pdf', includeBack: input.includeBack, quality: input.quality },
    } as ModeInput<Options, PdfRenderRequest>);
  }

  vectorPdf(input: ModeInput<Options, PdfRenderInput>): Promise<PdfRenderResult> {
    return this.render({
      templateId: input.templateId,
      data: input.data,
      output: { format: 'vector-pdf', includeBack: input.includeBack, quality: input.quality },
    } as ModeInput<Options, PdfRenderRequest>);
  }

  async renderTo(target: string | HTMLImageElement, input: ModeInput<Options, ImageRenderRequest>): Promise<ImageRenderResult> {
    validateOutput(input?.output);
    if (input.output.format !== 'png' && input.output.format !== 'jpeg') {
      throw new HundredPrintsError('INVALID_TARGET', 'renderTo() supports PNG and JPEG output only.');
    }
    const element = this.resolveImageTarget(target);
    const result = await this.render(input);
    element.src = result.url;
    return result;
  }

  async download(input: ModeInput<Options, DownloadInput>): Promise<void> {
    const { filename, ...renderInput } = input;
    const result = await this.controller.render(renderInput);
    try {
      result.download(filename);
    } finally {
      // The one-shot helper owns its temporary URL. Delay cleanup until the
      // browser has consumed the synthetic anchor click.
      setTimeout(() => result.revoke(), 0);
    }
  }

  /** Releases instance-owned caches (fonts, images, shadow rasters, templates). Safe to call repeatedly. */
  destroy(): void {
    this.controller.destroy();
  }

  /** @internal */
  getCacheStats(): VectorPdfCacheStats {
    return this.controller.getCacheStats();
  }

  private resolveImageTarget(target: string | HTMLImageElement): HTMLImageElement {
    if (typeof document === 'undefined') {
      throw new HundredPrintsError('INVALID_TARGET', 'renderTo() requires a browser document.');
    }
    const element = typeof target === 'string' ? document.querySelector(target) : target;
    if (!element) {
      throw new HundredPrintsError('INVALID_TARGET', `No element matches ${JSON.stringify(target)}.`);
    }
    if (typeof HTMLImageElement === 'undefined' || !(element instanceof HTMLImageElement)) {
      throw new HundredPrintsError('INVALID_TARGET', 'renderTo() target must be an <img> element.');
    }
    return element;
  }
}
