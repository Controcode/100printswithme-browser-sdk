export interface BrowserSDKOptions {
  key: string;
  baseUrl?: string;
}

/** A previously authorized, complete SDK rendering response. */
export interface BrowserSDKTemplateOptions {
  templateData: import('../api/types').SdkRenderResponse;
  key?: never;
  baseUrl?: never;
}
