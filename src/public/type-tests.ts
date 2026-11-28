import { HundredPrints } from './hundred-prints';
import { BrowserSDK } from '../browser-sdk';
import type { TemplateRenderPayload } from './types';

declare const hp: HundredPrints;

void hp.render({ templateId: 'tpl', output: { format: 'png', side: 'front' } });
void hp.render({ templateId: 'tpl', output: { format: 'pdf', includeBack: true } });

// @ts-expect-error Images require an explicit side.
void hp.render({ templateId: 'tpl', output: { format: 'png' } });
// @ts-expect-error Images do not accept includeBack.
void hp.render({ templateId: 'tpl', output: { format: 'png', side: 'front', includeBack: true } });
// @ts-expect-error PDFs do not accept side.
void hp.render({ templateId: 'tpl', output: { format: 'pdf', side: 'back' } });
// @ts-expect-error Convenience image methods require side.
void hp.png({ templateId: 'tpl' });

declare const templateData: TemplateRenderPayload;
const keyed = new HundredPrints({ publishableKey: 'pk_test' });
// @ts-expect-error Keyed calls still require a template ID.
void keyed.png({ side: 'front' });
const direct = new HundredPrints({ templateData });
void direct.png({ side: 'front' });
void direct.pdf({ includeBack: true });
void direct.render({ output: { format: 'png', side: 'front' } });
void direct.renderTo('#preview', { output: { format: 'png', side: 'front' } });
void direct.download({ output: { format: 'pdf' } });

const keyedLegacy = new BrowserSDK({ key: 'pk_test' });
// @ts-expect-error Keyed legacy calls still require a template ID.
void keyedLegacy.render({ format: 'png' });
const directLegacy = new BrowserSDK({ templateData });
void directLegacy.render({ format: 'png' });
void directLegacy.renderBulk({ rows: [] });
void directLegacy.preview({ container: document.body });
