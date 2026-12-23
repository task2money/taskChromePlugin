/**
 * 祝你天天赚钱: 自动创新助手 — 面向用户的使用说明（UI 渲染 SSOT）
 *
 * 人可读长文见 docs/USER_GUIDE.md；二者须同步维护（见目录 ai.md）。
 * content / panel / popup 共用；无 Chrome API 硬依赖。
 */

if (!globalThis.__taskpluginContentBoot?.skip) {
(function initUserGuide(global) {
  'use strict';

  /** @typedef {'popup'|'float'|'panel'} GuideSurface — float 已停用（章节 surfaces 不含 float） */

  /**
   * 用户可见品牌名 SSOT（OPT-20260827-024）：优先取 plugin-brand.js 注入的
   * globalThis.PLUGIN_DISPLAY_NAME，缺省回退字面量（同时供契约测试扫描，
   * 保证文件内始终出现当前显示名）。
   */
  function displayName() {
    return (typeof globalThis !== 'undefined' && globalThis.PLUGIN_DISPLAY_NAME)
      || '祝你天天赚钱: 自动创新助手';
  }

  const GUIDE_UI_ZH = {
    guideTitleCollapsible: '📖 使用说明',
    guideCloseAria: '关闭使用说明',
    guideCloseBtn: '关闭',
    guideFullLead: '展开各节查看步骤。新增功能须同步更新 docs/USER_GUIDE.md 与本模块。',
    guideShortcutInvalidHead: '快捷键无效？',
    guideModuleMissing: '使用说明模块未加载',
  };

  /** ADR-0089: prefer AidevpushI18n when hydrated (Chinese source keys). */
  function guideT(zh) {
    try {
      if (global.AidevpushI18n && typeof global.AidevpushI18n.t === 'function') {
        const out = global.AidevpushI18n.t(zh);
        if (out != null && out !== '' && out !== zh) return out;
      }
    } catch (_) { /* ignore */ }
    return GUIDE_UI_ZH[zh] || zh;
  }

  /**
   * @type {Array<{
   *   id: string,
   *   title: string,
   *   surfaces: GuideSurface[],
   *   steps: string[]
   * }>}
   */
  const SECTIONS = [
    {
      id: 'overview',
      title: '插件能做什么',
      surfaces: ['popup', 'panel'],
      steps: [
        '从 DevTools Network 捕获请求，或从页内浮窗指针选择页面元素，快速创建对齐工作面板的任务。',
        `主要入口：① 工具栏图标打开侧栏「网页优化」（登录在「设置」页签） ② 侧栏「创建任务」 ③ DevTools「${displayName()}」面板（单请求 / 批量错误）。页内不再显示悬浮球。`,
        '扩展弹窗与 DevTools 面板顶栏显示当前版本。以开发者模式加载未打包扩展时标为 Beta，并对照 GitHub Release：不是最新版时，顶栏只显示下载链接（不再同时显示当前版本号），指向该版 zip；点击下载，zip 完成后会自动打开 chrome://extensions/，便于在开发者模式下加载刚下载的 Beta 包。双击版本号会立刻重新检测（不等待一小时缓存）；已是最新或检测失败时，结果标在版本号后面。',
      ],
    },
    {
      id: 'login',
      title: '登录与服务器',
      surfaces: ['popup', 'panel'],
      steps: [
        '点击扩展图标后，顶栏「登录」与登录表单默认收起。点「登录」才展开表单 → 填写服务器地址 → 点击「OAuth 登录」在浏览器中完成网页授权（OAuth2+PKCE）。登录失败、检查超时或会话过期时表单会展开，以便看到原因。',
        '服务器地址会自动记住；退出登录只清除令牌，不重置地址。',
        '未登录时「快速创建任务」旁显示「去登录」。点击后按已保存的服务器地址发起 OAuth 登录，与弹窗「OAuth 登录」相同。登录成功后该按钮隐藏，并加载工作空间列表。',
        '插件登录与网页登录是两套会话。若网页已换账号，浮窗工作空间报「您不是该公司的成员」时，请在扩展弹窗用与网页相同的账号重新登录。',
        '登录与快捷键变更通过 storage 同步到各页，不向其它标签页广播。后台/隐藏标签页不跑登录角标定时器，回到前台后立即同步一次。',
        '登录成功后插件会读取个人中心「默认语言」（中文/English）并据此显示使用说明；未设置则沿用本机语言。扩展弹窗与 DevTools 面板顶部也可切换语言：已登录会同步到个人中心，未登录只保存在本机。',
      ],
    },
    {
      id: 'float-create',
      title: '侧栏 — 快速创建任务',
      surfaces: ['popup', 'panel'],
      steps: [
        '点击工具栏扩展图标展开或收起侧边栏；展开时进入「网页优化」；登录、工作空间与快捷键在「设置」页签。把内容填入任务描述时会自动切到「创建任务」，也可点顶部页签手动切换。点击侧栏「创建任务」顶栏「×」关闭侧栏。页内不再显示悬浮球。',
        '选择工作空间与项目（单选）→ 填写标题、描述、优先级、进度、交付物、镜像、智能体资源配置（绑定镜像后必填，无镜像可跳过）、截止日期等。若同名工作空间来自不同公司，选项会显示「名称 · 公司名」。每个项目名称旁标注「可自动运行」或「不可自动运行」（与项目设置「是否允许自动运行」一致）。',
        '「是否自动运行」随所选项目是否允许自动运行而启用或禁用：不允许或未选项目时不可勾选。项目允许时须先选择已安装镜像才能勾选（镜像标签显示「*自动运行必选」）；选好镜像后默认勾选，可再取消。不自动运行时镜像可选。勾选后须为关联仓库选择 Git 提交身份。若工作空间已启用自动调度，自动运行勾选后会出现「加入自动调度队列」（默认不勾）；勾选后创建任务进入排队、不立即启服。勾选自动运行后提交时会查询该项目运行硬件的库存；没有库存则不创建任务，并提示到项目详情页更换硬件；提示中的项目名称是链接，点击即可在新标签页打开该项目详情进行配置。提示右侧 × 只关掉这条提示、不关闭侧栏；关闭侧栏（创建任务顶栏 ×）也会清掉该提示。',
        '选择负责人（必选；选工作空间后从协作人列表加载，默认当前登录用户）、填写基准分支（空则用项目默认分支）、协作人员、工作分支与合并目标分支（支持模板 / 手写）。',
        '点击「创建任务」提交；成功后表单恢复为本次打开时的状态并关闭侧边栏，页面右下角 toast 提示成功（任务 ID 为链接，点击新标签打开任务详情，约 5 秒后自动消失）；失败时结果仍留在侧边栏「创建任务」页。',
        '各标签页的任务描述互相独立，不会同步到其他页面。',
        '浮窗顶栏语言选择器可切换中文 / English（与 Popup、DevTools 面板共用 aidevpush.locale，登录后会同步到个人偏好）。',
      ],
    },
    {
      id: 'element-pick',
      title: '指针选择页面元素',
      surfaces: ['popup'],
      steps: [
        '在任意页面按快捷键（默认 Alt+X）进入选元素模式（十字光标，悬停时元素出现高亮框）；Esc 或再按快捷键可取消。DevTools 面板不提供该入口。',
        '普通点击：选中单个元素 → 填写调整期望 → 确认后按弹窗「转发目标」发出：任务描述则追加到任务描述；Cursor / Claude / Codex 则经深链打开编辑器并预填（同时复制剪贴板），不打开创建浮窗。',
        '多选不关联元素：按住 ⌘/Ctrl 再按下鼠标累加（再点取消）→ Enter 确认；Esc 先清空多选，再按退出。多选仅限同一 frame。',
        '支持 Shadow DOM（选择器含 >>>）、同源/跨域 iframe、原生控件 UA Shadow（内部不可穿透时选中宿主）。',
        '确认后写入的任务描述会带上宿主表面（aside 面板或 app-modal-overlay 弹层）和完整 data-testid；列表（ul / ol / space-y-1）保留全部可见文本与 HTML，不截成首行。',
        '可选「附带元素截图」：裁剪后上传，描述写入 https URL（多选时截取全部选中元素包围盒并集）。',
        '可选「定位源码（本机）」：只读取当前页已加载的公开脚本 / CSS 与页面声明的 source map，在本机推导 文件:行；不读取登录态资源，不上传、不保存。高/中置信可勾选「附带源码定位」写入任务描述或 IDE 深链；iframe 内暂不支持。',
      ],
    },
    {
      id: 'page-optimization-suggest',
      title: '页面优化建议（Alt+Z）',
      surfaces: ['popup', 'panel'],
      steps: [
        '网页优化建议统一由平台后端生成：在扩展弹窗或侧栏「设置」的「自动创新智能体」选择工作空间（须登录）。工作空间标题旁的「!」说明：网页优化建议由平台后端生成，选择工作空间后提示词目录会合并该空间的自定义提示词。未登录时改为匿名每日试用（结果不落优化贴；额度用完按提示次日再试）。未登录时下拉显示「请先登录」占位，登录后可选工作空间：从未手动切换过时自动选中平台默认工作空间，且此后跟随平台默认的变化；手动切换过则一直沿用你的选择。所选工作空间作为 Alt+Z 与 Alt+Shift+Z 走平台后端时的默认工作空间，并决定合并哪些自定义提示词。弹窗标题旁直接显示 Alt+Shift+Z。标题旁{{IDLE_MARKET_CLAUSE}}。侧栏「设置」与「边缘算力」不再显示各环节耗时条。页内「正在采集页面并生成优化建议…」面板仍显示各环节耗时，进行中的细项同样实时跳动；区域点选等待不计入。',
        '在弹窗「转发目标」单选任务描述、Cursor、Claude 或 Codex（一次只能选一个，改选后记在本机，下次打开插件仍选中上次的目标；与 Alt+X 共用；选项水平平铺可换行）。该区块不重复顶栏品牌名。默认任务描述：生成后仍要点底栏「拷贝并全部填入 / 拷贝并逐条填入」才会打开创建浮窗。选 IDE 后，生成成功不自动转发，须点底栏「发送到 …」才会经官方深链打开编辑器并预填建议（同时复制剪贴板），不打开创建任务浮窗。正文超过深链 URL 上限时不截断，按建议分批各开一条深链，每批都在长度上限内，且每批可单独应用。转发目标旁的「内容前缀」记在本机，转发时加在每一批正文最前面；留空则不加。见 docs/IDE_BRIDGE.md。',
        '提示词由服务端目录驱动：在侧栏「网页优化」顶部选择提示词（默认提示词=使用平台默认），目录会合并所选工作空间的自定义提示词；自定义提示词与「自动创新提示词管理」在 SaaS 对应工作空间维护，插件不再保存本地提示词副本，也不提供本地编辑入口。选中的提示词随平台请求下发（prompt_skill_id）。Alt+Z 整页与 Alt+Shift+Z 区域都使用同一份平台提示词；创建任务不带提示词。',
        '插件采集可见文本与 DOM 大纲；建议卡标题/摘要/详情跟随插件顶栏语言（中文 / English），写入页面的预览文案仍与页面原文语言一致。建议以锚定悬浮卡展示（无全屏遮罩）。加载与展示建议期间不打开「快速创建任务」浮窗。卡贴锚点（可重叠）；悬停（或焦点进入）优化卡时高亮对应页面区域；可拖动把手挪开（双击复位；焦点在把手上时方向键微调约 8px）；点 × 关闭该条并还原预览（焦点回底栏或下一张卡）。勾选即临时预览页面改动，取消勾选还原。',
        '用底栏「拷贝并全部填入」或「拷贝并逐条填入」把本次建议块拷贝到剪切板，并追加写入浮窗任务描述（不覆盖原文；正文含采集时的页面锚点，字段与指针选择一致：元素 / 选择器 / 可见文本 / HTML 片段，优化文案写在调整期望）。若送达目标是 Cursor / Claude / Codex，底栏改为「发送到 … / 发送一条到 …」，点击后才深链转发且不打开创建浮窗。按钮旁「!」悬停或聚焦时说明该按钮的整体功能。底栏顶部拖动栏标题为「设置夜间任务调度，享用低价机器及智能体资源」，把手可拖动，双击回到底部居中；仅在任务描述目标下点击上述填入按钮后才会打开「快速创建任务」浮窗；不会自动创建任务；「关闭预览并撤销改动」撤销全部预览。',
        'React/Vue 等动态页在重渲染后预览可能短暂失效；插件会尝试按锚点文字自动重绑，仍无效时请重新按 Alt+Z。',
        '若提示「生成优化建议超时」、上游 LLM 余额不足（如 llm http 402）等失败，错误区域带 data-traceId，且文案含可复制的 `traceId: …` 行，便于在 Grafana/Loki 按 trace_id 排查。客户端轮询上限约 75 秒（对齐上游 LLM）；超时后可点「重试」（关闭建议层前沿用上次区域/点选范围）。',
        '若提示未配置智能体资源：请到「租户设置 → 智能体/环境参数」或「个人中心 → 个人智能体配置」完成配置后再试。',
        '已登录时打开侧栏，「网页优化」里只放建议贴，不再请求模型。页面上不自动放置建议浮层，也不再放一排建议贴。点一张建议贴，当前页用与 Alt+Z 相同的悬浮卡显示这一条建议；再点另一张，页面换成后一条。对不上当前页锚点的建议不显示。查询框填了其它网址时，点选只留在侧边栏，不改当前页。同一网址有多轮时建议贴都列在侧边栏，页面只显示当前选中的那一条。已完成但没有锚点的旧结果，在项目页对该网址点「放入待处理」再跑一轮后即可看到。关闭建议卡只隐藏这一次。点「给当前网页生成建议」后，按钮下方会显示进度条，依次走过采集网页、提交任务、排队、模型生成、保存优化贴几个阶段，并显示已用时间与按经验估算的剩余时间（慢任务会显示「即将完成」）；完成后自动收起，失败时会收起进度条并给出失败原因。生成途中关掉侧栏再打开，会接着显示同一次生成的进度。点「给当前网页生成建议」需要当前网页已注入插件脚本：以开发者模式重载扩展后，重载前就已打开的页面要刷新一次，否则会提示采集不到当前网页。',
        '底栏「定位源码（本机）」开关默认关闭。开启后，填入/发送前会读取本页公开 source map，最多等待 3 秒，为高/中置信建议追加「源码: 文件:行」；无 map、超时或低置信时不写入，原流程不受影响。只在本机推导，不上传、不保存源码内容。',
      ],
    },
    {
      id: 'page-optimization-suggest-region',
      title: '区域元素点选后自动创新（Alt+Shift+Z）',
      surfaces: ['popup', 'panel'],
      steps: [
        '登录并在弹窗「自动创新智能体」的工作空间下拉选好工作空间后，按 Alt+Shift+Z（可在 chrome://extensions/shortcuts 改绑）进入元素选择模式；未登录时同样可点选，走匿名每日试用。进入时会暂时收起页内浮窗面板。',
        '鼠标悬停高亮页面元素（与 Alt+X 相同）；单击某个元素后，仅对该元素子树生成优化建议（流程与 Alt+Z 相同；建议展示期间不打开「快速创建任务」）。',
        '建议卡出现后，悬停某张优化卡会高亮该卡对应的页面区域。',
        '按住 ⌘/Ctrl 再按下鼠标可多选，选完后按 Enter 确认；Esc 清空多选，再按 Esc 或再按一次 Alt+Shift+Z 可退出。不采集浮窗自身文案。建议层「重试」会记住本次点选范围直至关闭建议层。',
        '建议结果仍以悬浮卡展示，可预览；底栏顶部把手可拖动，双击回到底部居中；点击「拷贝并全部填入」或「拷贝并逐条填入」后才打开快速创建任务浮窗，并拷贝本次建议块到剪切板，不会自动创建任务。',
      ],
    },
    {
      id: 'devtools-single',
      title: 'DevTools — 单请求创建任务',
      surfaces: ['panel', 'popup'],
      steps: [
        `按 F12 打开开发者工具 → 切换到「${displayName()}」面板 →「单请求创建」Tab。`,
        '确保 Network 面板已打开并产生请求；在本面板请求列表中用搜索、方法、状态和类型（XHR/Doc/JS/CSS/Img/Other）筛选，点击列头（方法/状态/URL/耗时/时间）排序后点选一条。点选后任务描述会自动填入方法、URL、状态、请求头/请求体、响应头/响应体。',
        '新请求实时自动出现；若列表与 Network 面板不同步，点「🔄 刷新列表」会从后台重新拉取最新请求。',
        '需要重新筛选时，可点「🗑️ 清空列表」清空本面板与后台缓存的请求（不影响 Chrome Network 面板）；之后仅显示新产生的请求。',
        '选择工作空间、项目（单选）、进度列、优先级、负责人 → 填写分支策略与任务信息 →「创建任务」。项目名称旁标注「可自动运行」或「不可自动运行」。「是否自动运行」随所选项目是否允许自动运行而启用或禁用；允许时须先选已安装镜像才能勾选。勾选自动运行时须设置 Git 提交身份。工作空间已启用自动调度时，自动运行勾选后可再勾「加入自动调度队列」（默认不勾，入队后不立即启服）。勾选自动运行后提交时会查询该项目运行硬件的库存；没有库存则不创建任务，并提示到项目详情页更换硬件；提示中的项目名称是链接，点击即可在新标签页打开该项目详情进行配置。提示右侧 × 只关掉这条提示、不关闭侧栏；关闭侧栏（创建任务顶栏 ×）也会清掉该提示。',
        '智能体资源配置在绑定镜像后为必填（无镜像可跳过）。指针选择页面元素请用页内浮窗或快捷键，本面板不提供该入口。',
        '创建成功后先清空本次填写的选项，再显示成功提示。工作空间保持不变。创建失败仅提示错误，不清空已填写的选项。',
        '优先级：高(0) / 中(1) / 低(2)。支持 Canceled（客户端中止）请求显示为 Canceled。',
      ],
    },
    {
      id: 'devtools-batch',
      title: 'DevTools — 批量错误捕获',
      surfaces: ['panel', 'popup'],
      steps: [
        '切换到「批量错误捕获」→ 启用自动请求捕获，并勾选要捕获的状态码（含 Canceled）。',
        '浏览网页过程中自动收集；角标示数 / 错误列表 / 批量建任务仅计 HTTP 5xx（其它码可预览但不计入示数）。',
        '选择批量创建目标（工作空间、单选项目、进度、交付物、镜像、环境变量、截止日期、自动运行、Git 提交身份、分支等）→「批量创建任务」。项目列表在名称旁标注「可自动运行」或「不可自动运行」；自动运行随所选项目是否允许而启用或禁用，允许时须先选已安装镜像。工作空间已启用自动调度时，自动运行勾选后可再勾「加入自动调度队列」（默认不勾）。勾选自动运行后提交时会查询该项目运行硬件的库存；没有库存则不创建任务，并提示到项目详情页更换硬件；提示中的项目名称是链接，点击即可在新标签页打开该项目详情进行配置。提示右侧 × 只关掉这条提示、不关闭侧栏；关闭侧栏（创建任务顶栏 ×）也会清掉该提示。',
        '「错误列表」「历史记录」Tab 可查看已捕获错误与创建历史，支持清空与失败重试。',
      ],
    },
    {
      id: 'builtin-edge-sell',
      title: '本机模型出售',
      surfaces: ['popup', 'sidepanel'],
      steps: [
        '须先登录扩展。在侧栏「边缘算力」Tab 完成注册与保活；设置页不展示出售区块。',
        '侧栏「边缘算力」Tab 可查看采样参数、上下文配额与最近一次本机运行；首次出售前需点「下载模型」（须在按钮点击同一手势内启动，状态行会立刻显示进度或失败原因；「取消下载」仅取消本页正在进行的下载）。点「下载模型」后进度到 100% 会显示正在启用（解压并载入内存）并继续走解压进度条（浏览器不提供真实解压百分比，插件按等待时间估算）；解压完成或浏览器标为可用后收起下载进度，不再另写已就绪说明。关掉扩展弹窗会中断本次启用，请改用侧栏「边缘算力」把启用做完；启用约 3 分钟仍未就绪会回到尚未启用，可再点「下载模型」。其中 chrome://on-device-internals 为可点击链接，经扩展在新标签页打开；若该地址提示内部调试页面已停用，先到 chrome://chrome-urls 启用调试页面。该页仅供高级排障：请谨慎修改其中参数，搞错后可能无法再使用本机模型。当前 Chrome 内置模型对中文语言包可能报不可用，插件会自动改用英语模型包探测与下载。',
        '安装扩展后会按浏览器特征生成本机插件指纹（同一浏览器可复算，卸载重装后仍能对上平台记录）。登录后若本地没有注册缓存，会向平台拉取你的出售节点并自动恢复保活。',
        '先在账号中心「本机模型出售」创建出售项目，再在侧栏「边缘算力」Tab 的「出售项目」下拉中选择项目（不必手输项目 ID），可选填设备备注，点「注册本机到项目」。',
        '注册后插件会主动连接平台保活（无需公网 IP），平台才能把请求转到本机浏览器内置模型。',
        '已注册时显示「当前注册情况」「调用情况」（进行中 / 已分派 / 成功 / 失败）与插件指纹，并可点「取消注册」；账号中心同一出售项目下的节点列表也会展示相同调用情况与指纹并支持取消注册。',
      ],
    },
    {
      id: 'popup-extras',
      title: '扩展弹窗 — 其它开关',
      surfaces: ['popup'],
      steps: [
        '登录后可开关「跟踪请求（保留刷新前的记录）」。各区块标题旁「!」点开后才显示功能说明。「自动创新智能体」标题旁直接显示 Alt+Shift+Z，标题旁{{IDLE_MARKET_CLAUSE}}。网页优化设置区只保留工作空间下拉（未登录整块隐藏）；提示词目录来自服务端，自定义提示词在 SaaS「自动创新提示词管理」维护。页内不再显示悬浮球。',
        `请求预览可展开查看近期捕获；详细建任务请用 DevTools ${displayName()} 或页内浮窗。`,
        '各标签页的任务描述互相独立，不会同步到其他页面。',
        '选元素仅当前页面（含其中的 iframe），不会启动其它标签页的指针选择。',
      ],
    },
    {
      id: 'keyboard-shortcuts',
      title: '⌨️ 快捷键',
      surfaces: ['popup', 'panel'],
      steps: keyboardShortcutSteps,
    },
  ];

  // 快捷键组合串状态：''（未知，展示默认文案）| 'Alt+X' 等规范组合
  let shortcutCombo = '';

  /** 默认组合（全平台统一 Alt+X） */
  function defaultShortcutCombo() {
    return 'Alt+X';
  }

  /**
   * 快捷键步骤按用户当前自定义的组合动态插值（OPT-20260806-017 演进）：
   * 未设置/未知时展示默认 Alt+X；已自定义时展示实际组合，
   * 与浏览器级键位（chrome.commands.update）及页内兜底监听的严格匹配保持一致。
   */
  function keyboardShortcutSteps() {
    const combo = shortcutCombo || defaultShortcutCombo();
    return [
      `${combo}：切换指针选择模式，在任意页面选取元素加入任务描述。`,
      'Alt+Z（默认，可在 chrome://extensions/shortcuts 改绑）：采集当前页并生成优化建议悬浮卡；登录后走平台后端，未登录时走匿名每日试用。勾选可临时预览改动，再用全部/逐条填入浮窗描述，不自动创建任务。创建任务须登录；请在弹窗「自动创新智能体」选择工作空间，或在页内浮窗选择工作空间与项目。',
      'Alt+Shift+Z（默认，可在 chrome://extensions/shortcuts 改绑）：先点选页面元素，再仅对该元素（或多选）生成优化建议（后续交互与 Alt+Z 相同）。',
      '在扩展弹窗「快捷键」中可自定义指针选择组合（须包含 Ctrl/Alt/Command，可选 Shift）；修改后浏览器级键位立即改绑，各页经 storage 变更更新页内兜底，不向其它标签页广播。快捷键区默认收起；浏览器实际绑定与配置不一致时，折叠标题旁显示 ⚠️ 徽标，展开后按提示恢复。',
      `F12：打开 Chrome DevTools → 切换到 ${displayName()} 面板创建任务或批量捕获错误。`,
      'Esc：取消指针选择或 Alt+Shift+Z 元素选择；多选状态下先清空多选，再按退出；关闭调整弹窗。',
      '⌘/Ctrl + 按下鼠标：指针选择或 Alt+Shift+Z 模式下累加多选（再点取消），仅限同一 frame；须在按下时按住修饰键。',
      'Enter：指针选择模式下确认多选打开调整弹窗；Alt+Shift+Z 模式下确认多选并启动创新。',
      '快捷键无效？插件内置页内兜底监听，浏览器级注册失败时在页面内按所选组合仍可用；也可到 chrome://extensions/shortcuts 检查键位绑定（默认 Alt+X / Alt+Z / Alt+Shift+Z，可能被其他扩展占用）。以开发者模式重载扩展后，重载前就已打开的页面不会自动重新注入插件脚本，刷新该页一次即可恢复；刷新前页内会提示「插件脚本还没进入当前网页」。',
    ];
  }

  function setShortcutMode(mode) {
    // 旧版 'cmd'/'ctrl' 迁移为组合串；合法组合串直接采用；其他值（含空）回退默认文案
    shortcutCombo = mode === 'cmd' ? 'Command+Shift+X'
      : mode === 'ctrl' ? 'Ctrl+Shift+X'
      : (typeof mode === 'string' && mode.includes('+') ? mode : '');
  }

  /** 从 storage 加载用户自定义的快捷键组合（渲染前调用；无 chrome API 环境安全返回 ''） */
  async function loadShortcutModeFromStorage() {
    try {
      if (typeof chrome === 'undefined' || !chrome.storage?.local?.get) return '';
      const res = await chrome.storage.local.get({ elementPickerShortcut: '' });
      setShortcutMode(res && res.elementPickerShortcut);
    } catch (_) { /* 保持默认文案 */ }
    return shortcutCombo;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /**
   * @param {GuideSurface} surface
   */
  function getSectionsForSurface(surface) {
    return SECTIONS.filter((s) => s.surfaces.includes(surface));
  }

  /** 站点基址只来自打包期运行时配置；缺失时相关入口由 fillRuntimeTokens 隐藏。 */
  function runtimeSiteBase() {
    const rc = (global && global.TaskPluginRuntimeConfig) || {};
    return String(rc.siteBaseUrl || '').replace(/\/+$/, '');
  }

  /** 把说明文本里的域名占位符替换为运行时配置地址（无配置则改写为「不显示入口」）。 */
  function fillRuntimeTokens(text) {
    const raw = String(text || '');
    if (raw.indexOf('{{') === -1) return raw;
    const site = runtimeSiteBase();
    const idleUrl = site ? site + '/friend-links/#idle-market' : '';
    return raw
      .split('{{IDLE_MARKET_CLAUSE_EN}}').join(idleUrl
        ? 'Idle market in the heading opens ' + idleUrl + ' in a new tab'
        : 'The idle market entry is hidden because no site address is configured')
      .split('{{IDLE_MARKET_CLAUSE}}').join(idleUrl
        ? '「闲置集市」在新标签页打开 ' + idleUrl
        : '不显示「闲置集市」入口');
  }

  function resolveSteps(section) {
    const loc = (global.AidevpushI18n && global.AidevpushI18n.getLocale)
      ? global.AidevpushI18n.getLocale()
      : 'zh-CN';
    let steps;
    if (loc === 'en' && global.UserGuideEnSections && global.UserGuideEnSections.STEPS_EN) {
      const en = global.UserGuideEnSections.STEPS_EN[section.id];
      if (en) {
        if (section.id === 'keyboard-shortcuts' && typeof en === 'function') {
          steps = en(shortcutCombo || defaultShortcutCombo());
        } else {
          steps = typeof en === 'function' ? en() : en;
        }
      }
    }
    if (!steps) {
      steps = typeof section.steps === 'function' ? section.steps() : section.steps || [];
    }
    return steps.map(fillRuntimeTokens);
  }

  function wrapKbdInText(text) {
    // Wrap leading shortcut token(s) before first fullwidth/ascii colon as <kbd>.
    const m = String(text || '').match(/^([^：:]+)([：:])([\s\S]*)$/);
    if (!m) return escapeHtml(text);
    const keys = m[1].split(/(\s*[/＋+]\s*|\s+)/).filter(Boolean);
    const keyHtml = keys.map((part) => {
      if (/^[/＋+\s]+$/.test(part)) return escapeHtml(part);
      return `<kbd class="tcp-guide-kbd">${escapeHtml(part.trim())}</kbd>`;
    }).join('');
    return `${keyHtml}${escapeHtml(m[2])}${escapeHtml(m[3])}`;
  }

  function renderShortcutSectionHtml(section) {
    const steps = resolveSteps(section);
    const rows = [];
    const tips = [];
    for (const raw of steps) {
      const t = String(raw || '');
      if (t.includes('快捷键无效') || t.includes('Shortcuts not working')) {
        tips.push(t);
        continue;
      }
      const m = t.match(/^([^：:]+)[：:]([\s\S]*)$/);
      if (m) {
        rows.push({ key: m[1].trim(), desc: m[2].trim() });
      } else {
        tips.push(t);
      }
    }
    const tableRows = rows.map((r) => (
      `<tr><th scope="row"><kbd class="tcp-guide-kbd">${escapeHtml(r.key)}</kbd></th>`
      + `<td>${escapeHtml(r.desc)}</td></tr>`
    )).join('');
    const tipsHtml = tips.length
      ? `<div class="tcp-guide-shortcut-tips"><h5 class="tcp-guide-subhead">${escapeHtml(guideT('guideShortcutInvalidHead'))}</h5><ul class="tcp-guide-steps">${tips.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul></div>`
      : '';
    const headingId = `tcp-guide-h-${escapeHtml(section.id)}`;
    return (
      `<section class="tcp-guide-section" data-guide-id="${escapeHtml(section.id)}" id="tcp-guide-sec-${escapeHtml(section.id)}">`
      + `<h4 class="tcp-guide-heading" id="${headingId}">${escapeHtml(guideT(section.title))}</h4>`
      + `<table class="tcp-guide-shortcut-table"><caption class="sr-only">${escapeHtml(guideT('快捷键与功能'))}</caption>`
      + `<thead><tr><th scope="col">${escapeHtml(guideT('快捷键'))}</th><th scope="col">${escapeHtml(guideT('功能'))}</th></tr></thead>`
      + `<tbody>${tableRows}</tbody></table>`
      + tipsHtml
      + `</section>`
    );
  }

  function renderSectionHtml(section) {
    if (section.id === 'keyboard-shortcuts') {
      return renderShortcutSectionHtml(section);
    }
    const steps = resolveSteps(section);
    const items = steps.map((t) => `<li>${wrapKbdInText(t)}</li>`).join('');
    const headingId = `tcp-guide-h-${escapeHtml(section.id)}`;
    return (
      `<section class="tcp-guide-section" data-guide-id="${escapeHtml(section.id)}" id="tcp-guide-sec-${escapeHtml(section.id)}">`
      + `<h4 class="tcp-guide-heading" id="${headingId}">${escapeHtml(guideT(section.title))}</h4>`
      + `<ul class="tcp-guide-steps">${items}</ul>`
      + `</section>`
    );
  }

  function renderTocHtml(sections) {
    if (!sections.length) return '';
    const links = sections.map((s) => (
      `<li><a class="tcp-guide-toc-link" href="#tcp-guide-sec-${escapeHtml(s.id)}">${escapeHtml(guideT(s.title))}</a></li>`
    )).join('');
    return `<nav class="tcp-guide-toc" aria-label="${escapeHtml(guideT('使用说明目录'))}"><ol class="tcp-guide-toc-list">${links}</ol></nav>`;
  }

  /**
   * 可折叠总览（弹窗用；浮窗不再挂载）
   * @param {{ surface: GuideSurface, open?: boolean, title?: string }} opts
   */
  function renderCollapsibleHtml(opts) {
    const surface = opts?.surface || 'popup';
    const title = opts?.title || guideT('guideTitleCollapsible');
    const sections = getSectionsForSurface(surface);
    const body = sections.map(renderSectionHtml).join('');
    const toc = renderTocHtml(sections);
    const panelId = `tcp-guide-panel-${escapeHtml(surface)}`;
    const expanded = Boolean(opts?.open);
    return (
      `<div class="tcp-guide-root" data-guide-surface="${escapeHtml(surface)}">`
      + `<button type="button" class="tcp-guide-root-summary" id="tcp-guide-summary-${escapeHtml(surface)}" aria-expanded="${expanded ? 'true' : 'false'}" aria-controls="${panelId}" data-guide-toggle>`
      + `${escapeHtml(title)}`
      + `</button>`
      + `<div class="tcp-guide-body" id="${panelId}" role="dialog" aria-modal="true" aria-labelledby="tcp-guide-summary-${escapeHtml(surface)}"${expanded ? '' : ' hidden'}>`
      + `<div class="tcp-guide-body-toolbar">`
      + `<button type="button" class="tcp-guide-close" data-guide-close aria-label="${escapeHtml(guideT('guideCloseAria'))}">${escapeHtml(guideT('guideCloseBtn'))}</button>`
      + `</div>`
      + toc
      + body
      + `</div>`
      + `</div>`
    );
  }

  /**
   * 完整说明页（DevTools Tab）
   * @param {{ surface?: GuideSurface, title?: string }} opts
   */
  function renderFullGuideHtml(opts) {
    const surface = opts?.surface || 'panel';
    const title = opts?.title || `${displayName()} — ${guideT('guideTitleCollapsible').replace(/^📖\s*/, '')}`;
    const sections = getSectionsForSurface(surface);
    const body = sections.map(renderSectionHtml).join('');
    return (
      `<div class="tcp-guide-full" data-guide-surface="${escapeHtml(surface)}">`
      + `<h3 class="tcp-guide-full-title">${escapeHtml(title)}</h3>`
      + `<p class="tcp-guide-lead">${escapeHtml(guideT('guideFullLead'))}</p>`
      + renderTocHtml(sections)
      + body
      + `</div>`
    );
  }

  function bindGuideInteractions(root) {
    if (!root || root.dataset.guideBoundBound) return;
    root.dataset.guideBound = '1';
    const toggle = root.querySelector('[data-guide-toggle]');
    const panel = root.querySelector('.tcp-guide-body');
    const closeBtn = root.querySelector('[data-guide-close]');
    if (!toggle || !panel) return;

    const Trap = (typeof DialogFocusTrap !== 'undefined') ? DialogFocusTrap : null;

    function setOpen(open) {
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.hidden = !open;
      if (open && Trap) {
        Trap.activateFocusTrap(panel, {
          returnFocusEl: toggle,
          onEscape: () => setOpen(false),
          initialFocus: closeBtn || panel,
        });
      } else if (Trap && Trap.isFocusTrapActiveFor(panel)) {
        Trap.deactivateFocusTrap({ restoreFocus: false });
      }
      if (!open && typeof globalThis.syncFloatPanelFocusTrap === 'function') {
        globalThis.syncFloatPanelFocusTrap();
      }
    }

    toggle.addEventListener('click', () => {
      // Anti-Replay-OK: ui-only guide expand/collapse
      const next = toggle.getAttribute('aria-expanded') !== 'true';
      setOpen(next);
    });

    closeBtn?.addEventListener('click', () => {
      // Anti-Replay-OK: ui-only guide close; return focus to trigger
      setOpen(false);
      toggle.focus();
    });
  }

  function mount(el, html) {
    if (!el) return false;
    el.innerHTML = html;
    const root = el.querySelector('.tcp-guide-root') || el;
    bindGuideInteractions(root);
    return true;
  }

  function listSectionIds() {
    return SECTIONS.map((s) => s.id);
  }

  const UserGuide = {
    VERSION: '1.1.0',
    SECTIONS,
    getSectionsForSurface,
    renderCollapsibleHtml,
    renderFullGuideHtml,
    renderSectionHtml,
    mount,
    bindGuideInteractions,
    listSectionIds,
    escapeHtml,
    setShortcutMode,
    loadShortcutModeFromStorage,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = UserGuide;
  }
  if (global) {
    global.UserGuide = UserGuide;
  }
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
}
