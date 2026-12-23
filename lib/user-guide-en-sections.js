/**
 * English user-guide section bodies (locale branch for ADR-0089).
 * Titles use i18n-messages guideT keys; steps listed by section id.
 */
if (!globalThis.__taskpluginContentBoot?.skip) {
(function (global) {
  'use strict';

  /** @type {Record<string, string[] | (() => string[])>} */
  const STEPS_EN = {
    overview: [
      'Capture DevTools Network requests or pick page elements from the float panel to create tasks aligned with the work panel.',
      'Main entry points: ① toolbar icon opens the side panel on Page optimization (sign-in lives in the Settings tab) ② side panel Create task ③ DevTools panel (single request / batch errors). There is no in-page floating ball.',
      'The popup and DevTools panel headers show the installed version. Unpacked developer-mode installs are marked Beta and checked against the GitHub Release; if a newer build exists, the header shows only the download link and hides the current version number. After you click download and the zip finishes, chrome://extensions/ opens automatically so you can load the just-downloaded Beta package in developer mode. Double-click the version to check again immediately (the one-hour cache is skipped). Up to date or a failed check is shown after the version number.',
    ],
    login: [
      'After opening the popup, the header Log in button and the sign-in form stay collapsed. Click Log in to expand the form → server URL → OAuth in the browser (OAuth2+PKCE). The form opens on sign-in failure, a status-check timeout, or an expired session so the reason is visible.',
      'Server URL is remembered; sign-out clears tokens only.',
      'When signed out, Quick create task shows Sign in beside the title. Click it to start the same OAuth sign-in as the popup, using the saved server URL. After sign-in the button hides and the workspace list loads.',
      'Extension sign-in and web sign-in are separate sessions. If the web account changed and the float workspace errors with “not a member”, sign in again in the popup with the same account.',
      'Login and shortcut changes sync via storage across pages; no cross-tab broadcast. Background tabs skip badge timers and sync when focused.',
      'After sign-in the extension loads your Profile default language (Chinese / English) for this help text. If unset, it keeps the device language. The popup and DevTools panel headers also have a language switch: signed-in changes sync to Profile; signed-out changes stay on this device.',
    ],
    'float-create': [
      'Click the toolbar extension icon to open or close the side panel; opening it shows Page optimization. Sign-in, workspace and shortcuts live in the Settings tab. Filling the task description switches to Create task; you can also switch tabs yourself. Create-task header × closes the side panel. There is no in-page floating ball.',
      'Pick workspace and project (single) → title, description, priority, progress, deliverable, image, agent config (required when image set), due date, etc. Duplicate workspace names show “name · company”. Projects show auto-run allowed or not.',
      'Auto-run follows project policy; requires an installed image when allowed. Git identity required when auto-run is on. Optional “Join auto-schedule queue” when workspace scheduling is enabled. Submitting with auto-run checks that project’s run-hardware stock; if none is available the task is not created and the project name in the message is a link that opens the project details page in a new tab so you can change the hardware. The × on that notice dismisses only the message; closing the side panel (header ×) clears it too.',
      'Owner is required (loaded after workspace; defaults to you). Base branch, collaborators, work branch and merge target (template or custom).',
      'Submit creates the task; success resets the form and collapses the panel. The toast shows the task ID as a link (opens task detail in a new tab) and hides after about 5 seconds; errors stay in the panel footer.',
      'Task descriptions are per-tab and do not sync across pages.',
    ],
    'element-pick': [
      'Shortcut (default Alt+X) enters pick mode (crosshair; hovered element gets a highlight box); Esc or the shortcut again cancels. Not available in DevTools panel.',
      'Click selects one element → adjustment dialog → on confirm, delivery follows Forward target under DayDayMoney: Auto Innovate: Task description appends to the description; Cursor / Claude / Codex open via deeplink with the prompt prefilled (and copy the clipboard); create-task stays closed.',
      '⌘/Ctrl+click adds/removes multi-select → Enter confirms; Esc clears multi-select first. Same frame only.',
      'Shadow DOM (>>>), iframes, and UA shadow hosts supported.',
      'The confirmed description records the host surface (aside panel or app-modal-overlay) and the full data-testid. Lists (ul / ol / space-y-1) keep the full visible text and HTML, not just the first row.',
      'Optional screenshot uploads to HTTPS URL in description.',
    ],
    'page-optimization-suggest': [
      'Page optimization suggestions are generated by the platform backend. The ! beside the Workspace heading explains that suggestions come from the platform backend and that selecting a workspace merges its custom prompts into the prompt catalog. Pick a workspace under Auto-innovate agent (sign-in required); while signed out, generation uses the anonymous daily trial (results are not saved as optimization posts; when the quota runs out, retry the next day). While signed out the dropdown shows a sign-in placeholder; after sign-in, until you switch manually, the platform default workspace is selected automatically and follows later default changes; a manual switch is kept. The chosen workspace is the default for Alt+Z and Alt+Shift+Z on the platform backend and decides which custom prompts are merged. Popup heading shows Alt+Shift+Z. {{IDLE_MARKET_CLAUSE_EN}} Side-panel Settings and the Edge compute tab do not show the stage timing bar. The in-page panel that says it is collecting the page and generating suggestions still shows stage timings, and the active stage keeps ticking. Region-pick idle is excluded.',
      'Under DayDayMoney: Auto Innovate → Forward target, pick Task description, Cursor, Claude, or Codex (one at a time; saved on this device and restored the next time you open the extension; shared with Alt+X; options wrap horizontally). Task description still requires the fill buttons. IDE targets do not auto-send after generation — click Send to … on the suggestion bar to open via official deeplink (and copy the clipboard); create-task stays closed. Text over the deeplink URL limit is not truncated; suggestions are forwarded in batches, each within the limit and applicable on its own. Content prefix beside Forward target is saved on this device and added in front of every batch; leave it blank to add nothing. See docs/IDE_BRIDGE.md.',
      'Prompts are server-driven: pick one at the top of Page optimization in the side panel (Default prompt = platform default). The catalog merges custom prompts from the selected workspace; manage them on the workspace’s Auto-innovate prompt management page in SaaS. The extension no longer keeps local prompt copies or offers local editing. The selected prompt is sent with the platform request (prompt_skill_id). Alt+Z and Alt+Shift+Z use the same platform prompt; creating tasks does not carry a prompt.',
      'Collects visible text and DOM outline; suggestion card title/summary/detail follow the popup language switch (Chinese / English); preview edits stay in the page’s existing language. Cards are anchored without full-screen mask. Float create panel stays closed while loading.',
      'Fill all/one into float description (append only; each suggestion includes element, selector, visible text, HTML snippet, and adjustment expectation—same shape as Alt+X picks); the suggestion-bar drag handle is titled “Schedule tasks overnight for lower-priced machines and agent resources”; drag it so it does not cover the page bottom; double-click resets it to bottom center; float opens only after fill buttons; no auto task creation; cancel preview undoes changes.',
      'Dynamic SPAs may lose preview after re-render; re-run Alt+Z if rebinding fails.',
      'Timeouts / LLM errors show data-traceId and a copyable `traceId:` line for Loki (~75s client poll); use Retry.',
      'If agent resources missing, configure under tenant or personal settings.',
      'With the extension signed in, opening the side panel shows saved offline suggestions for the current URL as the same anchored cards as Alt+Z, without calling the model again. Suggestions whose anchors are missing on this page stay hidden. When several rounds exist, only the latest round is shown. A finished result saved without anchors appears after you put that URL back in the queue and the next round finishes. Closing the layer only hides them for this visit. Generating suggestions for the current page needs the plugin script injected in that page: after reloading the extension in developer mode, refresh pages that were already open, otherwise it reports that it cannot reach the page.',
    ],
    'page-optimization-suggest-region': [
      'After sign-in and choosing a workspace under Auto-innovate agent, Alt+Shift+Z enters pick mode; while signed out the same gesture uses the anonymous daily trial. The float panel collapses.',
      'Hover highlights elements; click generates suggestions for that subtree (same flow as Alt+Z).',
      'Hovering a suggestion card highlights its region.',
      '⌘/Ctrl+click multi-select → Enter; Esc clears selection or exits. Retry remembers pick scope.',
      'Fill buttons open float panel; drag the suggestion-bar handle, double-click to reset; no auto create.',
    ],
    'devtools-single': [
      'F12 → DevTools → extension panel → Single request tab.',
      'Ensure Network has traffic; filter/sort the list and pick one row to fill description with method, URL, status, headers/bodies.',
      'New requests appear live; Refresh reloads from background; Clear list clears panel cache only.',
      'Workspace, project, progress, priority, owner, branches, create task. Auto-run/image/queue rules match float panel.',
      'Agent config required when image set. Element pick uses float/shortcut only.',
      'Success clears fields then shows message; failure keeps inputs.',
      'Priority high(0)/medium(1)/low(2). Canceled requests shown as Canceled.',
    ],
    'devtools-batch': [
      'Batch errors tab → enable capture and status filters (incl. Canceled).',
      'Collect while browsing; counts focus on HTTP 5xx.',
      'Set batch target fields → Batch create. History/errors tabs for review and retry.',
    ],
    'builtin-edge-sell': [
      'Sign in to the extension first. Register and keep the tunnel alive under the Edge compute side-panel tab; Settings does not show the sell block.',
      'The Edge compute tab shows sampling parameters, context quota, and the last local run. The first run needs Download model (it must start in the same click gesture; the status line immediately shows progress or the failure reason; Cancel download only cancels the download in this page). After download hits 100% a second progress bar estimates unpack-into-memory (Chrome does not expose real unpack percent); when unpack finishes or the browser reports available, download progress hides and no extra ready sentence is shown. Closing the popup aborts that enable; keep the side panel Edge compute tab open to finish unpacking. After about three minutes without ready, status returns to not enabled so you can click Download model again. chrome://on-device-internals opens in a new tab for advanced troubleshooting; if Chrome says the internal page is disabled, enable debug pages at chrome://chrome-urls first. Change those settings carefully; a wrong parameter can make the on-device model unusable. Chrome may report the Chinese language pack unavailable; the extension falls back to the English model pack.',
      'On install the extension derives a plugin fingerprint from this browser (same browser can recompute it after reinstall). After sign-in, if local registration was wiped, it restores your sell-project node from the platform and resumes keepalive.',
      'Create a sell project in Account → Sell on-device model, then pick it from the Sell project dropdown in the Edge compute tab (no need to type the project ID). Optionally add a device label, then Register this browser to the project.',
      'After registration the extension keeps an outbound keepalive to the platform (no public IP) so traffic can reach this browser’s built-in model.',
      'While registered, the tab shows Current registration, Call activity (in flight / dispatched / succeeded / failed), the plugin fingerprint, and Unregister. The Account sell-project page shows the same call activity and fingerprint per node and can unregister a node.',
    ],
    'popup-extras': [
      'Tracking toggle keeps requests across refresh. Click ! next to a section title for help. Auto-innovate agent heading shows Alt+Shift+Z. {{IDLE_MARKET_CLAUSE_EN}} Page optimization settings only keep the workspace dropdown (hidden entirely while signed out); prompts come from the server catalog, and custom prompts are managed on the workspace’s Auto-innovate prompt management page in SaaS. There is no in-page floating ball.',
      'Request preview in popup; full create via DevTools or float.',
      'The float panel header has a compact language select (Chinese / English); it shares aidevpush.locale with the popup and DevTools panel, and syncs to your profile preference when signed in.',
      'Descriptions are per-tab.',
      'Element pick is current page only.',
    ],
  };

  function keyboardShortcutStepsEn(combo) {
    const pick = combo || 'Alt+X';
    return [
      `${pick}: toggle element picker on any page.`,
      'Alt+Z: page optimization suggestions. The platform backend is used after sign-in; signed-out runs use the anonymous daily trial. Pick a workspace under Auto-innovate agent in the popup, or in the float panel. Creating tasks requires sign-in.',
      'Alt+Shift+Z: pick element then suggest for subtree.',
      'Customize picker shortcut in popup (Ctrl/Alt/Command required). Shortcuts stays collapsed by default; when the browser binding differs from the configuration, a ⚠️ badge appears on the collapsed header — expand and follow the hint to restore.',
      'F12: DevTools extension panel.',
      'Esc: cancel picker or region mode.',
      '⌘/Ctrl+click: multi-select in picker/region modes.',
      'Enter: confirm multi-select.',
      'Shortcuts not working? In-page fallback + check chrome://extensions/shortcuts. After reloading the extension in developer mode, pages that were already open are not re-injected automatically; refresh the page once and it works again (until then the page reports that the plugin script has not loaded yet).',
    ];
  }

  STEPS_EN['keyboard-shortcuts'] = keyboardShortcutStepsEn;

  global.UserGuideEnSections = { STEPS_EN };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { STEPS_EN };
  }
})(typeof globalThis !== 'undefined' ? globalThis : window);
}
