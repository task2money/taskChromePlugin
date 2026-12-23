/**
 * 页面元素选择 — 纯函数（Shadow open/closed、iframe、截图 URL / 描述拼接）
 * 无 Chrome API 硬依赖（closed Shadow opener 可注入）；content / frame / node --test 共用
 */


if (typeof require === 'function') {
  try { require('./element-picker-dom.js'); } catch (_) { /* content script */ }
}

if (!globalThis.__taskpluginContentBoot?.skip) {
const MAX_TEXT = 120;
const MAX_OUTER = 240;
const MAX_SCREENSHOT_CHARS = 400000;
const SCREENSHOT_MAX_WIDTH = 400;
const DEFAULT_ADJUST_PROMPT = '请分析制定方案并实施';

function truncateText(str, max = MAX_TEXT) {
  const s = String(str || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  return `${s.slice(0, max)}…`;
}


const ELEMENT_PICKER_DOM = (typeof module !== 'undefined' && module.exports && typeof require === 'function')
  ? require('./element-picker-dom.js')
  : (globalThis.ElementPickerDom || {});
const {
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
} = ELEMENT_PICKER_DOM;


function elementClassName(el) {
  if (!el) return '';
  if (typeof el.className === 'string') return el.className;
  return el.getAttribute?.('class') || '';
}

function isStructuredListElement(el) {
  const tag = String(el?.tagName || '').toLowerCase();
  if (tag === 'ul' || tag === 'ol') return true;
  return /\bspace-y-1\b/.test(elementClassName(el));
}

function walkHostAncestors(el, visit) {
  let cur = el;
  while (cur && cur.nodeType === 1) {
    if (visit(cur) === false) break;
    cur = cur.parentElement || null;
  }
}

function resolveHostSurface(el) {
  let found = '';
  walkHostAncestors(el, (n) => {
    const tag = String(n.tagName || '').toLowerCase();
    const cls = elementClassName(n);
    if (tag === 'aside') {
      found = 'aside';
      return false;
    }
    if (/\bapp-modal-overlay\b/.test(cls)) {
      found = 'app-modal-overlay';
      return false;
    }
    return true;
  });
  return found;
}

function resolveHostTestId(el) {
  let hostNode = null;
  walkHostAncestors(el, (n) => {
    const tag = String(n.tagName || '').toLowerCase();
    const cls = elementClassName(n);
    if (tag === 'aside' || /\bapp-modal-overlay\b/.test(cls)) {
      hostNode = n;
      return false;
    }
    return true;
  });
  const hostId = String(hostNode?.getAttribute?.('data-testid') || '').trim();
  if (hostId) return hostId;
  let found = '';
  walkHostAncestors(el, (n) => {
    const id = String(n.getAttribute?.('data-testid') || '').trim();
    if (id && !found) found = id;
    return true;
  });
  return found;
}

function snapshotVisibleText(el, isSensitive, tagName) {
  if (isSensitive) return '[敏感输入已省略]';
  if (tagName === 'input' || tagName === 'textarea') {
    return truncateText(el.getAttribute('placeholder') || el.value || '');
  }
  const raw = String(el.textContent || '').replace(/\s+/g, ' ').trim();
  if (isStructuredListElement(el)) return raw;
  return truncateText(raw);
}

function snapshotOuterHtml(el, isSensitive) {
  if (isSensitive || typeof el.outerHTML !== 'string') return '';
  if (isStructuredListElement(el)) return el.outerHTML;
  return truncateText(el.outerHTML, MAX_OUTER);
}


function snapshotDisjointSelection(elements, options = {}) {
  if (!Array.isArray(elements) || elements.length === 0) {
    throw new Error('snapshotDisjointSelection: 需要至少一个 Element');
  }
  if (elements.length === 1) {
    return snapshotElement(elements[0], options);
  }
  const snaps = elements.map((el) => snapshotElement(el, options));
  return {
    multi: true,
    selectionKind: 'disjoint',
    // 单行：cs1(all_frames) 无 i18n-tx.js，只能内联兜底；门禁按行扫描。
    label: typeof tx === 'function' ? tx('pickMultiSelectLabel', { count: snaps.length }) : `多选 ×${snaps.length}`,
    elements: snaps,
    tagName: '*',
    id: '',
    className: '',
    cssPath: '',
    visibleText: snaps.some((s) => isStructuredListElement({ tagName: s.tagName, className: s.className }))
      ? snaps.map((s) => s.visibleText).filter(Boolean).join(' | ')
      : truncateText(snaps.map((s) => s.visibleText).filter(Boolean).join(' | ')),
    outerHtmlSnippet: snaps.some((s) => isStructuredListElement({ tagName: s.tagName, className: s.className }))
      ? snaps.map((s) => s.outerHtmlSnippet).filter(Boolean).join(' … ')
      : truncateText(
        snaps.map((s) => s.outerHtmlSnippet).filter(Boolean).join(' … '),
        MAX_OUTER,
      ),
    hostSurface: snaps.map((s) => s.hostSurface).filter(Boolean)[0] || '',
    hostTestId: snaps.map((s) => s.hostTestId).filter(Boolean)[0] || '',
    isSensitive: snaps.some((s) => s.isSensitive),
    inShadow: snaps.some((s) => s.inShadow),
    inClosedShadow: snaps.some((s) => s.inClosedShadow) || !!options.closedShadow,
    inIframe: snaps.some((s) => s.inIframe) || !!(options.frameElement || options.inIframe),
    crossOriginIframe: snaps.some((s) => s.crossOriginIframe) || !!options.crossOriginIframe,
    uaShadowHost: snaps.some((s) => s.uaShadowHost),
    uaShadowOpaque: snaps.some((s) => s.uaShadowOpaque),
  };
}

function snapshotElement(el, options = {}) {
  if (!el || el.nodeType !== 1) {
    throw new Error('snapshotElement: 需要 Element 节点');
  }
  const tagName = el.tagName.toLowerCase();
  const typeAttr = (el.getAttribute && el.getAttribute('type')) || '';
  const isSensitive =
    tagName === 'input' &&
    (String(typeAttr).toLowerCase() === 'password' ||
      /password|passwd|pwd/i.test(el.getAttribute?.('name') || '') ||
      /password|passwd|pwd/i.test(el.id || ''));

  const visibleText = snapshotVisibleText(el, isSensitive, tagName);

  const className = elementClassName(el);

  const chain = buildAncestorChain(el, (n) => {
    return !!(n.id === 'taskplugin-float-root' || (n.closest && n.closest('#taskplugin-float-root')));
  });

  const outerHtmlSnippet = snapshotOuterHtml(el, isSensitive);
  const hostSurface = resolveHostSurface(el);
  const hostTestId = resolveHostTestId(el);

  const inShadow = chain.some((n) => n.crossedShadowFromParent) || !!options.closedShadow;
  const frameElement = options.frameElement || null;
  let cssPath = buildCssPath(chain);
  if (frameElement && frameElement.nodeType === 1) {
    const frameChain = buildAncestorChain(frameElement, (n) => {
      return !!(n.id === 'taskplugin-float-root' || (n.closest && n.closest('#taskplugin-float-root')));
    });
    const framePath = buildCssPath(frameChain) || buildElementLabel({
      tagName: frameElement.tagName,
      id: frameElement.id,
      className: typeof frameElement.className === 'string' ? frameElement.className : '',
    });
    cssPath = `${framePath} >>> ${cssPath}`;
  } else if (options.framePathPrefix) {
    cssPath = `${options.framePathPrefix} >>> ${cssPath}`;
  }

  const ua = detectUaShadowOpaque(el, options);

  return {
    tagName,
    id: el.id || '',
    className,
    label: buildElementLabel({ tagName, id: el.id, className }),
    cssPath,
    visibleText,
    outerHtmlSnippet,
    hostSurface,
    hostTestId,
    isSensitive,
    inShadow,
    inClosedShadow: !!options.closedShadow,
    inIframe: !!(frameElement || options.inIframe),
    crossOriginIframe: !!options.crossOriginIframe,
    uaShadowHost: !!ua.uaShadowHost,
    uaShadowOpaque: !!ua.uaShadowOpaque,
  };
}

// OPT-20261007-010: the pick overlay tags the hovered target with a highlight
// class before it is snapshotted, and buildElementLabel folds every class into
// the label. The anchor path (pageAdvisorDomAnchor → snapshotElement) never has
// that class, so Alt+X and Alt+Z disagreed on the same node's label. Strip the
// class around a snapshot and restore it afterwards.
const PICK_HIGHLIGHT_CLASS = 'taskplugin-el-highlight';

function withoutPickHighlight(elements, fn) {
  const list = Array.isArray(elements) ? elements : [elements];
  const stripped = [];
  for (const el of list) {
    const cl = el && el.classList;
    if (cl && typeof cl.contains === 'function' && cl.contains(PICK_HIGHLIGHT_CLASS)) {
      cl.remove(PICK_HIGHLIGHT_CLASS);
      stripped.push(el);
    }
  }
  try {
    return fn();
  } finally {
    for (const el of stripped) {
      try { el.classList.add(PICK_HIGHLIGHT_CLASS); } catch (_) { /* detached */ }
    }
  }
}

function validateAdjustment(adjustment) {  const t = String(adjustment || '').trim();
  if (t.length > 2000) {
    return typeof tx === 'function' ? tx('pickAdjustTooLong') : '调整期望过长（最多 2000 字）';
  }
  return null;
}

function validateScreenshotDataUrl(dataUrl) {
  if (dataUrl == null || dataUrl === '') return null;
  const s = String(dataUrl);
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(s)) {
    return typeof tx === 'function' ? tx('pickScreenshotFormatInvalid') : '截图格式无效（需要 data:image/*;base64）';
  }
  if (s.length > MAX_SCREENSHOT_CHARS) {
    return typeof tx === 'function' ? tx('pickScreenshotTooLarge', { max: MAX_SCREENSHOT_CHARS }) : `截图过大（>${MAX_SCREENSHOT_CHARS} 字符），请取消勾选后重试`;
  }
  return null;
}

/**
 * 校验已上传的截图 URL（禁止再内嵌超大 data URL）
 */
function validateScreenshotUrl(url) {
  if (url == null || url === '') return null;
  const s = String(url).trim();
  if (/^data:/i.test(s)) {
    return typeof tx === 'function' ? tx('pickScreenshotUseUploadedUrl') : '截图应使用已上传的 http(s) URL，请勿内嵌 data URL';
  }
  if (!/^https?:\/\//i.test(s)) {
    return typeof tx === 'function' ? tx('pickScreenshotUrlInvalid') : '截图 URL 无效（需要 http/https）';
  }
  if (s.length > 2000) {
    return typeof tx === 'function' ? tx('pickScreenshotUrlTooLong') : '截图 URL 过长';
  }
  return null;
}

function sourceLocateFormatModule() {
  if (typeof SourceLocateFormat !== 'undefined') return SourceLocateFormat;
  if (typeof require === 'function') {
    try { return require('./source-locate-format.js'); } catch (_) { /* content script */ }
  }
  return null;
}

function formatElementAdjustmentBlock(payload) {
  const pageUrl = String(payload?.pageUrl || '').trim();
  if (!pageUrl) throw new Error('formatElementAdjustmentBlock: pageUrl 必填');
  const adjErr = validateAdjustment(payload?.adjustment);
  if (adjErr) throw new Error(adjErr);
  const el = payload.element;
  if (!el?.label) throw new Error('formatElementAdjustmentBlock: element.label 必填');

  const screenshotUrl = payload.screenshotUrl ? String(payload.screenshotUrl).trim() : '';
  const screenshotDataUrl = payload.screenshotDataUrl ? String(payload.screenshotDataUrl) : '';
  if (screenshotUrl) {
    const uErr = validateScreenshotUrl(screenshotUrl);
    if (uErr) throw new Error(uErr);
  } else if (screenshotDataUrl) {
    const dErr = validateScreenshotDataUrl(screenshotDataUrl);
    if (dErr) throw new Error(dErr);
  }

  const lines = [
    '---',
    '**页面元素调整**',
    `- **页面链接**: ${pageUrl}`,
  ];
  if (payload.pageTitle) {
    lines.push(`- **页面标题**: ${String(payload.pageTitle)}`);
  }
  const isDisjointMulti =
    el.selectionKind === 'disjoint' && Array.isArray(el.elements) && el.elements.length >= 2;
  const sourceLocations = Array.isArray(payload?.sourceLocations) ? payload.sourceLocations : [];
  const format = sourceLocateFormatModule();
  if (isDisjointMulti) {
    lines.push(`- **选择**: 多选 ×${el.elements.length}`);
    el.elements.forEach((item, i) => {
      const n = i + 1;
      if (item?.label) lines.push(`- **元素 ${n}**: \`${item.label}\``);
      if (item?.cssPath) lines.push(`- **选择器 ${n}**: \`${item.cssPath}\``);
      if (item?.visibleText) lines.push(`- **可见文本 ${n}**: "${item.visibleText}"`);
      if (item?.hostSurface) lines.push(`- **宿主表面 ${n}**: ${item.hostSurface}`);
      if (item?.hostTestId) lines.push(`- **data-testid ${n}**: \`${item.hostTestId}\``);
      if (format && sourceLocations[i]) {
        const sourceLine = format.formatElementLine(sourceLocations[i], n);
        if (sourceLine) lines.push(sourceLine);
      }
    });
  } else {
    lines.push(`- **元素**: \`${el.label}\``);
    if (el.cssPath) lines.push(`- **选择器**: \`${el.cssPath}\``);
  }
  if (el.inClosedShadow) lines.push('- **上下文**: closed Shadow DOM');
  else if (el.inShadow) lines.push('- **上下文**: Shadow DOM');
  if (el.uaShadowOpaque) {
    lines.push('- **上下文**: 原生控件 UA Shadow（内部不可穿透，已选中宿主元素）');
  } else if (el.uaShadowHost) {
    lines.push('- **上下文**: 原生控件宿主');
  }
  if (el.crossOriginIframe) lines.push('- **上下文**: 跨域 iframe');
  else if (el.inIframe) lines.push('- **上下文**: 同源 iframe');
  if (!isDisjointMulti && el.visibleText) lines.push(`- **可见文本**: "${el.visibleText}"`);
  if (!isDisjointMulti && el.hostSurface) lines.push(`- **宿主表面**: ${el.hostSurface}`);
  if (!isDisjointMulti && el.hostTestId) lines.push(`- **data-testid**: \`${el.hostTestId}\``);
  if (el.frameNestingDepth > 1) {
    lines.push(`- **iframe 嵌套深度**: ${el.frameNestingDepth}`);
  }
  if (el.outerHtmlSnippet) {
    lines.push(`- **HTML 片段**: \`${el.outerHtmlSnippet}\``);
  }
  if (!isDisjointMulti && format && sourceLocations[0]) {
    const sourceLine = format.formatElementLine(sourceLocations[0]);
    if (sourceLine) lines.push(sourceLine);
  }
  lines.push(`- **调整期望**: ${String(payload.adjustment).trim()}`);
  if (screenshotUrl) {
    lines.push('- **元素截图**:');
    lines.push(`![element](${screenshotUrl})`);
  } else if (screenshotDataUrl) {
    lines.push('- **元素截图**:');
    lines.push(`![element](${screenshotDataUrl})`);
  }
  return lines.join('\n');
}

function appendElementAdjustmentToDescription(existingDesc, payload) {
  const block = formatElementAdjustmentBlock(payload);
  const base = String(existingDesc || '').trimEnd();
  if (!base) return block;
  return `${base}\n\n${block}`;
}

/** 将 iframe 选择器前缀接到 cssPath 前（`iframe >>> … >>> path`） */
function prefixCssPathWithFrames(cssPath, framePrefixes) {
  const path = String(cssPath || '').trim();
  if (!path || !framePrefixes?.length) return path;
  return `${framePrefixes.join(' >>> ')} >>> ${path}`;
}

/**
 * 给 snapshot 的聚合 cssPath 与 elements[].cssPath 统一加 frame 前缀。
 * 不相交多选常把聚合 cssPath 置空，路径只在 elements 上。
 */
function applyFramePrefixesToSnapshot(snapshot, framePrefixes) {
  if (!snapshot || !framePrefixes?.length) return snapshot;
  const next = { ...snapshot };
  if (next.cssPath) next.cssPath = prefixCssPathWithFrames(next.cssPath, framePrefixes);
  if (Array.isArray(next.elements)) {
    next.elements = next.elements.map((el) => ({
      ...el,
      cssPath: prefixCssPathWithFrames(el.cssPath, framePrefixes),
    }));
  }
  return next;
}

const ElementPicker = {
  truncateText,
  buildElementLabel,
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
  toggleDisjointSelection,
  unionClientRects,
  snapshotDisjointSelection,
  snapshotElement,
  resolveHostSurface,
  resolveHostTestId,
  isStructuredListElement,
  withoutPickHighlight,
  validateAdjustment,
  validateScreenshotDataUrl,
  validateScreenshotUrl,
  formatElementAdjustmentBlock,
  appendElementAdjustmentToDescription,
  prefixCssPathWithFrames,
  applyFramePrefixesToSnapshot,
  MAX_TEXT,
  MAX_OUTER,
  MAX_SCREENSHOT_CHARS,
  SCREENSHOT_MAX_WIDTH,
  DEFAULT_ADJUST_PROMPT,
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = ElementPicker;
}
if (typeof globalThis !== 'undefined') {
  globalThis.ElementPicker = ElementPicker;
}
if (typeof globalThis !== 'undefined') {
  Object.assign(globalThis, {
    MAX_TEXT, MAX_OUTER, MAX_SCREENSHOT_CHARS, SCREENSHOT_MAX_WIDTH,
    DEFAULT_ADJUST_PROMPT, truncateText, buildElementLabel, CSS_escapeId,
    CSS_escapeClass, normalizeClassList, buildCssPath,
    getParentCrossingShadow, getOpenOrClosedShadowRoot, hitTestInRoot,
    deepElementFromPoint, buildAncestorChain, resolveComposedElement,
    pierceSameOriginIframe, isLikelyUaShadowHost, detectUaShadowOpaque,
    normalizeFrameUrl, urlsLikelySameFrame, findIframeElementByUrl,
    buildFramePathFromRoot, accumulateFrameViewportRect,
    getChildElementIndex, getNthOfType, unionClientRects,
    toggleDisjointSelection, snapshotDisjointSelection, snapshotElement, withoutPickHighlight,
    resolveHostSurface, resolveHostTestId, isStructuredListElement,
    validateAdjustment, validateScreenshotDataUrl, validateScreenshotUrl,
    formatElementAdjustmentBlock, appendElementAdjustmentToDescription,
    prefixCssPathWithFrames, applyFramePrefixesToSnapshot,
  });
}
}
