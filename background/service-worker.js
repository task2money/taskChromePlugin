/**
 * Background Service Worker
 * 功能：
 *  - 顶层注册 webRequest 监听器，自动捕获错误响应
 *  - 将错误请求暂存到 chrome.storage
 *  - 作为 DevTools panel 与 popup 之间的消息桥梁
 */

importScripts(
  // i18n 必须最先加载：SW 侧取词依赖 lib/i18n-tx.js 先于所有业务脚本建立全局取词器。
  // 注意：本注释内不得出现右圆括号，swBundle.js 以 importScripts 的首个右圆括号定界。
  '../lib/i18n.js',
  '../lib/i18n-messages.js',
  '../lib/i18n-ui-messages.js',
  '../lib/i18n-panel-messages.js',
  '../lib/i18n-popup-messages.js',
  '../lib/i18n-site-pending-tabs.js',
  '../lib/i18n-tx.js',
  '../lib/i18n-hardware-stock-messages.js',
  '../lib/runtime-config.values.js',
  '../lib/runtime-config.js',
  '../lib/storage.js',
  '../lib/create-task-git-identity.js',
  '../lib/branch-datalist.js',
  '../lib/create-task-payload.js',
  '../lib/create-task-hardware-stock.js',
  '../lib/client-public-ip.js',
  '../lib/workspace-list.js',
  '../lib/api-http.js',
  '../lib/api.js',
  '../lib/profile-locale.js',
  '../lib/capture-status.js',
  '../lib/captured-entries.js',
  '../lib/captured-buffer.js',
  '../lib/element-picker-dom.js',
  '../lib/element-picker.js',
  '../lib/async-timeout.js',
  '../lib/login-finalize.js',
  '../lib/multi-account.js',
  '../lib/oauth-pkce.js',
  '../lib/request-body-cache.js',
  '../lib/hot-path-guards.js',
  '../lib/click-guard.js',
  '../lib/page-advisor-api.js',
  '../lib/page-advisor-trial-api.js',
  '../lib/page-advisor-fail-trace-id.js',
  '../lib/page-advisor-locale-prompt.js',
  '../lib/page-advisor-anchor.js',
  '../lib/page-advisor-timing.js',
  '../lib/page-advisor-builtin-runtime.js',
  '../lib/page-advisor-builtin-language.js',
  '../lib/page-advisor-builtin-fit.js',
  '../lib/page-advisor-hardware-tier.js',
  '../lib/page-advisor-builtin-progress.js',
  '../lib/page-advisor-builtin-prompt.js',
  '../lib/page-advisor-builtin-enable.js',
  '../lib/page-advisor-defaults.js',
  '../lib/page-advisor-prompt-options.js',
  '../lib/page-advisor-legacy-cleanup.js',
  '../lib/page-advisor-site-pending.js',
  // v233：匿名优化贴的本地访问入口（试用落贴后刷新页面仍可看、可领取）。
  '../lib/page-advisor-anon-posts.js',
  // 领取匿名帖后把报告页导航到新帖任务页（OPT-20261107-008）。
  '../lib/task-detail-href.js',
  // 侧栏生成进度：状态 → 百分比的唯一换算处（后台 poll 与侧栏心跳共用）。
  '../lib/agent-suggestions-progress.js',
  // 生成耗时自学习：记录最近成功生成的实际总耗时，供侧栏估算剩余时间。
  '../lib/agent-suggestions-eta.js',
  // 侧栏重开后续显进度：按 tab 存会话级快照（终态即清）。
  '../lib/agent-suggestions-progress-store.js',
  // 生成失败可诊断：每次终态落一条本地环形记录（无页面正文，10 条上限）。
  '../lib/agent-suggestions-diagnostics.js',
  '../lib/plugin-version.js',
  '../lib/open-chrome-url.js',
  '../lib/plugin-version-download.js',
  '../lib/plugin-install-fingerprint.js',
  '../lib/builtin-edge-registration-recover.js',
  '../lib/builtin-edge-node-join.js',
  '../lib/builtin-edge-supported-models.js',
  '../lib/builtin-edge-tunnel.js',
  './sw-capture.js',
  './sw-auth.js',
  '../lib/side-panel-bridge.js',
  '../lib/toolbar-pin.js',
  './sw-side-panel.js',
  '../lib/popup-login-gated-select.js',
  // OPT-20261014-037：Alt+Z 平台默认工作空间解析复用弹窗同一实现
  // （lib/page-advisor-defaults.js 经 PopupSaasWorkspaceMenu 取 SSOT）。
  '../lib/popup-saas-workspace.js',
  './sw-messages-own-agents.js',
  './sw-messages-session.js',
  './sw-messages-task.js',
  './sw-pick.js',
  './sw-page-advisor-timing-run.js',
  '../lib/deeplink-core.js',
  '../lib/page-advisor-delivery.js',
  './sw-page-advisor-generate.js',
  './sw-page-advisor-page-trial.js',
  './sw-page-advisor.js',
  './sw-page-advisor-delivery.js',
  './sw-page-advisor-commands.js',
  './sw-page-advisor-pending.js',
  './sw-page-advisor-prompts.js',
  // 侧栏生成建议：进度出口、失败诊断出口、采集通道探针各自独立文件，守住单文件行数上限。
  './sw-agent-suggestions-progress.js',
  './sw-agent-suggestions-diagnostics.js',
  './sw-agent-suggestions-channel.js',
  './sw-agent-suggestions.js',
  './sw-builtin-edge-tunnel.js',
  './sw-builtin-enable-watchdog.js',
  './sw-source-locate-run.js',
  './sw-source-locate.js',
);


/**
 * i18n 就绪门（ADR-0089）。
 * importScripts 是同步的，但 hydrateFromStorage 读 chrome.storage 是异步的：
 * 冷启动后首批消息若不等它，会按 zh-CN 默认值取词（切 en 无效）。
 * 故所有对外入口先 await 本 Promise；hydrate 失败不阻断业务，仅回落默认语言。
 */
const i18nReady = Promise.resolve()
  .then(() => globalThis.AidevpushI18n.hydrateFromStorage())
  .catch((e) => {
    console.warn('[taskChromePlugin] i18n hydrate 失败，回落默认语言:', e?.message || e);
  });

function whenI18nReady() {
  return i18nReady;
}


// ---- 内存中的请求缓存 (DevTools 转发) ----

let devToolsRequests = [];
const MAX_DEVTOOLS_REQUESTS = 500;

// ---- 消息处理 ----

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // sidePanel.open 必须留在点击消息的同步栈里。先等 i18n 会丢掉用户手势，悬浮球打不开侧边栏。
  if (message && message.action === 'openSidePanel') {
    const tabId = sender.tab && sender.tab.id;
    const opened = beginSidePanelOpenFromGesture(tabId, message.which);
    whenI18nReady()
      .then(() => finishSidePanelOpenFromGesture(tabId, message.which, opened))
      .then(sendResponse)
      .catch((err) => {
        console.error('[taskChromePlugin] openSidePanel 异常:', err);
        sendResponse({ success: false, error: err?.message || tx('swInternalError'), hint: true });
      });
    return true;
  }
  whenI18nReady()
    .then(() => handleMessage(message, sender))
    .then(sendResponse)
    .catch((err) => {
      console.error('[taskChromePlugin] handleMessage 异常:', err);
      sendResponse({ success: false, error: err?.message || tx('swInternalError') });
    });
  return true;
});

chrome.runtime.onInstalled.addListener(() => {
  whenI18nReady()
    .then(async () => {
      // 直连 Key / 内置生成 / 本地提示词三链下线：安装或升级时清掉旧存储。
      if (typeof PageAdvisorLegacyCleanup !== 'undefined'
        && typeof PageAdvisorLegacyCleanup.cleanupLegacyStorage === 'function') {
        await PageAdvisorLegacyCleanup.cleanupLegacyStorage();
      }
      if (globalThis.PluginInstallFingerprint?.ensurePluginInstallFingerprint) {
        return PluginInstallFingerprint.ensurePluginInstallFingerprint(chrome.storage.local);
      }
      return null;
    })
    .catch((e) => {
      console.warn('[taskChromePlugin] onInstalled fingerprint failed:', e?.message || e);
    });
});

chrome.commands.onCommand.addListener(async (command) => {
  await whenI18nReady();
  if (command === 'page-optimization-suggest') {
    try {
      await handlePageOptimizationSuggestCommand();
    } catch (e) {
      console.warn('[taskChromePlugin] page-optimization-suggest failed:', e.message || e);
    }
    return;
  }
  if (command === 'page-optimization-suggest-region') {
    try {
      await handlePageOptimizationSuggestRegionCommand();
    } catch (e) {
      console.warn('[taskChromePlugin] page-optimization-suggest-region failed:', e.message || e);
    }
    return;
  }
  if (command !== 'toggle-element-picker') return;
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tabId = tabs[0]?.id;
    if (!tabId) return;
    await toggleElementPickInTab(tabId);
  } catch (e) {
    console.warn('[taskChromePlugin] toggleElementPick shortcut failed:', e.message || e);
  }
});

// ---- 启动时恢复配置 ----
(async function init() {
  try {
    await whenI18nReady();
    await Storage.migrateStaleTokenExpiryOnce();
    await Storage.purgeLegacyFloatBallStorageOnce();
    // 旧链存储清理属于尽力而为：失败只告警，不阻断启动。
    if (typeof PageAdvisorLegacyCleanup !== 'undefined'
      && typeof PageAdvisorLegacyCleanup.cleanupLegacyStorage === 'function') {
      await PageAdvisorLegacyCleanup.cleanupLegacyStorage();
    }
    const cfg = await Storage.getApiConfig();
    const mapping = await Storage.getEndpointMapping();
    const cred = await Storage.getCredentials();
    API.init(cfg.baseUrl, cfg.token, mapping, cred.userId || '');
    if (mapping.owner) API.setOwner(mapping.owner);
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs.length > 0) activeTabId = tabs[0].id;
    } catch (_) { /* ignore */ }
    // 启动即暖缓存（getCaptureConfigCached），webRequest 热路径零 storage IPC
    const captureCfg = await getCaptureConfigCached();
    // 指纹不阻塞暖缓存（F1 契约：init 后恰好 1 次 captureEnabled 读取）
    if (globalThis.PluginInstallFingerprint?.ensurePluginInstallFingerprint) {
      PluginInstallFingerprint.ensurePluginInstallFingerprint(chrome.storage.local).catch((fpErr) => {
        console.warn('[taskChromePlugin] install fingerprint ensure failed:', fpErr?.message || fpErr);
      });
    }
    if (typeof clearLegacyPageAdvisorChromeShortcuts === 'function') {
      await clearLegacyPageAdvisorChromeShortcuts();
    }
    if (typeof registerPageAdvisorSitePendingHooks === 'function') {
      registerPageAdvisorSitePendingHooks();
    }
    console.log(
      `[taskChromePlugin] Initialized | baseUrl=${cfg.baseUrl} | ` +
      `hasToken=${!!cfg.token} | captureEnabled=${captureCfg.enabled} | ` +
      `activeTab=${activeTabId} | endpointOverrides=${Object.keys(mapping).join(',') || 'none'}`
    );
  } catch (e) {
    console.error('[taskChromePlugin] Service Worker 初始化失败:', e);
  }
})();
