# STYLE-SCOPE-GUARD —— 「我们注入的 CSS 只准命中自己的标记」自动护栏

> 对应门禁：`tools/check.sh` 第 12 步（`node tools/style-scope-guard.mjs`，全量模式）。
> 判据产物：`tools/probe-out/style-scope.json`（`.gitignore` 已忽略）。
> 该护栏的由来是两次真实事故：**右侧轮次导航条被弄透明**（`TIMELINE-RAIL-TOKEN.md`）与
> **顶栏下描边被抹掉**（`HEADER-FROST.md` §0b）。两次都不是"某一行写错"，而是**选择器作用域没人管**。

---

## 1. 判据（四类，逐条会给 `lib/client.js:<行号>`）

| 分类 | 含义 | 处理 |
|---|---|---|
| **OK** | 选择器命中我们自己的标记：`.mpw*` / `[data-mpw*]` / `#mpw-*` / `[data-plugin="dsh-mpkg-wallpaper"]` | 放行 |
| **ALLOWLISTED** | 命中**已登记**的宿主/第三方作用域（§2 账本，每条带 reason + `docs/*.md:行号` 指针） | 放行 |
| **REVIEW** | 未登记、判不了（新宿主类名 / 新作用域 / 未登记的宿主 token） | **判红**：必须先登记 |
| **RED** | 明确违规（见 §3） | 判红 |

判红的硬规则（`ALLOWLIST` 洗不白）：

1. **裸元素 / 裸 `*` / 无锚点**：`button{…}`、`div{…}`、`*{…}`，或整条选择器既没有我们的标记、也没有已登记的宿主作用域
   （例：`[class*="_dhs-unknown"]{…}`）⇒ RED。元素选择器（`button`/`header`/`svg`…）与通用类名子串
   （`card`/`row`/`panel`/`fade`…）**只能作为已锚定选择器里的细化**，裸出现即红。
2. **`:root` 上出现非 `--mpw-*` 声明** ⇒ RED（宿主 token 定义在 `body` 上，从 `:root` 覆盖属于越界改宿主主题）。
   裸 `html`/`body` 只允许 `background*` 与§4 登记表里的宿主 token，其它属性（含未登记 token）⇒ RED。
3. **宿主 token**：
   * 把宿主 token 设成 `transparent`/`inherit`/`unset`/`none`/空 ⇒ RED（这是"整块界面变透明/失色"的机制）。
     唯一白名单：`--dsw-specific-sidebar-fill` 落在文档点名的**侧栏白名单容器**上（`TIMELINE-RAIL-TOKEN.md:63`）。
   * 覆盖 rail 依赖的 `--dsw-alias-border-l4` / `--dsw-alias-label-primary`：必须门控在 `[data-mpw*]` 上且值非 degenerate ⇒ 否则 RED。
   * 对**未登记**的宿主 token 加 `!important` ⇒ RED。
4. **禁止锚点**：
   * rail 家族（`.eGxaPq_*` / `.Y0dWHa_*` / `qBU-ya` / `_1p9O6q_` / `turn-rail`）：只有两处白名单——
     `body[data-mpw-rail-ink]` 下的对比补偿（**不得含 `!important`、不得引用/重定义任何 `--dsw-*`**）、
     `data-mpw-traject-clip` 门控下**仅几何属性**（`overflow*`/`max-width`/`box-sizing`…）的裁剪 ⇒ 其余一律 RED。
   * 会话区容器（`[data-slot*="session"]` 等）：历史事故是把对话流整条 `display:none` ⇒ 只有带我们自有门控
     （`[data-mpw*]`，例：`body[data-mpw-aqua-text] [data-slot*="conversation"] …` 的文字可读性补偿）才放行，未门控一律 RED。
   * `[data-dsh-panel-host]`（宿主 fixed 全屏层）⇒ RED（文档明确"不要碰"）。
5. **顶栏描边**：选择器命中 `wSkVaW_header` / `_header_` 且写 `border*: …transparent !important` ⇒ RED。

---

## 2. 允许清单账本（`ALLOWLIST`，37 条）

`docKind=existing` = 仓内既有文档本来就写了这件事；`docKind=ledger` = 既有文档没写，**在本表首次登记**（理由是代码注释里的功能语义 + 该作用域在真机 DOM 契约里的位置）。

| id | 层 | 作用域 | 理由 | 依据 |
|---|---|---|---|---|
| `ours:class` | anchor | `.mpw*` | 插件自有 UI 类名（面板控件 / 壁纸层 / 磨砂层） | 本表 |
| `ours:data-mpw` | anchor | `[data-mpw*]` | 插件自有状态标记（门控用；宿主永不带 `data-mpw-*`） | 本表 |
| `ours:id` | anchor | `#mpw-*` | 插件自有 id（`#mpw-bgWrap` 等） | 本表 |
| `ours:data-plugin` | anchor | `[data-plugin=…]` | 插件注入的 `<style>`/节点标记 | 本表 |
| `root:html-body` | anchor | `html` / `body` | 根背景透明化才能看到壁纸层（声明受 §1.2 限制） | `BGWRAP-VISIBILITY.md:20`（existing） |
| `host:wSkVaW` | anchor | `.wSkVaW_*` | 宿主顶栏/输入区类家族：磨砂层、描边回归都锚在它上面 | `HEADER-FROST.md:34`（existing） |
| `host:pI_x6G` | anchor | `.pI_x6G_*` | 宿主框架/左栏/右栏面板：无源恢复不透明 + sidebar-fill 白名单容器 | `BGWRAP-VISIBILITY.md:20`（existing） |
| `host:hHd-Xa` | anchor | `.hHd-Xa_*` | 宿主左栏根/新建会话/区域（`.hHd-Xa_root` 是白名单容器） | `TIMELINE-RAIL-TOKEN.md:63`（existing） |
| `host:ydkMvW` | anchor | `.ydkMvW_*` | 宿主内容根/正文容器：无源不透明恢复锚点 | `BGWRAP-VISIBILITY.md:25`（existing） |
| `host:VOzbGW` | refine | `.VOzbGW_*` | 宿主左栏导航列表：只用于给我们自己的 `.mpw_navIconImg` 让位（同一条里必带我们的标记） | 本表 |
| `host:dark-theme` | anchor | `[data-ds-dark-theme]` | 宿主暗色主题标记：亮/暗两套补偿值必须由此门控 | 本表 |
| `host:better-sidebar` | anchor | `[data-dsh-*]` | better-sidebar 稳定属性锚点（类名前缀 0.16→0.19 换过一次） | `BETTER-SIDEBAR-COMPAT.md:204`（existing） |
| `host:bs-panel-host` | anchor | `[data-dsh-panel-host]` | 登记只为让违规信息指得到文档；真实判定走 §3（禁止加背景/模糊） | `BETTER-SIDEBAR-COMPAT.md:196`（existing） |
| `host:dockkit` | anchor | `[data-dockkit-*]` / `[data-sidebar-right-panel|float-host|open|session]` / `[data-rightbar-fullscreen]` | 宿主右栏/dockkit 浮层：透出/磨砂/悬浮只打这些容器。`data-sidebar-right-session` 只参与「未隐藏会话里右栏是否展开」的判断，不给该节点加样式（2026-11-15） | `BETTER-SIDEBAR-DOM-CONTRACT-0.19.1.md:37`（existing） |
| `host:slot` | anchor | `[data-slot=…]` | 宿主 slot 标记（sidebar/workspaces/composer） | `TIMELINE-RAIL-TOKEN.md:63`（existing） |
| `host:composer-card` | anchor | `[data-composer-card]` | 宿主输入卡片：发送键配色 / 输入区磨砂作用域 | 本表 |
| `host:cordis-panel` | anchor | `[data-cordis-panel]` | 宿主插件面板容器（我们的设置面板挂在这里）：面板底色不能跟着壁纸透 | 本表 |
| `host:data-plugin-any` | refine | `[data-plugin]` | 宿主插件槽位标记：只作为 `[data-slot="sidebar"]` 下的细化 | 本表 |
| `host:think-variant` | anchor | `[data-variant="think"]` | 宿主 Deep-diving 方框变体：`thinkBg` 只改它的底色/文字 | 本表 |
| `host:radix-popper` | anchor | `[data-radix-popper-content-wrapper]` | 宿主浮层定位壳：下拉/菜单都挂在它下面 | 本表 |
| `host:state-attrs` | refine | `[data-dragging]` / `[data-sidebar-collapsed]` / `[data-phase=…]` / `[data-dsh-sidebar-dragging]` | 宿主瞬时状态：只用于**抑制我们自己的规则**（"拖拽时别磨砂"） | 本表 |
| `host:aria-roles` | anchor | `[role="dialog"\|alertdialog\|menu\|listbox\|combobox\|tooltip\|alert\|status"]` | 宿主弹层/菜单/提示的 ARIA 语义角色：弹窗虚化/菜单半透明的唯一稳定锚点（只改背景与模糊，不改布局） | 本表 |
| `host:aria-refine` | refine | `[role="menuitem"\|"option"]` | 只在 `:not(…)` 里排除"菜单项/选项"，避免给交互项误加背景 | 本表 |
| `host:sidebar-right-guide` | anchor | `[data-sidebar-right-guide-entry]` | 宿主右栏 guide 列表条目（每个注册侧栏 tab 的原生 button，稳定属性）：Issue#5④ 修复只在 `:hover` 态恢复与静默底同族的白（静默态不碰） | 本表 |
| `third:session-delete-mark` | refine | `[data-dsh-session-delete]` | dsh-session-delete 插件 DOM 标记：只在 `:not(…)` 里把它的页内普通清单（回收站 role=listbox）从弹层表面/层级规则排除（Issue#5⑥）；绝不主动加样式 | 本表 |
| `host:substr-anchor` | anchor | `[class*="_panel"\|"_bottomPanel"\|"_pane"\|"_tabBar"\|"_tabStrip"\|"_editorHeader"\|"_browserBar"\|"_terminal*"\|"_addBar"\|"_addButton"\|"_mask"\|"_overlay*"\|"_modal"\|"_portal"\|"settingsArea"\|"sidebarCol"\|"wSkVaW_header"\|"_header_"]` | 宿主/better-sidebar 类名子串锚点：0.16→0.19 换过前缀，子串匹配是当前唯一可行解 | `BETTER-SIDEBAR-COMPAT.md:207`（existing） |
| `host:substr-component` | anchor | `[class*="P3OORG_panel"\|"QsffPG*"\|"composerSeat"\|"composerStack"\|"newSession"\|"thinkBody"]` | 宿主具体组件 hash 子串：只在这些组件内部细化 | 本表 |
| `host:substr-menu` | anchor | `[class*="_menu*"\|"_dropdown"\|"_popover*"\|"_floatHeader_"\|"_selectMenu"\|"_denseList"\|"_expand"]` | 宿主弹层/菜单/下拉/顶栏展开面板：菜单半透明与"半透明又无模糊"抑制的作用域 | 本表 |
| `host:substr-refine` | refine | `[class*="card"\|"row"\|"button"\|"fade"\|"primary"\|"message"\|"overlay"\|…]` 等通用子串 | 宿主结构通用类名：**只允许**作为已锚定选择器里的后代细化（裸出现即红） | 本表 |
| `host:dsh-popover` | anchor | `[data-dsh-popover]` | 宿主弹层容器稳定属性（dsh- 前缀 = 宿主命名空间）：浮层提层（z 3000 档）与弹层表面磨砂的作用域。原被 `host:better-sidebar` 顺带匹配，2026-11-03 适配退役后独立登记 | 本表 |
| `host:dsh-surface` | anchor | `[data-dsh-surface]` | 宿主浮层表面标记（当前构建未见打标 = 惰性备选）。原被 `host:better-sidebar` 顺带匹配，2026-11-03 适配退役后独立登记 | 本表 |
| `host:scroll-body-clip` | refine | `[class*="scrollBody"]:not([data-code-block-banner])` | 宿主聊天滚动容器：§2④ 缓解——发送键 tooltip 被渲染在有 transform 的按钮/卡片内，坐标偏出视口右缘撑出容器级横向滚动条 ⇒ 跳动循环。overflow-x: clip 仅视觉裁切横向溢出，不创建滚动容器、不破坏竖向滚动 | 本表 |
| ~~`host:better-sidebar`~~ / ~~`host:bs-bottom-resize`~~ | — | — | **2026-11-03 已移除**：better-sidebar 第三方插件适配整体退役（#2，见 tools/bs-compat-removed-test.mjs）；其稳定属性/resize 锚点不再被任何规则使用 | 本表 |
| `host:substr-radius-compat` | anchor（整条选择器） | `:where([class*="wrap"], [class*="panel"], [class*="box"], [class*="section"], [class*="container"])` | 第三方插件 UI 圆角兼容（`roundCompat`，默认关）：**故意**匹配任意插件容器子串，但零优先级 `:where` + 只写 `border-radius` ⇒ 不覆盖任何既有样式 | 本表 |
| `rail:marks` | anchor（**必须带门控**） | `.eGxaPq_*` / `.Y0dWHa_*` / `.qBU-ya*` | 只在 `body[data-mpw-rail-ink]`（对比补偿）/ `data-mpw-traject-clip`（仅几何裁剪）门控下成立 | `TIMELINE-RAIL-TOKEN.md:181`（existing） |
| `rail:mark-attrs` | anchor（**必须带门控**） | `[class*="qBU-ya"]` / `[class*="_overview"]` | 同上（轨迹总览几何裁剪） | `TIMELINE-RAIL-TOKEN.md:181`（existing） |
| `third:conv-panel` / `third:conv-panel-sub` | anchor | `.dsh-conv-panel` / `[class*="dsh-conv-panel"]` | dsh-conversation 浮窗：只设层值（60）+ 标题栏内祖先盒解困 + 设置/弹层在场让位（z:auto）；不改宿主 DOM/代码 | 本表 |
| `host:todo-card` | anchor（**必须带门控**） | `[class*="lXshSW_root"]` / `[data-tool="todo_write"]` | 宿主任务列表卡片：`todoBlur` 只打它，门控在 `body[data-mpw-todo-blur]` | 本表 |
| `host:substr-root-refine` | refine | `[class$="_root"]` | 复合写法 `[class$="_root"][class*="qBU-ya"]` 的细化 | 本表 |
| `type:any` | refine | 任意元素选择器 | 只允许作为已锚定选择器里的元素细化（`button`/`header`/`svg`/`img`…） | 本表 |
| `universal:any` | refine | `*` | 只允许作为已锚定宿主作用域下的后代细化（如 `[class*="sidebarCol"] *`） | 本表 |

> `requiresGate` 的含义：该登记项**只在选择器里同时含 `[data-mpw…]` 门控**时才充当锚点；
> 未门控时上面的禁令先判红（rail）或回落成"无锚点"判红。

---

## 3. 宿主 token 覆盖登记表（`TOKEN_POLICY`）

**已登记在案的全局宿主 token 覆盖**（`fontColorGray`「自定义灰字颜色」功能，17 个 token 打在 `body` 上；
这类全局覆盖是 `MASTER-TODO.md` P0-2 的同类风险，登记 ≠ 认可，收窄工作属该条）：

`--dsw-alias-label-secondary` / `-tertiary` / `-caption` / `-dimmed` / `-quaternary` /
`-primary-bluish` / `-primary-dimmed` / `-primary-foreground` / `-inverse` / `-primary-inverted` / `-error`、
`--dsw-alias-line-secondary`、`--dsw-alias-separator-primary`、`--dsw-alias-border-secondary`、
`--dsw-alias-border-l2`、`--dsw-alias-border-l3`、`--dsw-alias-state-warn-label`。

**允许"值 = `transparent !important`"的唯一位置**：`--dsw-specific-sidebar-fill` 落在侧栏白名单容器上
（`.pI_x6G_sidebarCol` / `[class*="sidebarCol"]` / `.hHd-Xa_root` / `[data-slot="sidebar"]`，`TIMELINE-RAIL-TOKEN.md:63`）。

**新增覆盖要怎么做**：先在 `REVIEW` 里看到它 → 判断是否真的必要 → 在 `tools/style-scope-guard.mjs` 的
`TOKEN_POLICY.registeredGlobalTokens` 里登记（并在本表补一行），否则一律红。

---

## 4. 加一条允许清单（步骤）

1. 跑 `node tools/style-scope-guard.mjs --audit`，看 `未登记原子` 与 `非 OK/ALLOWLISTED 选择器`。
2. 判断该作用域是不是**我们本来就要打**的宿主 DOM：
   * 是 → 在 `tools/style-scope-guard.mjs` 的 `ALLOWLIST` 加一条：`id` / `kind` / `tier`（`anchor` 或 `refine`）/
     `match`（正则）/ **`reason`（为什么必须打它、以及约束）** / **`doc`（`docs/*.md:行号`）** / `docKind`。
     若它只在自有门控下才成立，加 `requiresGate: true`。
   * 不是 → 说明这是一条**越界规则**，应该改 `lib/client.js` 让它锚到我们自己的标记上（禁止用允许清单"洗白"）。
3. **必须**在本文件 §2 账本补一行（`doc` 指向本文件时，护栏会校验该行确实含这个 id）。
4. 重跑护栏：`node tools/style-scope-guard.mjs`；指针漂了会直接报 `账本指针校验失败`。

---

## 5. 复现与证据（命令清单）

```sh
cd <仓库根>   # 本仓库（含 package.json 的那一级）
node tools/style-scope-guard.mjs              # 全量：600+ 组设置（按源码 boolFields/numFields 自动枚举，实跑会打印条数；本轮 615） → 一屏表格 + tools/probe-out/style-scope.json
node tools/style-scope-guard.mjs --audit      # 只看未登记原子/未放行选择器
node tools/style-scope-guard.mjs --selftest   # 变异自证（见 §6）
node tools/style-scope-guard.mjs --quick      # 少量组合（调试护栏本身）
bash tools/check.sh                           # 门禁第 11 步就是全量模式
```

产物 JSON 字段：`counts`（四类计数）、`allowlist`（每条登记项 + 命中数 + doc 指针）、
`violations`（每条含 `selector` / `line`（`lib/client.js:行号`）/ `cases`（哪些设置组合命中）/ `reasons`）、
`stats`（规则数 / 唯一选择器数 / 耗时）、`selftest`（`--selftest` 时）。

---

## 6. 自证（有分辨力，且不误杀）

`--selftest` 会把 `lib/client.js` 复制到 `mkdtemp` 临时目录，用**函数改名 + 尾部追加 CSS** 的方式注入变异
（**不动仓库里的 `lib/client.js`**，临时目录在进程退出时删除），再对副本跑一遍护栏，断言：

| 变异 | 期望 | 为什么 |
|---|---|---|
| `button{color:red}` | RED | 裸元素选择器（本护栏的头号目标） |
| `:root{--dsw-alias-bg-base:red}` | RED | `:root` 上覆盖宿主 token |
| `.eGxaPq_mark{border-color:transparent !important}` | RED | 未门控碰宿主轮次导航条 |
| `body{--dsw-alias-label-primary:transparent !important}` | RED | rail 依赖 token 被设成 transparent |
| `*{letter-spacing:.01em}` | RED | 裸通配选择器 |
| `[data-dsh-panel-host]{backdrop-filter:blur(4px)}` | RED | 文档点名"不要碰"的宿主层 |
| `body{--dsw-alias-bg-base:#fff !important}` | RED | 未登记宿主 token + `!important` |
| `.someOtherPlugin_root{opacity:.5}` | RED | 裸的、未登记的第三方作用域（连锚点都没有） |
| `[data-dsh-better-sidebar] .someOtherPlugin_root{opacity:.5}` | REVIEW | 有锚点但含未登记原子 ⇒ 必须先登记 |
| `.mpw-guardProbe{color:red}` | **PASS** | 阴性对照：我们自己的标记必须仍然放行（防"假红"） |
| `.mpw-guardProbeHost{--dsw-alias-bg-base:#fff !important}` | RED | ★未登记的宿主 token 覆盖（§5 第1项："永不覆盖宿主 token"） |
| `.mpw-bgWrap{}.wSkVaW_header{background-color:var(--dsw-static-neutral-bluish-950) !important}` | RED | ★顶栏表面直接消费宿主 token（四表面必须只读共享 `--mpw-*`） |
| `body{padding:0}` | RED | ★登记了 `body` 上的 `--mpw-*` 例外之后，裸 body 的非自定义属性必须仍判红 |
| `body{--dsw-alias-bg-base:red}` | RED | ★同上，`body` 上覆盖宿主 token 必须仍判红 |
| `.mpw-guardProbeHost{--mpw-surface-panel:#123456}` | RED | ★共享表面 token 在 SSOT 之外被二次定义（会退化成"四处各写一套"） |

（共 **15 条**变异；上面的 token 命名空间相关条目里，"登记项必须真的生成"这条由
`--selftest` 之外的单点验证给出：把 `accent` 的门控改回 `aquaOn` 后 `--client <副本> --quick`
报 `token:override-missing-cases`，见 `docs/TOKEN-NAMESPACE.md` §3b。）

---

## 6b. token 命名空间（2026-09-18 增补，MASTER-TODO §5 第 1 项 / P0-3）

除了"选择器作用域"，本护栏现在还判"**自定义属性作用域**"。四类判据 + 唯一的根作用域例外：

1. **宿主 token 覆盖登记表**（`HOST_OVERRIDE_REGISTRY`，6 条）：产物里每一处把 `--dsw-*` 当**属性名**写的
   声明，都必须命中一条登记项（token + 选择器 + 值形态 + `feature()` 生效条件 + reason + docs 指针，
   指针运行时校验）。未命中 ⇒ RED（`token:unregistered-host-override`）。
   当前实测：**39 处声明，39 处命中**。
2. **登记项不许漏进默认档**：`feature(effectivePatch(patch))` 为假的**所有组合**里，该声明必须一次都不出现，
   否则 RED（`token:override-leaked`）。`effectivePatch()` 与 `lib/client.js` 的 lgTest 归一化逐项对齐。
2b. **对称判据（2026-09-18 增补）**：生效条件为真的组合里，该声明**必须真的出现**，否则 RED
   （`token:override-missing` / `token:override-missing-cases`）。只判"漏进默认档"是不够的——
   「整段被别的开关包住 ⇒ 开关能点、没效果、不报错」正是漏检的另一半，`accent` 与
   `aquaTextEnhance` 被 `aquaOn` 吞掉就是这么漏过去的（现已修，见 `docs/TOKEN-NAMESPACE.md` §3）。
3. **四个表面只读共享 `--mpw-*`**（`SURFACES`，见 `docs/TOKEN-NAMESPACE.md` §2）：
   表面**容器本身**的 `background*` / `backdrop-filter` 声明里出现 `var(--dsw-*)` ⇒ RED
   （`token:surface-reads-host`）。口径写明：交互态（`:hover` 等）与容器内的具体控件
   （button/input/icon/badge…）不算"表面底色"——那些是宿主交互色消费。
4. **共享 token 只有一个定义点**，且必须是 `body`（`token:multiple-defs` / `token:surface-not-wired`）。
   四表面各自必须至少引用一枚共享 token（清单显式列出，防"接了线又被摘掉"）。

**唯一的根作用域例外**（`ROOT_POLICY.registeredRootTokenRules`，1 条，id `root:surface-token-ssot`）：
选择器**恰好是 `body`** 且声明**全部**是 `--mpw-*` 时才放行。为什么必须开这个口子：DSH 把
`--dsw-static-*` / `--dsw-alias-*` 定义在 **`body`**（`html` 上没有），而自定义属性里的 `var()` 在
**声明所在元素**上求值 ⇒ SSOT 写 `:root` 会 guaranteed-invalid 并继承给所有后代（消费者全部透明）。
这不是放宽：裸 `body` 上的非自定义属性、`body` 上的 `--dsw-*` 覆盖都仍然判红（§6 表里两条变异盯着）。
详见 [`docs/TOKEN-NAMESPACE.md`](TOKEN-NAMESPACE.md) §1。

配套的第二个工具（第 12 步同时跑）：`node tools/token-namespace-test.mjs` —— 用 `git HEAD` 的
`lib/client.js` 当 before，606 组设置 × 亮/暗 × 默认/门控两态比对四表面**生效值**（极小层叠模型 +
`var()` 递归代换），并自带 3 条变异自证（改 SSOT 取值 / 把 SSOT 挪回 `:root` / 表面换字面量）。

---

## 7. 覆盖边界（如实写明）

* 护栏只看 `__mpwBuildCss()` 的产物（`buildCss` + `buildUiCss`），**不看** JS 内联样式
  （`element.style.*`、`style.cssText`）与 SVG/`document.createElement('style')` 之外的注入路径。
  例：`lib/client.js:1297` 的时钟 `clockEl.style.cssText`、`lib/client.js:4413` 的 token 读取都不在选择器层面。
* 组件组合是**枚举**（默认段 / 每个布尔开关单独开 / 核心 9 开关全 512 组合 / bsCompat 家族 / 数值 0 与 100 /
  无壁纸 / lgTest），不是穷举全集；派生自源码里的 `boolFields`/`numFields` 列表，新增开关会自动进入枚举。
* 需要"真机 computed 值"的判断（例如 rail 条是否真的可见）不属本护栏，见 `tools/frost-rail-test.mjs`
  与 `tools/header-rail-replica.mjs`（第 9 步）。
* 生成产物里有 `//` 行注释被带进 CSS（`lib/client.js` 的 aqua 文字块），浏览器会丢弃这些行——
  本护栏只做注释剥离，不把它算作作用域问题。

| `host:JObwrW-panel` | `[class*="JObwrW_panel"]` | anchor | 宿主"上下文已用"小面板（该项⑥）：与其它弹层同一套玻璃（底+模糊+圆角），真机 HTML 由用户提供 |
| `host:groupTitle` | `[class*="_groupTitle"]`（弹层内） | anchor | 宿主弹层分组标题条（该项⑤）：只清宿主白底使其透出容器玻璃，不加自己的底/模糊 |
| `host:aria-modal` | `[aria-modal="true"]` | anchor | 只有**模态**才禁止玻璃（containing block 风险）；非模态 role=dialog 小面板保留玻璃 |

## 2026-11-01 追加（T05 回收站两态对比）

| id | tier | 选择器 | 说明 | 出处 |
|---|---|---|---|---|
| `host:selected-state-attr` | refine | `[data-selected="true"\|"false"]` | 宿主会话/清单行的选中态属性；T05 回收站两态对比只在 `body[data-mpw-aqua]` + `[data-dsh-session-delete]` 双门控下使用（水色覆盖宿主 token 后避免选中/普通行同色） | 本表 |
| `host:aria-selected-state-attr` | refine | `[aria-selected="true"\|"false"]` | 同上（aria-selected 形态；不同宿主构建二选一） | 本表 |
| `host:code-block-banner-flag` | refine | `[data-code-block-banner="true"]` | 宿主代码块标题条（sticky 吸附条）的**值形态**原子：T13 只在该形态上补玻璃层（gated by `body[data-mpw-float][data-mpw-hdr-frost-el]`），避免误伤其它 `[data-code-block-banner]` 用法 | 本表 |
| `third:conv-preview` | anchor | `.dsh-conv-preview` | dsh-conversation 插件的大纲条目**预览浮层**（position:fixed z:1100，class 稳定非 hash）：T06 给它补自己的不透明表面+玻璃，避免被我们的水色 token 覆盖成半透明后透出页面文字 | 本表 |
| `third:market-sticky-head` | refine | `[class*="stickyHead"]` / `[class*="searchField"]` | dshmarket「发现」页的搜索+分类吸顶条（sticky z:5，类名 hash 前缀会变 ⇒ 只能用子串）：T17 给它加浮层可读性（底色/玻璃/下边框/阴影），不改 z | 本表 |
| `host:model-menu-surface` | refine | `[class*="_7KE1Ra_menu"]` | 模型选择弹层外壳（宿主 material 菜单家族）：T14 把底色统一到我们自己的弹层表面 token `--mpw-pop-surface`，消除比其它弹层多一层白的观感 | 本表 |
| `host:material-layer` | refine | `[class*="_material_"]` | 宿主 material 菜单的内层底色层（α≈0.28 + blur 40px）：T14 只允许在 `[class*="_7KE1Ra_menu"]` 作用域内把它的底色透明化（保留模糊），消除模型弹层"多一层白" | 本表 |
| `host:copyable-tooltip` | refine | `[class*="_copyable_"]` | 左栏会话 hover 的大预览 tooltip（可悬停/点击复制标题）：T19 把它改成独立 token 的白底+磨砂表面；不动 pointer-events/z/尺寸 | 本表 |
| `host:scroll-body-atom` | anchor | `[class*="wSkVaW_scrollBody"]` | 宿主主滚动容器：T15 在 Firefox 下补 `scrollbar-color/width`（仅滚动条观感，不动布局） | 本表 |
| `host:scroll-area-atom` | anchor | `[class*="scrollArea"]` | 宿主通用滚动区（部分 flex 面板）：同上，Firefox 滚动条补偿 | 本表 |
| `host:tooltip-bubble` | anchor | `[class*="_bubble_"]` | 宿主按钮/元素 tooltip（如左栏「新会话」）：2026-11-01 起统一为弹层表面 token（含 `*` 继承文字色），只改表面不动定位 | 本表 |
| `host:pop-surface-family` | anchor | `[class*="_surface_ri079_1"]` | 宿主弹层表面家族（菜单/下拉列表共用 `_surface_ri079_1`）：2026-11-01 UI 审计把"内层 material 双层模糊"修复扩到该家族（含 `_list_`），只关内层模糊 | 本表 |
| `host:blank-header-zero` | anchor | `html body .wSkVaW_header.wSkVaW_headerBlank` / `.wSkVaW_headerSessionless` | 空标题栏（新会话/加载中）**首帧**兜底：宿主状态类在插件 JS 广播 `body[data-mpw-hdr-blank]` 之前就已存在，需要一条不依赖 JS 门控的归零规则（真机症状：刷新首帧标题栏位置出现约 1 秒的细长条）；只归零空栏，不动有会话标题栏 | 本表 |
| `host:task-manager-page` | anchor | `[data-testid="task-manager-page"]` | 宿主机「自动化任务」页容器（data-testid 稳定）：壁纸模式下该页用 bg-base 铺出一整片白色蒙层，改为透明直接透出壁纸；只影响该页面 | 本表 |
| `host:model-menu-list` | refine | `[class*="_7KE1Ra_groups"]` | 模型/推理等级弹层内的滚动列表容器（也带 role=menu，宿主给它伪元素加了 blur）：只允许关伪元素模糊，避免与外壳 blur 叠加成双层 | 本表 |
| `host:list-4ub78` | anchor | `[class*="_list_4ub78_7"]` | 宿主下拉列表家族（权限/更多操作/模型列表等共用 `_list_`）：只允许关掉它内层伪元素模糊，避免与外壳 blur 叠成双层 | 本表 |
| `host:team-inner` | anchor | `[class*="VoX2oq_member"]` / `[class*="VoX2oq_task"]` | 宿主智能体团队面板内部成员/任务卡片（`data-team-panel` 子层）：2026-11-04 层叠审计把它们的第二层 63% 白底透明化，保留边框/阴影，消除团队内"更白"；不改布局/z | 本表 |

| `host:dsh-mobile-sidebar` | anchor | `[data-dsh-mobile-sidebar]` / `[data-dsh-mobile-sidebar-root]` | dsh-mobile 0.8.3 移动外壳稳定标记（宿主命名空间，非第三方适配）：移动门控实底/`::before` 撤磨砂只打这两个容器 | 本表 |

| `host:dsh-native-mobile` | anchor | `.dsh-native-mobile-active` | dsh-mobile 0.8.3 根标记（宿主/官方插件命名空间）：移动外壳侧栏实底与 ::before 撤磨砂只在此门控下生效 | 本表 |
| `host:native-dialog` | anchor | `dialog`（元素，配合 `[open]` 与 `:not([class*="dshm-picker"])`） | DSH022(2026-11-15)：原生 `<dialog>`（dsh-mobile `.dsh-module-dialog`，profile 内唯一 showModal 创建者）背景消费 `--dsw-alias-bg-layer-1`，被我们 token 半透明化后无 role 属性进不了 `[role="dialog"]` 规则 ⇒ B11 补 `dialog[open]` 不透明兜底（排除 dshm-picker 全屏透明包装层）；`host:native-dialog-open`（`[open]` refine 原子）登记在本行 | 本表 |
| `host:chat-user-msg` | anchor | `[data-chat-flow-kind=…]` | DSH022(2026-11-15)：宿主消息流节点的稳定类型属性（`data-chat-flow-kind="user"`，dsh-client-ui-chat）：B12「用户消息框背景模糊」开关只作用 user 子树，不影响 assistant/工具输出/输入框 | 本表 |
| `host:chat-user-stack` | refine | `[class*="userRow"]` / `[class*="userStack"]` | DSH022(2026-11-15)：用户消息行/内容壳（Sixlwa_userRow/userStack，右对齐、宽上限 70%）：B12 关档只给 userStack 刷表面 token + 撤子树 blur，行本体与几何不动 | 本表 |
| `host:aria-hidden-deco` | refine | `[aria-hidden="true"]` | DSH022(2026-11-15)：宿主装饰层标记（菜单 material 内层 div aria-hidden=true，无子节点）：只作为已锚定弹层壳下的特异性细化（DSH022 内层 material 透明化的暗色抬档变体），不单独命中任何元素 | 本表 |
| `host:changes-hover-preview` | anchor | `[data-changes-hover-preview]` | 2026-11-18：宿主改动文件悬停预览（FileDiff header/body）。卡片底用 `--dsw-alias-bg-layer-1`，有壁纸时半透明且没有模糊，未改行透出后面的字。只给 `:has(> [data-changes-hover-preview])` 补菜单档模糊，红/绿行底色不动 | 本表 |
| `host:plugin-page-natural` | anchor | `[data-natural]` | 2026-11-18：插件页吸顶 Header 的 `::before` 用半透明 `--dsw-alias-bg-base` 铺出一条接近标题栏高度的底。这条伪元素改成透明且不再自带模糊，和下面的页面看同一张壁纸 | 本表 |
| `host:dsh030-menu-shell` | anchor | `[class*="_62tZbq_surface"]` / `[class*="_62tZbq_material"]` | DSH 0.3.0-rc.2 MenuSurface 换代（原 `1w4el`）：外壳画底与模糊，内层 material 透明且无模糊，避免双层白/双层模糊 | 本表 |
| `host:dsh030-menu-list` | refine | `[class*="hRNjzW_list"]` / `[class*="hRNjzW_submenu"]` | DSH 0.3.0-rc.2 菜单列表容器：只关闭其 `::before` 模糊，避免与外壳模糊叠加 | 本表 |
| `host:dsh030-menu-heading` | refine | `[class*="yooxNa_heading"]` | DSH 0.3.0-rc.2 菜单吸顶分组标题：仅清透明底色，透出外壳玻璃 | 本表 |
| `host:dsh030-tooltip-bubble` | anchor | `[class*="GmDIwq_bubble"]` | DSH 0.3.0-rc.2 Tooltip 气泡（替代旧 `_bubble_`）：统一弹层表面 token 与 `--dsw-alias-label-primary` 文字色，禁用重复 `::before` 模糊 | 本表 |
| `host:dsh030-tooltip-key` | refine | `[class*="_key"]` | Tooltip 内快捷键徽标（限定在 `GmDIwq_bubble` 作用域内）：按主题主文字色混色绘制半透明底 | 本表 |
| `host:dsh030-hover-card` | anchor | `[class*="kxABTG_copyable"]` / `[class*="kxABTG_card"]` / `[class*="kxABTG_preview"]` | DSH 0.3.0-rc.2 HoverCard（原 `_card_38jqx_` / `_copyable_`）：统一会话预览表面与模糊，`surfaceTheme`/`preview` 保留子元素语义色 | 本表 |
| `host:dsh030-subagent-tree` | anchor | `[class*="l8Yn8G_menu"]` / `[class*="l8Yn8G_menuBody"]` | DSH 0.3.0-rc.2 子智能体树菜单（原 `ZKlsPq_menu`）：外壳单层 `::before` 玻璃，内层 `menuBody` 透明 | 本表 |
| `host:dsh030-session-panel` | anchor | `[data-session-panel]` | DSH 0.3.0-rc.2 会话面板浮层：补充弹层表面 token 与模糊 | 本表 |
| `host:dsh030-float-panels` | anchor | `[class*="X_2TxG_registry"]` 等 9 个新浮层类 | DSH 0.3.0-rc.2 新浮层（`X_2TxG_registry` / `k-1LKG_overlay` / `k-1LKG_settings` / `ovHEHG_panel` / `JqwYuG_panel` / `mna1RW_warningPopover` / `nO21kq_statusFloat` / `UDZgeq_panel` / `siGWGW_panel`）：继承半透明 layer 底但缺模糊，统一补弹层玻璃 | 本表 |
| `host:plugin-bar-compact` | refine | `[data-compact]` | 插件页吸顶条紧凑态属性：仅在 `body[data-mpw-float]` 悬浮卡片下隐藏 `::after` 分隔线 | 本表 |
| `third:market-root-head` | anchor | `[data-dsh-market-root]` / `[class$="_head"]` | 插件市场顶部标题与 tab 栏（非 plugins-tab 布局）：悬浮模式下绘制连续圆角磨砂卡片，不拦截下拉溢出 | 本表 |
| `host:task-page-heading` | refine | `[class*="pageHeading"]` | 自动化任务页标题栏（限定在 `[data-testid="task-manager-page"]` 下）：悬浮模式下改为吸顶连续圆角磨砂卡片 | 本表 |
| `third:market-sponsor-pop` | refine | `[class$="_sponsorPop"]` / `[class$="_sponsorPopItem"]` | 插件市场赞助商展开浮层外壳与条目（限定在 `[data-dsh-market-root]` 下）：后缀精确匹配，只给外壳补弹层表面 token 与模糊，避免给标题/说明子节点画白底矩形 | 本表 |
| `third:dsh-im-header` | anchor | `[class*="dim-pluginPage"]` / `[class*="dim-title"]` | `@xmanrui/dsh-im` 独立侧栏页标题栏（排除设置弹窗副本）：悬浮模式下改为吸顶连续圆角磨砂卡片（`::before` 磨砂），并排除 `wide` 标题栏桥 | 本表 |
| `host:dsh-native-tab-host` | anchor | `[data-dsh-native-tab-host]` | 宿主右栏原生页签容器：仅用于限定文件搜索框高度修复的作用域 | 本表 |
| `third:bs-files-search` | refine | `[class*="editorTreeSearch"]` / `[class*="editorSearchInput"]` | better-sidebar 文件页搜索框（限定在 `[data-dsh-native-tab-host]` 下）：在 coarse 指针设备上收束 `min-height`，避免顶部两圆角被裁平 | 本表 |
| `host:dsh030-menu-item` | anchor | `[class*="hRNjzW_item"]` | DSH 0.3.0-rc.2 菜单项：在 `@media (any-hover: hover)` 下补交互悬停高亮背景 | 本表 |
