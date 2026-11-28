import { chromium } from 'playwright-core';
import { resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';

const fontDataUrl = process.env.FONT_FIXTURE
  ? `data:font/ttf;base64,${readFileSync(process.env.FONT_FIXTURE).toString('base64')}`
  : null;
const fontFamily = process.env.FONT_FAMILY || 'Inter';

const chromePath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find(path => path && existsSync(path));
if (!chromePath) throw new Error('Set CHROME_PATH to a Chromium browser executable');

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: ['--no-sandbox'],
});
try {
  const page = await browser.newPage();
  const browserWarnings = [];
  page.on('console', message => { if (message.type() === 'warning' || message.type() === 'error') browserWarnings.push(message.text()); });
  await page.goto('about:blank');
  await page.addScriptTag({ path: resolve('dist/100prints-sdk.umd.js') });
  const result = await page.evaluate(async ({ fontDataUrl, fontFamily }) => {
    const canvas = document.createElement('canvas');
    canvas.width = 40; canvas.height = 20;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f00'; ctx.fillRect(0, 0, 20, 20);
    ctx.fillStyle = '#00f'; ctx.fillRect(20, 0, 20, 20);
    const photo = canvas.toDataURL('image/png');
    const frontLayers = [
      { id: 'text', type: 'text', x: 5, y: 5, width: 100, height: 25, content: '{{Name}}',
        fontFamily: fontDataUrl ? fontFamily : 'Arial', fontWeight: fontDataUrl ? 700 : 400,
        fontUrl: fontDataUrl, fontSize: 14, color: '#111', visible: true },
      ...(fontDataUrl ? [{ id: 'text-italic', type: 'text', x: 105, y: 5, width: 80, height: 25,
        content: 'Italic', fontFamily, fontWeight: 700, fontStyle: 'italic',
        fontUrl: fontDataUrl, fontSize: 14, color: '#111', visible: true }] : []),
      { id: 'shape', type: 'shape', x: 110, y: 5, width: 35, height: 25, color: '#0a0',
        borderWidth: 2, borderColor: '#000', borderRadius: 8, visible: true },
      { id: 'image', type: 'image', x: 5, y: 35, width: 45, height: 35, content: photo,
        borderWidth: 3, borderColor: '#333', borderRadius: 5, visible: true },
      { id: 'svg', type: 'shape', x: 55, y: 35, width: 35, height: 35,
        content: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="currentColor"/></svg>',
        color: '#f0f', visible: true },
      { id: 'qr', type: 'qr', x: 95, y: 35, width: 35, height: 35, content: 'hello', visible: true },
      { id: 'barcode', type: 'barcode', x: 135, y: 35, width: 55, height: 35, content: '123456', visible: true },
      { id: 'textsvg', type: 'textsvg', x: 5, y: 72, width: 45, height: 22,
        content: 'Arc', fontSize: 10, fontFamily: 'Arial', color: '#111', pathType: 'arc-up',
        curvature: 30, shadowColor: '#000000', shadowBlur: 2, visible: true },
      { id: 'table', type: 'table-svg', x: 55, y: 72, width: 55, height: 22, visible: true,
        tableData: { rows: 1, cols: 1, colWidths: [55], rowHeights: [22],
          borderColor: '#000', borderWidth: 1, cells: [[{ bg: '#fff', content: 'Cell',
            fontSize: 10, fontFamily: 'Arial', fontWeight: 'normal', color: '#111',
            textAlign: 'center', verticalAlign: 'middle', padding: 1 }]] } },
      { id: 'chart', type: 'chart-svg', x: 115, y: 72, width: 75, height: 22, visible: true,
        chartData: { subtype: 'progress-bar', categories: [], series: [], percentage: '60',
          colors: ['#0a0'], showLabels: false, showLegend: false, showGrid: false,
          showValues: false, fontFamily: 'Arial' } },
    ];
    const response = { template_data: { id: 'fixture', name: 'Fixture', type: 'id-card',
      backgroundColor: '#ffffff', dimensions: { width: 200, height: 100, label: 'Test' },
      frontLayers, backLayers: [{ id: 'back-shape', type: 'shape', x: 20, y: 20,
        width: 100, height: 50, color: '#abc', visible: true }] },
      dimensions: { width: 200, height: 100, label: 'Test' },
      backgroundColor: '#ffffff', frontLayers, backLayers: [{ id: 'back-shape', type: 'shape', x: 20, y: 20,
        width: 100, height: 50, color: '#abc', visible: true }],
      fontManifest: fontDataUrl ? [
        { family: fontFamily, weight: 700, style: 'normal', url: fontDataUrl },
        { family: fontFamily, weight: 700, style: 'italic', url: fontDataUrl },
      ] : [] };
    const originalFetch = window.fetch.bind(window);
    let fontFetchCount = 0;
    let templateFetchCount = 0;
    window.fetch = async (input, init) => {
      if (String(input).startsWith('https://example.test/')) {
        templateFetchCount++;
        return new Response(JSON.stringify(response), { status: 200, headers: { 'content-type': 'application/json' } });
      }
      if (fontDataUrl && String(input) === fontDataUrl) {
        fontFetchCount++;
        await new Promise(resolve => setTimeout(resolve, 120));
      }
      return originalFetch(input, init);
    };
    const sdk = new window.BrowserSDK.BrowserSDK({ key: 'pk_test', baseUrl: 'https://example.test' });
    const coldStartedAt = performance.now();
    const png = await sdk.render({ templateId: 'fixture', format: 'png', quality: 'draft' });
    const coldRenderMs = performance.now() - coldStartedAt;
    const coldFontFetchCount = fontFetchCount;
    const directSdk = new window.BrowserSDK.BrowserSDK({ templateData: response });
    const directPng = await directSdk.render({ format: 'png', quality: 'draft' });
    const otherResponse = JSON.parse(JSON.stringify(response));
    otherResponse.backgroundColor = '#ff0000';
    const otherDirectSdk = new window.BrowserSDK.BrowserSDK({ templateData: otherResponse });
    const otherDirectPng = await otherDirectSdk.render({ format: 'png', quality: 'draft' });
    const directFetchCount = templateFetchCount;
    const pngWarm = await sdk.render({ templateId: 'fixture', format: 'png', quality: 'draft' });
    const pngStandard = await sdk.render({ templateId: 'fixture', format: 'png', quality: 'standard' });
    const warmFontFetchCount = fontFetchCount;
    const pngHigh = await sdk.render({ templateId: 'fixture', format: 'png', quality: 'high' });
    const pngUltra = await sdk.render({ templateId: 'fixture', format: 'png', quality: 'ultra' });
    const raster = await sdk.render({ templateId: 'fixture', format: 'pdf', quality: 'draft' });
    const vector = await sdk.render({ templateId: 'fixture', format: 'vector-pdf', quality: 'draft' });
    const back = await sdk.render({ templateId: 'fixture', format: 'png', side: 'back', quality: 'draft' });
    const host = document.createElement('div'); document.body.appendChild(host);
    const preview = await sdk.preview({ templateId: 'fixture', container: host });
    const directPreview = await directSdk.preview({ container: host });
    const bulk = await sdk.renderBulk({ templateId: 'fixture', rows: [{ name: 'One' }],
      format: 'vector-pdf', mode: 'merged', quality: 'draft' });
    const directBulk = await directSdk.renderBulk({ rows: [{ name: 'One' }],
      format: 'vector-pdf', mode: 'merged', quality: 'draft' });
    const zipped = await sdk.renderBulk({ templateId: 'fixture', rows: [{ name: 'One' }],
      format: 'vector-pdf', mode: 'zip', quality: 'draft' });

    if (typeof window.HundredPrints !== 'function') throw new Error('window.HundredPrints is not a constructor');
    const hp = new window.HundredPrints({ publishableKey: 'pk_test', baseUrl: 'https://example.test' });
    const v2Front = await hp.png({ templateId: 'fixture', data: { Name: 'V2' }, side: 'front', quality: 'draft' });
    const directHp = new window.HundredPrints({ templateData: response });
    const directV2Front = await directHp.png({ data: { Name: 'V2' }, side: 'front', quality: 'draft' });
    const directV2Other = await directHp.png({ data: { Name: 'Other' }, side: 'front', quality: 'draft' });
    const directV2Pdf = await directHp.pdf({ includeBack: true, quality: 'draft' });
    const v2Back = await hp.png({ templateId: 'fixture', side: 'back', quality: 'draft' });
    const v2Jpeg = await hp.jpeg({ templateId: 'fixture', side: 'front', quality: 'draft' });
    const v2PdfFront = await hp.pdf({ templateId: 'fixture', includeBack: false, quality: 'draft' });
    const v2PdfBoth = await hp.pdf({ templateId: 'fixture', includeBack: true, quality: 'draft' });
    const v2Vector = await hp.vectorPdf({ templateId: 'fixture', includeBack: true, quality: 'draft' });
    const v2Generic = await hp.render({ templateId: 'fixture', output: { format: 'png', side: 'back', quality: 'draft' } });
    const target = document.createElement('img'); target.id = 'v2-target'; document.body.appendChild(target);
    const v2RenderedTo = await hp.renderTo('#v2-target', {
      templateId: 'fixture', output: { format: 'jpeg', side: 'front', quality: 'draft' },
    });
    const directTarget = document.createElement('img'); document.body.appendChild(directTarget);
    const directRenderedTo = await directHp.renderTo(directTarget, {
      output: { format: 'jpeg', side: 'front', quality: 'draft' },
    });
    let downloadClicks = 0;
    const originalAnchorClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function () { downloadClicks++; };
    await hp.download({ templateId: 'fixture', output: { format: 'pdf', includeBack: true, quality: 'draft' }, filename: 'fixture.pdf' });
    const keyedDownloadClicks = downloadClicks;
    await directHp.download({ output: { format: 'pdf', includeBack: true, quality: 'draft' }, filename: 'direct.pdf' });
    HTMLAnchorElement.prototype.click = originalAnchorClick;
    await new Promise(resolve => setTimeout(resolve, 0));
    let invalidSideCode = null;
    try { await hp.render({ templateId: 'fixture', output: { format: 'png' } }); }
    catch (error) { invalidSideCode = error.code; }
    const pngBitmap = await createImageBitmap(png.blob);
    const warmBitmap = await createImageBitmap(pngWarm.blob);
    const pixelData = bitmap => {
      const output = document.createElement('canvas');
      output.width = bitmap.width; output.height = bitmap.height;
      const context = output.getContext('2d');
      context.drawImage(bitmap, 0, 0);
      return context.getImageData(0, 0, output.width, output.height).data;
    };
    const coldPixels = pixelData(pngBitmap);
    const warmPixels = pixelData(warmBitmap);
    const directPixels = pixelData(await createImageBitmap(directPng.blob));
    const otherDirectPixels = pixelData(await createImageBitmap(otherDirectPng.blob));
    const directV2Pixels = pixelData(await createImageBitmap(directV2Front.blob));
    const directEqual = coldPixels.length === directPixels.length && coldPixels.every((value, index) => value === directPixels[index]);
    const instancesIndependent = directPixels.some((value, index) => value !== otherDirectPixels[index]);
    const directV2Equal = pixelData(await createImageBitmap(v2Front.blob)).every((value, index) => value === directV2Pixels[index]);
    const directV2OtherPixels = pixelData(await createImageBitmap(directV2Other.blob));
    const dynamicChanged = directV2Pixels.some((value, index) => value !== directV2OtherPixels[index]);
    const coldWarmEqual = coldPixels.length === warmPixels.length && coldPixels.every((value, index) => value === warmPixels[index]);
    const standardBitmap = await createImageBitmap(pngStandard.blob);
    const highBitmap = await createImageBitmap(pngHigh.blob);
    const ultraBitmap = await createImageBitmap(pngUltra.blob);
    const pdfHeader = async blob => new TextDecoder().decode(new Uint8Array(await blob.slice(0, 5).arrayBuffer()));
    return {
      png: { type: png.blob.type, width: pngBitmap.width, height: pngBitmap.height, bytes: png.blob.size },
      pngStandard: { width: standardBitmap.width, height: standardBitmap.height },
      pngHigh: { width: highBitmap.width, height: highBitmap.height, bytes: pngHigh.blob.size },
      pngUltra: { width: ultraBitmap.width, height: ultraBitmap.height },
      raster: { header: await pdfHeader(raster.blob), bytes: raster.blob.size },
      vector: { header: await pdfHeader(vector.blob), bytes: vector.blob.size,
        pages: ((await vector.blob.text()).match(/\/Type \/Page\b/g) || []).length,
        fonts: [...(await vector.blob.text()).matchAll(/\/BaseFont\s+\/([^\s/]+)/g)].map(match => match[1]) },
      back: { type: back.blob.type, bytes: back.blob.size },
      preview: { width: preview.width, height: preview.height },
      bulk: { header: await pdfHeader(bulk.blob), bytes: bulk.blob.size },
      zipped: { header: await pdfHeader(zipped.blob), bytes: zipped.blob.size },
      v2: {
        global: typeof window.HundredPrints,
        front: { format: v2Front.format, side: v2Front.side, width: v2Front.width, height: v2Front.height, url: v2Front.url.startsWith('blob:') },
        back: { format: v2Back.format, side: v2Back.side },
        jpeg: { format: v2Jpeg.format, type: v2Jpeg.blob.type, side: v2Jpeg.side },
        pdfFront: { format: v2PdfFront.format, pages: v2PdfFront.pages },
        pdfBoth: { format: v2PdfBoth.format, pages: v2PdfBoth.pages },
        vector: { format: v2Vector.format, pages: v2Vector.pages },
        generic: { format: v2Generic.format, side: v2Generic.side },
        renderTo: { assigned: target.src === v2RenderedTo.url, format: v2RenderedTo.format },
        downloadClicks: keyedDownloadClicks,
        invalidSideCode,
      },
      fontFixture: !!fontDataUrl,
      direct: { directEqual, directV2Equal, dynamicChanged, instancesIndependent, directFetchCount,
        renderToAssigned: directTarget.src === directRenderedTo.url, downloadClicks,
        pdfHeader: await pdfHeader(directV2Pdf.blob), pdfPages: directV2Pdf.pages,
        bulkHeader: await pdfHeader(directBulk.blob), bulkBytes: directBulk.blob.size,
        previewWidth: directPreview.width, previewHeight: directPreview.height },
      fontReadiness: fontDataUrl ? {
        coldRenderMs,
        coldFontFetchCount,
        warmFontFetchCount,
        normal: document.fonts.check(`normal 700 16px "${fontFamily}"`, 'Ag'),
        italic: document.fonts.check(`italic 700 16px "${fontFamily}"`, 'Italic'),
        coldWarmEqual,
        faces: [...document.fonts].filter(face => face.family === fontFamily).map(face => ({
          weight: face.weight, style: face.style, status: face.status,
        })),
      } : null,
    };
  }, { fontDataUrl, fontFamily });
  if (result.png.width !== 200 || result.png.height !== 100 || result.pngStandard.width !== 400 || result.pngStandard.height !== 200 || result.pngHigh.width !== 800 || result.pngHigh.height !== 400 || result.pngUltra.width !== 1600 || result.pngUltra.height !== 800) throw new Error('PNG dimensions differ from quality settings');
  if (result.raster.header !== '%PDF-' || result.vector.header !== '%PDF-' || result.bulk.header !== '%PDF-') throw new Error('Invalid PDF output');
  if (!result.direct.directEqual || !result.direct.directV2Equal || !result.direct.dynamicChanged || !result.direct.instancesIndependent || result.direct.directFetchCount !== 1 || !result.direct.renderToAssigned || result.direct.downloadClicks !== 2 || result.direct.pdfHeader !== '%PDF-' || result.direct.pdfPages !== 2 || result.direct.bulkHeader !== '%PDF-' || !result.direct.bulkBytes || result.direct.previewWidth !== 200 || result.direct.previewHeight !== 100) throw new Error('Direct template parity failed');
  if (result.vector.pages !== 2) throw new Error('Vector PDF did not contain front and back pages');
  if (!result.zipped.header.startsWith('PK\u0003\u0004')) throw new Error('Bulk ZIP is invalid');
  if (result.preview.width !== 200 || result.preview.height !== 100 || result.back.type !== 'image/png') throw new Error('Preview or back render failed');
  if (result.v2.global !== 'function' || !result.v2.front.url || result.v2.front.side !== 'front' || result.v2.back.side !== 'back') throw new Error('V2 image API failed');
  if (result.v2.jpeg.type !== 'image/jpeg' || result.v2.jpeg.format !== 'jpeg') throw new Error('V2 JPEG failed');
  if (result.v2.pdfFront.pages !== 1 || result.v2.pdfBoth.pages !== 2 || result.v2.vector.pages !== 2) throw new Error('V2 PDF page semantics failed');
  if (!result.v2.renderTo.assigned || result.v2.downloadClicks !== 1 || result.v2.invalidSideCode !== 'UNSUPPORTED_SIDE') throw new Error('V2 browser helpers failed');
  if (fontDataUrl && !result.vector.fonts.some(font => font.toLowerCase().includes(fontFamily.replace(/\s+/g, '').toLowerCase()))) throw new Error('Custom font was not embedded in vector PDF');
  if (fontDataUrl && (!result.fontReadiness.normal || !result.fontReadiness.italic)) throw new Error('Exact browser font faces were not ready');
  if (fontDataUrl && result.fontReadiness.coldRenderMs < 100) throw new Error('Cold render did not wait for the delayed font source');
  if (fontDataUrl && result.fontReadiness.warmFontFetchCount !== result.fontReadiness.coldFontFetchCount) throw new Error('Warm render fetched fonts again');
  if (fontDataUrl && !result.fontReadiness.coldWarmEqual) throw new Error('Cold and warm renders differ');
  if (browserWarnings.some(warning => /Failed to render layer|Failed to render (?:table|chart) SVG|Curved text shadow skipped/i.test(warning))) throw new Error(`Renderer warning: ${browserWarnings.join(' | ')}`);
  result.browserWarnings = browserWarnings;
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
