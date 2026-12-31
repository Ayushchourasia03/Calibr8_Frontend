// Minimal Chrome DevTools Protocol driver (Node 22 global WebSocket).
// usage: node cdp.mjs <plan.json> <outDir>
import fs from 'node:fs';
import path from 'node:path';

const [, , planFile, outDir] = process.argv;
const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const BASE = plan.base;

const targets = await (await fetch('http://127.0.0.1:9333/json/list')).json();
let page = targets.find((t) => t.type === 'page');
if (!page) page = await (await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' })).json();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pending = new Map();
const listeners = [];
ws.onmessage = (m) => {
  const msg = JSON.parse(m.data);
  if (msg.id && pending.has(msg.id)) {
    const { res, rej } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? rej(new Error(JSON.stringify(msg.error))) : res(msg.result);
  } else if (msg.method) listeners.forEach((l) => l(msg));
};
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const logs = [];
let net = [];
listeners.push((m) => {
  if (m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type)) logs.push({ at: cur, type: m.params.type, text: m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300) });
  if (m.method === 'Runtime.exceptionThrown') logs.push({ at: cur, type: 'exception', text: (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text).slice(0, 400) });
  if (m.method === 'Log.entryAdded' && ['error', 'warning'].includes(m.params.entry.level)) logs.push({ at: cur, type: 'log-' + m.params.entry.level, text: (m.params.entry.text + ' ' + (m.params.entry.url ?? '')).slice(0, 300) });
  if (m.method === 'Network.responseReceived') net.push({ url: m.params.response.url, status: m.params.response.status, type: m.params.type, id: m.params.requestId });
  if (m.method === 'Network.loadingFinished') { const n = net.find((x) => x.id === m.params.requestId); if (n) n.bytes = m.params.encodedDataLength; }
  if (m.method === 'Network.loadingFailed') net.push({ url: m.params.requestId, failed: m.params.errorText });
});
let cur = '';
await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');
await send('Network.enable');
const apiLog=[];
if (plan.stubs) {
  await send('Fetch.enable', { patterns: [{ urlPattern: '*/api/*' }] });
  listeners.push(async (m) => {
    if (m.method !== 'Fetch.requestPaused') return;
    const u = m.params.request.url; const meth = m.params.request.method;
    apiLog.push({ at: cur, meth, url: u.replace(BASE, '') });
    const over = (curStubs || []).concat(plan.stubs).find((x) => new RegExp(x.re).test(meth + ' ' + u.replace(BASE, '')));
    const st = over ? over.status ?? 200 : 404;
    const body = over ? JSON.stringify(over.body ?? {}) : JSON.stringify({ success: false, error: { code: 'NOT_FOUND', message: 'stub missing' } });
    send('Fetch.fulfillRequest', { requestId: m.params.requestId, responseCode: st, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from(body).toString('base64') }).catch(() => {});
  });
}
let curStubs = [];
await send('Page.addScriptToEvaluateOnNewDocument', {
  source: `window.__cls=0;window.__lcp=0;window.__longtasks=0;
  try{new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});
  new PerformanceObserver(l=>{const e=l.getEntries().at(-1); window.__lcp=e.startTime; window.__lcpEl=(e.element&&(e.element.tagName+'.'+String(e.element.className).slice(0,60)))||''}).observe({type:'largest-contentful-paint',buffered:true});
  new PerformanceObserver(l=>{for(const e of l.getEntries()) window.__longtasks+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true});}catch(e){}`,
});

const evaluate = async (expr) => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;

async function setViewport(w, h, mobile = false) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
}

const results = [];
for (const step of plan.steps) {
  cur = step.name;
  if (step.storage) {
    await send('Page.navigate', { url: BASE + '/favicon.svg' });
    await sleep(300);
    await evaluate(`(()=>{localStorage.clear();sessionStorage.clear();${Object.entries(step.storage).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)});`).join('')}${(step.session ?? []).map(([k, v]) => `sessionStorage.setItem(${JSON.stringify(k)},${JSON.stringify(v)});`).join('')}})()`);
  }
  curStubs = step.stubs || [];
  await send('Network.setCacheDisabled', { cacheDisabled: !!step.nocache });
  if (step.throttle) await send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  else await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  if (step.cpu) await send('Emulation.setCPUThrottlingRate', { rate: step.cpu }); else await send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await setViewport(step.w ?? 1440, step.h ?? 900, (step.w ?? 1440) < 700);
  net = [];
  const t0 = Date.now();
  if (step.url) await send('Page.navigate', { url: BASE + step.url });
  await sleep(step.wait ?? 2500);
  for (const a of step.actions ?? []) {
    if (a.eval) await evaluate(a.eval);
    if (a.click) await evaluate(`(()=>{const el=[...document.querySelectorAll(${JSON.stringify(a.sel ?? 'button,a,[role=tab],label')})].find(e=>e.textContent.trim().includes(${JSON.stringify(a.click)})||e.getAttribute('aria-label')===${JSON.stringify(a.click)});if(el){el.click();return true}return false})()`);
    if (a.key) await send('Input.dispatchKeyEvent', { type: 'keyDown', key: a.key, code: a.code ?? a.key, windowsVirtualKeyCode: a.vk ?? 0 }), await send('Input.dispatchKeyEvent', { type: 'keyUp', key: a.key, code: a.code ?? a.key, windowsVirtualKeyCode: a.vk ?? 0 });
    await sleep(a.wait ?? 700);
  }
  const metrics = await evaluate(`(()=>{
    const de=document.documentElement;
    const over=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1&&getComputedStyle(e).position!=='fixed'}).slice(0,6).map(e=>e.tagName+'.'+String(e.className).slice(0,50));
    const small=[...document.querySelectorAll('a,button,[role=tab],input,select,summary')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(r.width<24||r.height<24)}).length;
    const nav=performance.getEntriesByType('navigation')[0]||{};
    const fcp=(performance.getEntriesByName('first-contentful-paint')[0]||{}).startTime||0;
    const h=[...document.querySelectorAll('h1,h2,h3')].slice(0,12).map(e=>e.tagName+':'+e.textContent.trim().slice(0,40));
    const imgsNoAlt=[...document.querySelectorAll('img')].filter(i=>!i.hasAttribute('alt')).length;
    const unlabeled=[...document.querySelectorAll('button,a')].filter(e=>e.getBoundingClientRect().width>0&&!e.textContent.trim()&&!e.getAttribute('aria-label')&&!e.getAttribute('title')).length;
    const fonts=new Set([...document.querySelectorAll('body *')].slice(0,3000).map(e=>getComputedStyle(e).fontFamily.split(',')[0])).size;
    const sizes=new Set([...document.querySelectorAll('body *')].slice(0,3000).filter(e=>e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>getComputedStyle(e).fontSize)).size;
    return {title:document.title,docW:de.scrollWidth,vw:innerWidth,docH:de.scrollHeight,overflowX:de.scrollWidth>innerWidth+1,over,small,domNodes:document.querySelectorAll('*').length,fcp:Math.round(fcp),lcp:Math.round(window.__lcp||0),lcpEl:window.__lcpEl,cls:+(window.__cls||0).toFixed(4),longTaskMs:Math.round(window.__longtasks||0),ttfb:Math.round(nav.responseStart||0),dcl:Math.round(nav.domContentLoadedEventEnd||0),h,imgsNoAlt,unlabeled,fonts,fontSizes:sizes,theme:de.dataset.theme,path:location.pathname+location.search,focus:document.activeElement&&(document.activeElement.tagName+':'+(document.activeElement.getAttribute('aria-label')||document.activeElement.textContent.trim().slice(0,30)))};
  })()`);
  if (step.extra) metrics.extra = await evaluate(step.extra);
  const js = net.filter((n) => /\.js(\?|$)/.test(n.url)).reduce((s, n) => s + (n.bytes || 0), 0);
  const css = net.filter((n) => /\.css(\?|$)|fonts\.googleapis/.test(n.url)).reduce((s, n) => s + (n.bytes || 0), 0);
  const fontsB = net.filter((n) => /gstatic|\.woff2/.test(n.url)).reduce((s, n) => s + (n.bytes || 0), 0);
  const third = [...new Set(net.filter((n) => n.url.startsWith('http') && !n.url.startsWith(BASE)).map((n) => new URL(n.url).host))];
  metrics.network = { requests: net.length, jsKB: Math.round(js / 1024), cssKB: Math.round(css / 1024), fontKB: Math.round(fontsB / 1024), thirdParty: third, failed: net.filter((n) => n.failed || n.status >= 400).map((n) => (n.status ?? '') + ' ' + (n.url || '').slice(0, 120)) };
  if (step.shot !== false) {
    const full = step.full ?? false;
    let params = { format: 'png' };
    if (full) {
      const h = Math.min(metrics.docH, 6000);
      await setViewport(step.w ?? 1440, h, (step.w ?? 1440) < 700);
      await sleep(400);
    }
    const { data } = await send('Page.captureScreenshot', params);
    fs.writeFileSync(path.join(outDir, `${step.name}.png`), Buffer.from(data, 'base64'));
  }
  results.push({ name: step.name, ms: Date.now() - t0, ...metrics });
  console.log(step.name, JSON.stringify({ path: metrics.path, overflowX: metrics.overflowX, lcp: metrics.lcp, cls: metrics.cls, errs: logs.filter((l) => l.at === step.name).length }));
}
fs.writeFileSync(path.join(outDir, 'results.json'), JSON.stringify({ results, logs, apiLog }, null, 1));
ws.close();
