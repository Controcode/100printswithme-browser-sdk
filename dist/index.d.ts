export declare type AppStep = 'landing' | 'setup' | 'editor' | 'finalize' | 'feedback';

export declare interface BasePublicRenderResult {
    blob: Blob;
    url: string;
    download(filename?: string): void;
    revoke(): void;
}

export declare interface BaseRenderInput {
    templateId: string;
    data?: Record<string, unknown>;
}

/**
 * Bounded LRU cache and key-digest utilities for Vector PDF export resources.
 *
 * Enforces both entry-count and byte-size limits so static assets stay warm
 * across records while unique personalized photos or dynamic shadows never grow
 * memory unboundedly.
 */
declare interface BoundedCacheStats {
    entries: number;
    totalBytes: number;
    maxEntries: number;
    maxBytes: number;
    hits: number;
    misses: number;
    evictions: number;
}

export declare type BrowserModeInput<Options, T extends {
    templateId: string;
}> = Options extends BrowserSDKTemplateOptions ? Omit<T, 'templateId'> & {
    templateId?: string;
} : T;

/** @deprecated Use HundredPrints for new integrations. */
export declare class BrowserSDK<Options extends BrowserSDKOptions | BrowserSDKTemplateOptions = BrowserSDKOptions> {
    private apiClient?;
    private templateCache;
    private fontLoader;
    private vectorCache;
    private directTemplate?;
    private destroyed;
    constructor(options: Options);
    private fetchTemplateData;
    private getTemplateFromResponse;
    render(options: BrowserModeInput<Options, RenderOptions>): Promise<RenderResult>;
    renderBulk(options: BrowserModeInput<Options, BulkRenderOptions>): Promise<BulkRenderResult>;
    preview(options: BrowserModeInput<Options, PreviewOptions>): Promise<HTMLCanvasElement>;
    /* Excluded from this release type: getCacheStats */
    destroy(): void;
}

export declare interface BrowserSDKOptions {
    key: string;
    baseUrl?: string;
}

/** A previously authorized, complete SDK rendering response. */
export declare interface BrowserSDKTemplateOptions {
    templateData: SdkRenderResponse;
    key?: never;
    baseUrl?: never;
}

export declare interface BulkData {
    headers: string[];
    columnMetadata?: Record<string, ColumnType>;
    rows: Record<string, string>[];
    fileName: string;
    _source: 'cloud' | 'local';
}

export declare interface BulkRenderOptions {
    templateId: string;
    rows: Record<string, any>[];
    format?: 'pdf' | 'png' | 'vector-pdf';
    quality?: 'draft' | 'standard' | 'high' | 'ultra';
    mode?: 'merged' | 'zip';
    onProgress?: (current: number, total: number, recordName: string) => void;
}

export declare interface BulkRenderResult {
    blob: Blob;
    filename: string;
    sizeKB: number;
}

export declare interface ChartData {
    subtype: ChartSubtype;
    title?: string;
    categories: string[];
    series: ChartDataSeries[];
    percentage?: string;
    colors: string[];
    showLabels: boolean;
    showLegend: boolean;
    showGrid: boolean;
    showValues: boolean;
    barWidth?: number;
    barGap?: number;
    barRadius?: number;
    lineWidth?: number;
    lineSmooth?: boolean;
    showDots?: boolean;
    dotRadius?: number;
    donutWidth?: number;
    startAngle?: number;
    trackColor?: string;
    fillColor?: string;
    strokeWidth?: number;
    roundedEnds?: boolean;
    showPercentageLabel?: boolean;
    fontSize?: number;
    fontFamily?: string;
    labelColor?: string;
    axisColor?: string;
    gridColor?: string;
}

export declare interface ChartDataSeries {
    label: string;
    values: string[];
    color: string;
}

export declare type ChartSubtype = 'bar' | 'row' | 'categorical-bar' | 'categorical-row' | 'grouped-bar' | 'grouped-row' | 'stacked-bar' | 'stacked-row' | 'stacked-proportional' | 'line' | 'multi-line' | 'pie' | 'donut' | 'progress-ring' | 'radial-progress' | 'progress-bar' | 'progress-dial';

export declare type ColumnType = 'text' | 'image' | 'qr' | 'date';

/** Direct-mode requests can omit the template ID because the instance owns its payload. */
export declare type DirectInput<T extends BaseRenderInput> = Omit<T, 'templateId'> & {
    templateId?: string;
};

export declare type DocType = 'id-card' | 'certificate';

export declare interface DocumentTemplate {
    id: string;
    name: string;
    description?: string;
    type: String;
    category?: string;
    backgroundColor: string;
    accentColor: string;
    frontLayers: Layer[];
    backLayers?: Layer[];
    groups?: LayerGroup[];
    showCropMarks?: boolean;
    dimensions: {
        width: number;
        height: number;
        label: string;
    };
    integration_type?: string;
    data_source_id?: string | null;
    template_data?: any;
    sample_data?: {
        fileName?: string;
        headers?: string[];
        rows?: any[];
    };
    docType?: DocType;
    author?: string;
    createdAt?: string | any;
    downloads?: number;
    isCommunity?: boolean;
}

export declare type DownloadInput = RenderInput & {
    filename?: string;
};

export declare interface EditorState {
    currentTemplate: DocumentTemplate;
    selectedLayerId: string | null;
    activeSide: 'front' | 'back';
    zoom: number;
}

declare interface FontCacheStats {
    rawBytes: BoundedCacheStats;
    preparedStaticFonts: BoundedCacheStats;
    webFontUrls: BoundedCacheStats;
    cssFontLoads: BoundedCacheStats;
    downloads: number;
    preparations: number;
}

export declare class HundredPrints<Options extends HundredPrintsOptions | HundredPrintsTemplateOptions = HundredPrintsOptions> {
    private readonly controller;
    constructor(options: Options);
    render(input: ModeInput<Options, ImageRenderRequest>): Promise<ImageRenderResult>;
    render(input: ModeInput<Options, PdfRenderRequest>): Promise<PdfRenderResult>;
    png(input: ModeInput<Options, ImageRenderInput>): Promise<ImageRenderResult>;
    jpeg(input: ModeInput<Options, ImageRenderInput>): Promise<ImageRenderResult>;
    pdf(input: ModeInput<Options, PdfRenderInput>): Promise<PdfRenderResult>;
    vectorPdf(input: ModeInput<Options, PdfRenderInput>): Promise<PdfRenderResult>;
    renderTo(target: string | HTMLImageElement, input: ModeInput<Options, ImageRenderRequest>): Promise<ImageRenderResult>;
    download(input: ModeInput<Options, DownloadInput>): Promise<void>;
    /** Releases instance-owned caches (fonts, images, shadow rasters, templates). Safe to call repeatedly. */
    destroy(): void;
    /* Excluded from this release type: getCacheStats */
    private resolveImageTarget;
}

export declare class HundredPrintsError extends Error {
    readonly code: HundredPrintsErrorCode;
    readonly details?: unknown;
    readonly cause?: unknown;
    constructor(code: HundredPrintsErrorCode, message: string, options?: {
        details?: unknown;
        cause?: unknown;
    });
}

export declare type HundredPrintsErrorCode = 'AUTH_INVALID' | 'TEMPLATE_NOT_FOUND' | 'INVALID_INPUT' | 'UNSUPPORTED_FORMAT' | 'UNSUPPORTED_SIDE' | 'INVALID_TARGET' | 'FONT_LOAD_FAILED' | 'RENDER_FAILED' | 'DOWNLOAD_FAILED';

export declare interface HundredPrintsOptions {
    publishableKey: string;
    /** Override the API origin for self-hosted or development environments. */
    baseUrl?: string;
}

/** Render a previously authorized template without a publishable key. */
export declare interface HundredPrintsTemplateOptions {
    templateData: TemplateRenderPayload;
    publishableKey?: never;
    baseUrl?: never;
}

export declare type ImageRenderFormat = 'png' | 'jpeg';

export declare interface ImageRenderInput extends BaseRenderInput {
    side: RenderSide;
    quality?: RenderQuality;
    includeBack?: never;
}

export declare interface ImageRenderOutput {
    format: ImageRenderFormat;
    side: RenderSide;
    quality?: RenderQuality;
    includeBack?: never;
}

export declare type ImageRenderRequest = BaseRenderInput & {
    output: ImageRenderOutput;
};

export declare interface ImageRenderResult extends BasePublicRenderResult {
    format: ImageRenderFormat;
    width: number;
    height: number;
    side: RenderSide;
}

export declare interface Layer {
    id: string;
    type: LayerType;
    x: number;
    y: number;
    width?: number;
    height?: number;
    content?: string;
    fontSize?: number;
    fontWeight?: string | number;
    fontStyle?: 'normal' | 'italic';
    textDecoration?: 'none' | 'underline' | 'dashed' | 'dotted';
    color?: string;
    fontFamily?: string;
    fontUrl?: string | null;
    smartSizing?: boolean;
    minFontSize?: number;
    textFitPadding?: number;
    textAlign?: 'left' | 'center' | 'right';
    backgroundColor?: string;
    barcodeValue?: string;
    padding?: number;
    barcodeFormat?: 'CODE128' | 'EAN13' | 'UPC' | 'QR';
    fillType?: 'solid' | 'linear' | 'radial';
    gradientColors?: string[];
    gradientAngle?: number;
    gradient?: any;
    pathOffset?: number;
    pathType?: string;
    curvature?: number;
    rotation?: number;
    opacity?: number;
    borderRadius?: number;
    locked?: boolean;
    visible?: boolean;
    borderWidth?: number;
    borderColor?: string;
    letterSpacing?: number;
    lineHeight?: number;
    shadowBlur?: number;
    shadowOffsetX?: number;
    shadowOffsetY?: number;
    shadowColor?: string;
    logic?: SmartLogicConfig;
    tableData?: TableData;
    chartData?: ChartData;
    groupId?: string;
}

export declare interface LayerGroup {
    id: string;
    name: string;
}

export declare type LayerType = 'text' | 'image' | 'shape' | 'qr' | 'verification_id' | 'background' | 'barcode' | 'line' | 'frame' | 'textsvg' | 'table-svg' | 'chart-svg';

export declare interface LogicCondition {
    left?: Operand;
    operator: OperatorType;
    right?: Operand;
    output?: Operand;
    propertyOverrides?: Record<string, any>;
}

export declare interface LogicRule {
    id: string;
    name?: string;
    type: RuleType;
    enabled: boolean;
    operator?: OperatorType;
    left?: Operand;
    right?: Operand;
    output?: Operand;
    inputs?: Operand[];
    conditions?: LogicCondition[];
    falseOutput?: Operand;
    elsePropertyOverrides?: Record<string, any>;
    randomMode?: 'number' | 'string';
    randomLength?: number;
    textFormatMode?: 'uppercase' | 'lowercase' | 'capitalize';
    dateMathUnit?: 'days' | 'months' | 'years';
}

export declare type ModeInput<Options, T extends BaseRenderInput> = Options extends HundredPrintsTemplateOptions ? DirectInput<T> : T;

export declare interface Operand {
    type: 'variable' | 'literal' | 'template' | 'node';
    value: string;
}

export declare type OperatorType = '==' | '!=' | '>' | '<' | '>=' | '<=' | 'contains' | 'starts_with' | 'regex' | '+' | '-' | '*' | '/' | 'average' | 'concat';

export declare type PdfRenderFormat = 'pdf' | 'vector-pdf';

export declare interface PdfRenderInput extends BaseRenderInput {
    includeBack?: boolean;
    quality?: RenderQuality;
    side?: never;
}

export declare interface PdfRenderOutput {
    format: PdfRenderFormat;
    includeBack?: boolean;
    quality?: RenderQuality;
    side?: never;
}

export declare type PdfRenderRequest = BaseRenderInput & {
    output: PdfRenderOutput;
};

export declare interface PdfRenderResult extends BasePublicRenderResult {
    format: PdfRenderFormat;
    pages: number;
}

export declare interface PreviewOptions {
    templateId: string;
    payload?: Record<string, any>;
    container: HTMLElement;
    scale?: number;
}

export declare type PublicRenderResult = ImageRenderResult | PdfRenderResult;

export declare type RenderFormat = ImageRenderFormat | PdfRenderFormat;

export declare type RenderInput = BaseRenderInput & {
    output: RenderOutput;
};

export declare interface RenderOptions {
    templateId: string;
    payload?: Record<string, any>;
    format?: 'pdf' | 'png' | 'jpeg' | 'vector-pdf';
    quality?: 'draft' | 'standard' | 'high' | 'ultra';
    side?: 'front' | 'back' | 'both';
}

export declare type RenderOutput = ImageRenderOutput | PdfRenderOutput;

export declare type RenderQuality = 'draft' | 'standard' | 'high' | 'ultra';

export declare interface RenderResult {
    blob: Blob;
    mimeType: string;
    sizeKB: number;
    /** Output width in pixels for image renders. */
    width?: number;
    /** Output height in pixels for image renders. */
    height?: number;
    /** Actual number of pages emitted for document renders. */
    pages?: number;
}

export declare type RenderSide = 'front' | 'back';

export declare type RuleType = 'if' | 'else-if' | 'else' | 'compute' | 'output' | 'average' | 'round' | 'random' | 'text_format' | 'date_math';

declare interface SdkRenderResponse {
    /** Complete response from /public/v1/sdk/render or the Google add-on template detail endpoint. */
    template_data: any;
    dimensions: {
        width: number;
        height: number;
        label: string;
    };
    backgroundColor: string;
    frontLayers: any[];
    backLayers?: any[];
    fontManifest: {
        family: string;
        weight: number;
        style?: 'normal' | 'italic';
        url?: string;
    }[];
    sample_data?: any;
}

declare interface ShadowCacheStats {
    shadowCache: BoundedCacheStats;
    imageCache: BoundedCacheStats;
}

export declare interface SmartLogicConfig {
    rules: LogicRule[];
    fallback?: string;
}

export declare interface TableCell {
    bg: string;
    content: string;
    fontSize: number;
    fontFamily: string;
    fontWeight: string;
    fontStyle?: 'normal' | 'italic';
    color: string;
    textAlign: 'left' | 'center' | 'right';
    verticalAlign: 'top' | 'middle' | 'bottom';
    padding: number;
}

export declare interface TableData {
    rows: number;
    cols: number;
    colWidths: number[];
    rowHeights: number[];
    cells: TableCell[][];
    borderColor: string;
    borderWidth: number;
}

export declare type TemplateRenderPayload = SdkRenderResponse;

declare interface VectorPdfCacheStats {
    fonts: FontCacheStats;
    shadows: ShadowCacheStats;
    imageBuffers: BoundedCacheStats;
    curvedShadowMasks: BoundedCacheStats;
}

export { }
