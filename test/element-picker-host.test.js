'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  snapshotElement,
  formatElementAdjustmentBlock,
  resolveHostSurface,
  resolveHostTestId,
} = require('../lib/element-picker.js');

function node(tag, { className = '', testid = '', text = '', html = '', children = [] } = {}) {
  const el = {
    nodeType: 1,
    tagName: String(tag).toUpperCase(),
    id: '',
    className,
    parentElement: null,
    children: [],
    textContent: text,
    outerHTML: html,
    previousElementSibling: null,
    getAttribute(name) {
      if (name === 'class') return className || null;
      if (name === 'data-testid') return testid || null;
      return null;
    },
  };
  for (const child of children) {
    child.parentElement = el;
    el.children.push(child);
    if (!el.textContent) el.textContent += child.textContent || '';
  }
  return el;
}

function longListHtml() {
  const items = Array.from({ length: 8 }, (_, i) => `<li>交付物 ${i + 1} 已完成节点语义</li>`).join('');
  return `<ul class="space-y-1">${items}</ul>`;
}

describe('element picker host snapshot', () => {
  it('records aside host surface and full panel testid prefix', () => {
    const list = node('ul', {
      className: 'space-y-1',
      text: '交付物 1 已完成节点语义 交付物 2 已完成节点语义 交付物 3 已完成节点语义 交付物 4 已完成节点语义',
      html: longListHtml(),
    });
    const panel = node('aside', {
      testid: 'system-prompt-skill-task-tree-panel',
      children: [list],
    });
    void panel;
    assert.equal(resolveHostSurface(list), 'aside');
    assert.equal(resolveHostTestId(list), 'system-prompt-skill-task-tree-panel');
    const snap = snapshotElement(list);
    assert.equal(snap.hostSurface, 'aside');
    assert.equal(snap.hostTestId, 'system-prompt-skill-task-tree-panel');
    assert.match(snap.visibleText, /交付物 4/);
    assert.equal(snap.visibleText.includes('…'), false);
    assert.match(snap.outerHtmlSnippet, /交付物 8/);
    assert.equal(snap.outerHtmlSnippet.includes('…'), false);
  });

  it('records app-modal-overlay host and keeps every li in HTML', () => {
    const list = node('div', {
      className: 'space-y-1',
      text: '根行执行中 子行 fetch 子行 audit 子行 model 子行 persist',
      html: `<div class="space-y-1"><div>根行执行中</div><div>子行 fetch</div><div>子行 audit</div><div>子行 model</div><div>子行 persist</div></div>`,
    });
    const overlay = node('div', {
      className: 'app-modal-overlay',
      testid: 'system-prompt-skill-edit-modal',
      children: [list],
    });
    void overlay;
    const snap = snapshotElement(list);
    assert.equal(snap.hostSurface, 'app-modal-overlay');
    assert.equal(snap.hostTestId, 'system-prompt-skill-edit-modal');
    assert.match(snap.outerHtmlSnippet, /子行 persist/);
    const block = formatElementAdjustmentBlock({
      pageUrl: 'https://example.test/system-admin/prompt-skills/',
      element: snap,
      adjustment: '对照同一表面',
    });
    assert.match(block, /宿主表面.*app-modal-overlay/);
    assert.match(block, /data-testid.*system-prompt-skill-edit-modal/);
    assert.match(block, /子行 persist/);
  });

  it('still truncates ordinary non-list elements', () => {
    const long = '普通按钮文案'.repeat(40);
    const btn = node('button', {
      text: long,
      html: `<button>${long}</button>`,
    });
    const snap = snapshotElement(btn);
    assert.equal(snap.hostSurface, '');
    assert.ok(snap.visibleText.endsWith('…'));
    assert.ok(snap.visibleText.length <= 121);
    assert.ok(snap.outerHtmlSnippet.endsWith('…'));
  });
});
