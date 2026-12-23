'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');

const {
  validateAdjustment,
  validateScreenshotDataUrl,
  validateScreenshotUrl,
  formatElementAdjustmentBlock,
  appendElementAdjustmentToDescription,
} = require('../lib/element-picker.js');

describe('validateAdjustment', () => {
  it('allows empty adjustment', () => {
    assert.equal(validateAdjustment(''), null);
  });
  it('rejects overly long adjustment', () => {
    assert.equal(validateAdjustment('a'.repeat(2001)), '调整期望过长（最多 2000 字）');
  });
});

describe('validateScreenshotDataUrl / validateScreenshotUrl', () => {
  it('rejects non-image data url', () => {
    assert.match(validateScreenshotDataUrl('data:text/plain;base64,YQ=='), /截图格式无效/);
  });

  it('rejects data url as screenshotUrl', () => {
    assert.match(validateScreenshotUrl('data:image/jpeg;base64,abc'), /http/);
  });

  it('accepts https screenshot url', () => {
    assert.equal(validateScreenshotUrl('https://cdn.example/a.jpg'), null);
  });
});

describe('formatElementAdjustmentBlock', () => {
  it('prefers uploaded screenshotUrl over data url', () => {
    const block = formatElementAdjustmentBlock({
      pageUrl: 'https://a.test/',
      element: {
        label: 'span.x',
        cssPath: 'div#host >>> span.x',
        inClosedShadow: true,
        crossOriginIframe: true,
      },
      adjustment: '改色',
      screenshotUrl: 'https://cdn.example/shot.jpg',
      screenshotDataUrl: 'data:image/jpeg;base64,should-not-appear',
    });
    assert.match(block, /closed Shadow DOM/);
    assert.match(block, /跨域 iframe/);
    assert.match(block, /!\[[^\]]*\]\(https:\/\/cdn\.example\/shot\.jpg\)/);
    assert.doesNotMatch(block, /should-not-appear/);
  });

  it('annotates UA Shadow opaque host', () => {
    const block = formatElementAdjustmentBlock({
      pageUrl: 'https://a.test/',
      element: {
        label: 'video',
        uaShadowOpaque: true,
        frameNestingDepth: 2,
      },
      adjustment: '加大控件',
    });
    assert.match(block, /UA Shadow/);
    assert.match(block, /iframe 嵌套深度/);
  });

  it('throws when pageUrl missing', () => {
    assert.throws(
      () => formatElementAdjustmentBlock({
        pageUrl: '',
        element: { label: 'div' },
        adjustment: 'x',
      }),
      /pageUrl/,
    );
  });
});

describe('appendElementAdjustmentToDescription', () => {
  it('appends after existing description', () => {
    const next = appendElementAdjustmentToDescription('已有描述', {
      pageUrl: 'https://a.test/',
      element: { label: 'a.link' },
      adjustment: '改链接颜色',
    });
    assert.ok(next.startsWith('已有描述\n\n---'));
  });
});

