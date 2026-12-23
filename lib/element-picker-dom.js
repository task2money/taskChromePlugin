/**
 * 页面元素选择 — DOM 标签 / CSS 路径 / Shadow / iframe / 命中测试
 * 由 element-picker.js 门面加载；content / frame / node --test 共用
 */

if (!globalThis.__taskpluginContentBoot?.skip) {
function buildElementLabel(parts) {
  const tag = String(parts?.tagName || 'unknown').toLowerCase();
  const id = parts?.id ? `#${CSS_escapeId(parts.id)}` : '';
  const classes = normalizeClassList(parts?.className)
    .map((c) => `.${CSS_escapeClass(c)}`)
    .join('');
  return `${tag}${id}${classes}`;
}

function CSS_escapeId(id) {
  return String(id).replace(/([ !"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
}

function CSS_escapeClass(c) {
  return String(c).replace(/([ !"#$%&'()*+,./:;<=>?@[\\\]^`{|}~])/g, '\\$1');
}

function normalizeClassList(className) {
  if (Array.isArray(className)) {
    return className.map((c) => String(c).trim()).filter(Boolean);
  }
  return String(className || '')
    .split(/\s+/)
    .map((c) => c.trim())
    .filter(Boolean);
}

function buildCssPath(chain) {
  if (!Array.isArray(chain) || chain.length === 0) return '';
  const parts = [];
  for (let i = 0; i < chain.length; i++) {
    const node = chain[i];
    const tag = String(node.tagName || '*').toLowerCase();
    let seg;
    if (node.id) {
      seg = `${tag}#${CSS_escapeId(node.id)}`;
    } else {
      const classes = normalizeClassList(node.className)
        .slice(0, 2)
        .map((c) => `.${CSS_escapeClass(c)}`)
        .join('');
      const nth = node.nthOfType != null && node.nthOfType > 1
        ? `:nth-of-type(${node.nthOfType})`
        : '';
      seg = `${tag}${classes}${nth}`;
    }
    if (i === 0) parts.push(seg);
    else if (node.crossedShadowFromParent) parts.push('>>>', seg);
    else parts.push('>', seg);
  }
  return parts.join(' ');
}

function getParentCrossingShadow(el) {
  if (!el || el.nodeType !== 1) return { parent: null, crossedShadow: false };
  if (el.parentElement) return { parent: el.parentElement, crossedShadow: false };
  const root = typeof el.getRootNode === 'function' ? el.getRootNode() : null;
  if (root && root.host && root.host.nodeType === 1) {
    return { parent: root.host, crossedShadow: true };
  }
  return { parent: null, crossedShadow: false };
}

function getOpenOrClosedShadowRoot(el, opener) {
  if (!el || el.nodeType !== 1) return null;
  if (typeof opener === 'function') {
    try {
      return opener(el) || null;
    } catch (_) {
      return null;
    }
  }
  if (typeof chrome !== 'undefined' && chrome.dom && typeof chrome.dom.openOrClosedShadowRoot === 'function') {
    try {
      return chrome.dom.openOrClosedShadowRoot(el) || null;
    } catch (_) { /* ignore */ }
  }
  return el.shadowRoot || null;
}

function hitTestInRoot(root, clientX, clientY) {
  if (!root || typeof root.querySelectorAll !== 'function') return null;
  const nodes = root.querySelectorAll('*');
  let best = null;
  let bestArea = Infinity;
  for (const el of nodes) {
    if (!el.getBoundingClientRect) continue;
    const r = el.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) continue;
    if (clientX < r.left || clientX > r.right || clientY < r.top || clientY > r.bottom) continue;
    const area = r.width * r.height;
    if (area < bestArea) {
      bestArea = area;
      best = el;
    }
  }
  return best;
}

/**
 * 视口坐标深入 open/closed Shadow（不含跨 iframe）
 */
function deepElementFromPoint(doc, clientX, clientY, options = {}) {
  if (!doc || typeof doc.elementFromPoint !== 'function') {
    return { el: null, closedShadow: false };
  }
  let el = doc.elementFromPoint(clientX, clientY);
  if (!el || el.nodeType !== 1) return { el: null, closedShadow: false };
  if (typeof options.isExcluded === 'function' && options.isExcluded(el)) {
    return { el: null, closedShadow: false };
  }

  let closedShadow = false;
  const maxDepth = options.maxDepth || 24;
  for (let i = 0; i < maxDepth; i++) {
    const sr = getOpenOrClosedShadowRoot(el, options.openShadowRoot);
    if (!sr) break;
    if (sr.mode === 'closed') closedShadow = true;
    const inner = hitTestInRoot(sr, clientX, clientY);
    if (!inner || inner === el) break;
    if (typeof options.isExcluded === 'function' && options.isExcluded(inner)) break;
    el = inner;
  }
  return { el, closedShadow };
}

function buildAncestorChain(el, isExcluded) {
  const chain = [];
  let cur = el;
  let crossedIntoCurrent = false;
  while (cur && cur.nodeType === 1) {
    if (typeof isExcluded === 'function' && isExcluded(cur)) break;
    if (typeof document !== 'undefined' && cur === document.documentElement) {
      chain.unshift({
        tagName: 'html',
        id: cur.id || '',
        className: typeof cur.className === 'string' ? cur.className : '',
        nthOfType: 1,
        crossedShadowFromParent: crossedIntoCurrent,
      });
      break;
    }
    const tag = cur.tagName;
    let nth = 1;
    let sib = cur.previousElementSibling;
    while (sib) {
      if (sib.tagName === tag) nth += 1;
      sib = sib.previousElementSibling;
    }
    chain.unshift({
      tagName: tag,
      id: cur.id || '',
      className: typeof cur.className === 'string' ? cur.className : (cur.getAttribute?.('class') || ''),
      nthOfType: nth,
      crossedShadowFromParent: crossedIntoCurrent,
    });
    if (cur.id && !crossedIntoCurrent) break;

    const { parent, crossedShadow } = getParentCrossingShadow(cur);
    crossedIntoCurrent = crossedShadow;
    cur = parent;
  }
  return chain;
}

function resolveComposedElement(event, isExcluded) {
  const path = typeof event?.composedPath === 'function' ? event.composedPath() : [event?.target];
  for (const n of path) {
    if (!n || n.nodeType !== 1) continue;
    if (typeof isExcluded === 'function' && isExcluded(n)) continue;
    return n;
  }
  return null;
}

function pierceSameOriginIframe(iframe, clientX, clientY, options = {}) {
  if (!iframe || String(iframe.tagName || '').toUpperCase() !== 'IFRAME') {
    throw new Error('pierceSameOriginIframe: 需要 iframe 元素');
  }
  let doc;
  try {
    doc = iframe.contentDocument;
  } catch (_) {
    const err = new Error(typeof tx === 'function' ? tx('pickCrossOriginIframe') : '跨域 iframe 无法选择内部元素');
    err.code = 'CROSS_ORIGIN_IFRAME';
    throw err;
  }
  if (!doc) {
    const err = new Error(typeof tx === 'function' ? tx('pickCrossOriginIframe') : '跨域 iframe 无法选择内部元素');
    err.code = 'CROSS_ORIGIN_IFRAME';
    throw err;
  }
  const rect = iframe.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const deep = deepElementFromPoint(doc, x, y, {
    openShadowRoot: options.openShadowRoot,
  });
  const inner = deep.el || doc.elementFromPoint(x, y);
  if (!inner || inner.nodeType !== 1) {
    throw new Error('iframe 内未命中元素');
  }
  return { el: inner, closedShadow: !!deep.closedShadow };
}

/**
 * Chromium UA Shadow 宿主：扩展无法 openOrClosedShadowRoot 进入内部。
 * 仅做识别与标注，不伪造内部穿透。
 */
function isLikelyUaShadowHost(el) {
  if (!el || el.nodeType !== 1) return false;
  const tag = String(el.tagName || '').toLowerCase();
  if (tag === 'video' || tag === 'audio' || tag === 'select' || tag === 'meter'
    || tag === 'progress' || tag === 'embed' || tag === 'object') {
    return true;
  }
  if (tag === 'input') {
    const t = String(el.getAttribute?.('type') || 'text').toLowerCase();
    return [
      'range', 'color', 'date', 'time', 'datetime-local', 'month', 'week',
      'file', 'checkbox', 'radio',
    ].includes(t);
  }
  return false;
}

/**
 * 若宿主像 UA Shadow 且 opener 打不开 shadow，则标记不可穿透。
 */
function detectUaShadowOpaque(el, options = {}) {
  if (!isLikelyUaShadowHost(el)) {
    return { uaShadowHost: false, uaShadowOpaque: false };
  }
  const sr = getOpenOrClosedShadowRoot(el, options.openShadowRoot);
  if (sr) {
    return { uaShadowHost: true, uaShadowOpaque: false };
  }
  return { uaShadowHost: true, uaShadowOpaque: true };
}

function normalizeFrameUrl(url) {
  const raw = String(url || '').trim();
  if (!raw) return '';
  try {
    const u = new URL(raw, 'https://taskplugin.invalid');
    u.hash = '';
    let path = u.pathname || '/';
    if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
    if (u.protocol === 'about:') return u.href;
    return `${u.protocol}//${u.host}${path}${u.search}`;
  } catch (_) {
    return raw;
  }
}

function urlsLikelySameFrame(a, b) {
  if (!a || !b) return false;
  if (a === b) return true;
  const na = normalizeFrameUrl(a);
  const nb = normalizeFrameUrl(b);
  if (na && nb && na === nb) return true;
  try {
    const ua = new URL(a);
    const ub = new URL(b);
    if (ua.origin !== ub.origin) return false;
    const pa = (ua.pathname || '/').replace(/\/$/, '') || '/';
    const pb = (ub.pathname || '/').replace(/\/$/, '') || '/';
    return pa === pb && ua.search === ub.search;
  } catch (_) {
    return false;
  }
}

/**
 * 在文档中按 URL 对齐查找 iframe（src 或同源 contentWindow.location）
 */
function findIframeElementByUrl(rootDoc, frameUrl) {
  if (!rootDoc || !frameUrl || typeof rootDoc.querySelectorAll !== 'function') return null;
  const iframes = Array.from(rootDoc.querySelectorAll('iframe'));
  let match = iframes.find((f) => f.src && urlsLikelySameFrame(f.src, frameUrl));
  if (match) return match;
  for (const f of iframes) {
    try {
      const href = f.contentWindow?.location?.href;
      if (href && urlsLikelySameFrame(href, frameUrl)) return f;
    } catch (_) { /* cross-origin */ }
  }
  return null;
}

/**
 * 从 getAllFrames 结果构建「顶层之下 → leaf」路径（不含 frameId 0）
 */
function buildFramePathFromRoot(frames, leafFrameId) {
  const list = Array.isArray(frames) ? frames : [];
  const byId = new Map();
  for (const f of list) {
    if (f && f.frameId != null) byId.set(f.frameId, f);
  }
  const chain = [];
  let cur = byId.get(leafFrameId);
  const guard = new Set();
  while (cur && cur.frameId !== 0 && !guard.has(cur.frameId)) {
    guard.add(cur.frameId);
    chain.push({
      frameId: cur.frameId,
      parentFrameId: cur.parentFrameId,
      url: cur.url || '',
    });
    cur = byId.get(cur.parentFrameId);
  }
  chain.reverse();
  return chain;
}

/**
 * 将 leaf 内矩形与各层父 iframe 矩形累加成顶层视口坐标
 * @param {{left:number,top:number,width:number,height:number}} leafRect
 * @param {Array<{left:number,top:number}>} ancestorIframeRects 与 framePath 同序（近顶 → 近 leaf）
 */
function accumulateFrameViewportRect(leafRect, ancestorIframeRects) {
  let left = Number(leafRect?.left) || 0;
  let top = Number(leafRect?.top) || 0;
  for (const r of ancestorIframeRects || []) {
    left += Number(r?.left) || 0;
    top += Number(r?.top) || 0;
  }
  return {
    left,
    top,
    width: Number(leafRect?.width) || 0,
    height: Number(leafRect?.height) || 0,
  };
}

/**
 * 在父节点 element children 中的 1-based 下标
 */
function getChildElementIndex(el) {
  if (!el || el.nodeType !== 1 || !el.parentElement) return 1;
  let nth = 1;
  let sib = el.parentElement.firstElementChild;
  while (sib) {
    if (sib === el) return nth;
    nth += 1;
    sib = sib.nextElementSibling;
  }
  return 1;
}

/**
 * 同 tag 的 :nth-of-type 序号（1-based）
 */
function getNthOfType(el) {
  if (!el || el.nodeType !== 1) return 1;
  const tag = el.tagName;
  let nth = 1;
  let sib = el.previousElementSibling;
  while (sib) {
    if (sib.tagName === tag) nth += 1;
    sib = sib.previousElementSibling;
  }
  return nth;
}

/**
 * 视口矩形并集（client rect 风格）
 */
function unionClientRects(rects) {
  const list = (Array.isArray(rects) ? rects : []).filter(
    (r) => r && Number(r.width) > 0 && Number(r.height) > 0,
  );
  if (list.length === 0) {
    return { left: 0, top: 0, width: 0, height: 0 };
  }
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const r of list) {
    const l = Number(r.left) || 0;
    const t = Number(r.top) || 0;
    const w = Number(r.width) || 0;
    const h = Number(r.height) || 0;
    left = Math.min(left, l);
    top = Math.min(top, t);
    right = Math.max(right, l + w);
    bottom = Math.max(bottom, t + h);
  }
  return {
    left,
    top,
    width: Math.max(0, right - left),
    height: Math.max(0, bottom - top),
  };
}

function toggleDisjointSelection(selected, el) {
  const list = Array.isArray(selected) ? selected.slice() : [];
  if (!el || el.nodeType !== 1) return list;
  const idx = list.indexOf(el);
  if (idx >= 0) list.splice(idx, 1);
  else list.push(el);
  return list;
}

const ElementPickerDom = {
  buildElementLabel,
  CSS_escapeId,
  CSS_escapeClass,
  normalizeClassList,
  buildCssPath,
  getParentCrossingShadow,
  getOpenOrClosedShadowRoot,
  hitTestInRoot,
  deepElementFromPoint,
  buildAncestorChain,
  resolveComposedElement,
  pierceSameOriginIframe,
  isLikelyUaShadowHost,
  detectUaShadowOpaque,
  normalizeFrameUrl,
  urlsLikelySameFrame,
  findIframeElementByUrl,
  buildFramePathFromRoot,
  accumulateFrameViewportRect,
  getChildElementIndex,
  getNthOfType,
  unionClientRects,
  toggleDisjointSelection,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ElementPickerDom;
}
if (typeof globalThis !== 'undefined') {
  globalThis.ElementPickerDom = ElementPickerDom;
  Object.assign(globalThis, ElementPickerDom);
}
}
