export interface ApiClientOptions {
  key: string;
  baseUrl?: string;
}

export interface SdkRenderRequest {
  template_id: string;
}

export interface SdkRenderResponse {
  /** Complete response from /public/v1/sdk/render or the Google add-on template detail endpoint. */
  template_data: any;
  dimensions: { width: number; height: number; label: string };
  backgroundColor: string;
  frontLayers: any[];
  backLayers?: any[];
  fontManifest: { family: string; weight: number; style?: 'normal' | 'italic'; url?: string }[];
  sample_data?: any;
}
