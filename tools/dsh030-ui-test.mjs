// tools/dsh030-ui-test.mjs —— DSH 0.3.0-rc.2 UI 回归判据
//
// 覆盖范围（lib/client.js）：
//   A 组：右栏展开/切会话跳屏修复（position: absolute 保留 / overflow: clip / live panel 选择）
//   B 组：DSH 0.3.0-rc.2 弹层/菜单/HoverCard/SessionPanel/子智能体树适配（单层底+单层模糊+无壁纸门控）
//   C 组：Tooltip 文字色（--dsw-alias-label-primary）+ 单层模糊（::before 压制特异性）
//   D 组：悬浮模式连续圆角吸顶标题卡（插件/插件市场/自动化任务，float 门控 + 无壁纸门控）
//   M 组：隔离副本变异自证（R1/R2，期望红集 == 实际红集）
// 复现: node tools/dsh030-ui-test.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '..');
const CLIENT_PATH = path.join(ROOT, 'lib', 'client.js');
const CLIENT = fs.readFileSync(CLIENT_PATH, 'utf8');
let pass = 0, fail = 0;
const ok = (n, cond, d) => {
  if (cond) { pass++; console.log('  ✓ ' + n + (d ? '  [' + d + ']' : '')); }
  else { fail++; console.log('  ✗ ' + n + (d ? '  → ' + d : '')); }
};
const { loadPlugin } = await import('./_stub.mjs');
const CLEAR = ['__mpwClientLoaded', '__mpwRegistered', '__mpwGlobalWired', '__mpwThumbSched',
  '__mpwInlineWatcher', '__mpwStyleWatch', '__mpwBuildCss', '__mpwAppliedOnce', '__mpwBsTabState', '__mpwBsScanKick', '__mpwBsScanMore'];
const reset = () => { for (const k of CLEAR) { try { delete globalThis[k]; } catch {} } };
function cssOf(clientPath, patch) {
  reset();
  loadPlugin({ quiet: true, clientPath, settings: Object.assign({ enabled: true }, patch || {}) });
  return String(globalThis.__mpwBuildCss ? globalThis.__mpwBuildCss(patch || {}) : '') || '';
}

function evalChecks(clientPath) {
  const src = fs.readFileSync(clientPath, 'utf8');
  const cssOn = cssOf(clientPath, { image: 'data:image/png;base64,AAA', float: true });
  const cssNoWall = cssOf(clientPath, { image: '', float: true });
  const cssNoFloat = cssOf(clientPath, { image: 'data:image/png;base64,AAA', float: false });

  const rsShared = /html body\[data-mpw-rsblur="on"\] \[data-mpw-rs-surface\],[\s\S]*?\[data-sidebar-right-panel="push"\]\[data-sidebar-right-open="true"\]\s*\{([^}]*)\}/.exec(cssOn);
  const rsNonPanelPos = /html body\[data-mpw-rsblur="on"\] \[data-mpw-rs-surface\]:not\(\[data-sidebar-right-panel\]\)\s*\{([^}]*)\}/.exec(cssOn);

  const a1 = !!(rsShared && !/position\s*:\s*relative/.test(rsShared[1]) && rsNonPanelPos && /position\s*:\s*relative/.test(rsNonPanelPos[1]));
  const a2 = /\[data-sidebar-right-panel="push"\]\s*\{[^}]*overflow:\s*clip !important/.test(cssOn);
  const a3 = /const panels = document\.querySelectorAll\('\[data-sidebar-right-panel\]'\);[\s\S]*?mpwRightbarOpenIsLive\(panels\[i\]\)/.test(src);

  const b1 = /html body :is\(\[data-menu-material\], \[data-trigger-menu\], \[class\*="_62tZbq_surface"\]\) \[class\*="_62tZbq_material"\],\s*\n\s*html body :is\(\[data-menu-material\], \[data-trigger-menu\], \[class\*="_62tZbq_surface"\]\) \[class\*="_62tZbq_material"\]\[aria-hidden="true"\]\s*\{\s*background-color:\s*transparent !important;\s*-webkit-backdrop-filter:\s*none !important;\s*backdrop-filter:\s*none !important;/s.test(cssOn);
  const b2 = cssOn.includes('[class*="_62tZbq_surface"]::before')
    && cssOn.includes('[class*="hRNjzW_list"]::before')
    && cssOn.includes('[class*="hRNjzW_submenu"]::before')
    && cssOn.includes('[class*="l8Yn8G_menuBody"]::before')
    && cssOn.includes(':not([class*="_62tZbq_surface"])::before');
  const b3 = cssOn.includes('[class*="kxABTG_copyable"]')
    && cssOn.includes('[class*="kxABTG_card"]')
    && cssOn.includes('[class*="kxABTG_preview"]')
    && cssOn.includes('[class*="kxABTG_card"]:not([class*="kxABTG_surfaceTheme"]):not([class*="kxABTG_preview"]) *')
    && !cssNoWall.includes('kxABTG_copyable');
  const b4 = /html body \[class\*="l8Yn8G_menu"\]:not\(\[class\*="l8Yn8G_menuBody"\]\)::before\s*\{[^}]*var\(--mpw-pop-surface\)[^}]*var\(--mpw-pop-blur\)/s.test(cssOn)
    && /html body \[class\*="l8Yn8G_menuBody"\]\s*\{\s*background-color:\s*transparent !important;/s.test(cssOn)
    && !/html body \[class\*="l8Yn8G_menu"\]:not\(\[class\*="l8Yn8G_menuBody"\]\)::before\s*\{[^}]*var\(--mpw-pop-surface\)/s.test(cssNoWall);
  const floatPanelAtoms = ['[data-session-panel]', 'X_2TxG_registry', 'k-1LKG_overlay', 'k-1LKG_settings',
    'ovHEHG_panel', 'JqwYuG_panel', 'mna1RW_warningPopover', 'nO21kq_statusFloat', 'UDZgeq_panel', 'siGWGW_panel'];
  const b5 = floatPanelAtoms.every((a) => cssOn.includes(a) && !cssNoWall.includes(a));
  const b6 = src.includes('cls.indexOf("_62tZbq_material") < 0')
    && src.includes("p.matches('[class*=\"_62tZbq_surface\"]')")
    && src.includes("document.querySelectorAll('[class*=\"l8Yn8G_menu\"]')");
  /* 判据演进留痕（R19）：
     原断言：B7/M6 匹配 [class*="sponsorPop"]。
     新断言：收敛为 [class$="_sponsorPop"] 并禁止残留 [class*="sponsorPop"]。
     为什么：子串匹配误伤标题/条目子节点导致白底矩形；后缀匹配只给浮层外壳补玻璃。 */
  const b7 = /html body \[data-dsh-market-root\] \[class\$="_sponsorPop"\]\s*\{[^}]*var\(--mpw-pop-surface\)[^}]*var\(--mpw-pop-blur\)/s.test(cssOn)
    && /html body\[data-ds-dark-theme\] \[data-dsh-market-root\] \[class\$="_sponsorPop"\]\s*\{[^}]*var\(--mpw-pop-surface-dark\)/s.test(cssOn)
    && !cssOn.includes('[class*="sponsorPop"]')
    && !cssNoWall.includes('sponsorPop');

  const c1 = /html body \[class\*="_bubble_"\],\s*\n\s*html body \[class\*="GmDIwq_bubble"\]\s*\{[^}]*var\(--mpw-pop-surface\)[^}]*var\(--dsw-alias-label-primary/s.test(cssOn)
    && cssOn.includes('[class*="GmDIwq_bubble"] [class*="_key"]')
    && !cssNoWall.includes('GmDIwq_bubble');
  const c2 = /html body \[role="tooltip"\]:not\(\[class\*="_bubble_"\]\)\s*\{[^}]*color:\s*var\(--dsw-alias-label-primary/s.test(cssOn)
    && /html body\[data-ds-dark-theme\] \[role="tooltip"\]:not\(\[class\*="_bubble_"\]\)\s*\{[^}]*color:\s*var\(--dsw-alias-label-primary/s.test(cssOn)
    && cssOn.includes('html body [role="tooltip"]:not([class*="_bubble_"]) * { color: inherit !important; }');
  const c3 = cssOn.includes('html body [role="tooltip"]:not([data-mpw-pop-untrunc])::before')
    && cssOn.includes('html body [class*="GmDIwq_bubble"]::before');

  const supIdx = cssOn.indexOf('@supports (corner-shape: superellipse(1.5))');
  let supBlock = '';
  if (supIdx >= 0) {
    const b0 = cssOn.indexOf('{', supIdx);
    let depth = 1, j = b0 + 1;
    while (j < cssOn.length && depth > 0) { if (cssOn[j] === '{') depth++; else if (cssOn[j] === '}') depth--; j++; }
    supBlock = cssOn.slice(supIdx, j);
  }
  const d1 = supBlock.includes('[data-plugin-panel] [data-plugin-bar][data-natural]::before')
    && supBlock.includes('[data-dsh-market-root]:not([data-dsh-market-plugins-tab="true"]) > [class$="_head"]')
    && supBlock.includes('[data-dsh-market-root]:not([data-dsh-market-plugins-tab="true"]) [class*="stickyHead"]')
    && supBlock.includes('[data-testid="task-manager-page"] [class*="pageHeading"]')
    && supBlock.includes('[data-plugin$="dsh-im"] [class*="dim-pluginPage"] [class*="dim-title"]');
  const d2 = /html body\[data-mpw-float\] \[data-plugin-panel\] \[data-plugin-bar\]\[data-natural\]::before,[\s\S]*?backdrop-filter:\s*blur\(var\(--mpw-hdr-blur, 24px\)\) !important;/.test(cssOn)
    && !cssNoWall.includes('backdrop-filter: blur(var(--mpw-hdr-blur, 24px)) !important;\n  }');
  const d3 = /html body\[data-mpw-float\] \[data-plugin-panel\] \[data-plugin-bar\]\[data-natural\]\s*\{[^}]*top:\s*10px !important;/s.test(cssOn)
    && /html body\[data-mpw-float\] \[data-dsh-market-root\]:not\(\[data-dsh-market-plugins-tab="true"\]\) \[class\*="stickyHead"\]\s*\{[^}]*top:\s*10px !important;/s.test(cssOn)
    && /html body\[data-mpw-float\] \[data-testid="task-manager-page"\] \[class\*="pageHeading"\]\s*\{[^}]*position:\s*sticky !important;[^}]*top:\s*10px !important;/s.test(cssOn);
  const d4 = !cssNoFloat.includes('[data-plugin-bar][data-natural][data-compact]::after')
    && !cssNoFloat.includes('html body[data-mpw-float] [data-testid="task-manager-page"] [class*="pageHeading"] {\n\tposition: sticky !important;');
  const d5 = /html body\[data-mpw-float\] \[data-plugin\$="dsh-im"\] \[class\*="dim-pluginPage"\] \[class\*="dim-title"\]\s*\{[^}]*position:\s*sticky !important;[^}]*top:\s*10px !important;[^}]*padding:\s*12px 20px !important;/s.test(cssOn)
    && cssOn.includes('[data-plugin$="dsh-im"] [class*="dim-pluginPage"] [class*="dim-title"]::before')
    && !cssNoFloat.includes('[data-plugin$="dsh-im"] [class*="dim-pluginPage"] [class*="dim-title"] {')
    && (src.match(/\[data-plugin="@xmanrui\/dsh-im"\], \.dim-page/g) || []).length === 3;
  const e1 = cssOn.includes('--mpw-corner-shape: superellipse(1.5);')
    && /\.mpw_switch, \.mpw_switch::after, \.mpw_switch\.mpw_new, \.mpw_switch\.mpw_new::after,\s*\.mpw_presetChip, \.mpw_presetSwatch, \.mpw_presetX,[\s\S]*?corner-shape:\s*round;/s.test(supBlock)
    && !(/corner-shape:\s*var\(--mpw-corner-shape\)/.test(supBlock) && /\.mpw_presetChip,[^}]*corner-shape:\s*var\(--mpw-corner-shape\)/s.test(supBlock))
    && src.includes('border-radius:50%;corner-shape:round;');

  const f1 = /const useMpwListScroll = \(ref, key, active, opts\) => \{/.test(src)
    && /overscrollBehavior:\s*"contain"/.test(src)
    && /if \(opts && opts\.chain\) out\.overscrollBehavior = "auto";/.test(src)
    && src.includes('useMpwListScroll(wallGridRef, "lib", !!libOpen && !!(wallList && wallList.length), { chain: true })')
    && src.includes('useMpwListScroll(wallGridSteamRef, "steam", !!libOpen && !!(libWalls && libWalls.length), { chain: true })')
    && src.includes('useMpwListScroll(scanGridRef, "scan", true, { chain: true })')
    && /\.mpw_props\.mpw_wallGrid\s*\{[^}]*overscroll-behavior:\s*auto;/.test(cssOn)
    && /\[data-mpw-scan-grid\]\.mpw_scanGrid\s*\{[^}]*overscroll-behavior:\s*auto !important;/s.test(cssOn);
  const f2 = /\[data-mpw-scan-grid\] > \.mpw_scanCell > \.mpw_scanThumb > \* \{\s*position:\s*absolute !important;\s*inset:\s*0 !important;/s.test(cssOn)
    && !/\[data-mpw-scan-grid\] > \.mpw_scanCell > \.mpw_scanThumb > \* \{\s*position:\s*static !important;/s.test(cssOn)
    && cssOn.includes('[data-mpw-scan-grid] > .mpw_scanCell > .mpw_scanThumb :is(img, video):not([data-mpw-thumb-state="media"])')
    && cssOn.includes('[data-mpw-bs-scan] .mpw_scanSelThumb [data-mpw-thumb-failed="1"]')
    && /dirOk = !!\(dirRef && dirRef\.id && !\/\\\.\(mpkg\|pkg\|mp4\|webm\|mkv\|mov\|m4v\|gif\|png\|jpe\?g\|webp\|bmp\|avif\)\$\/i\.test\(dirRef\.id\)\);/.test(src);
  const f3 = src.includes('const d = (await mpwHostJsonRetryDir("/custom-mpkg?" + fq)) || {};')
    && src.includes('const d = (await mpwHostJsonRetryDir("/custom-mpkg?folder=" + encodeURIComponent(w.name) + "&file=scene.pkg")) || {};')
    && /info: \{ title: info \? info\.title : "", properties: info \? info\.properties : \[\] \},\s*slot: null,\s*webUrl: null,\s*sceneKey: null/.test(src)
    && (src.match(/placeholder: String\(w\.type \|\| ""\), sched: true/g) || []).length >= 2
    && src.includes('placeholder: String(wp.type || ""), sched: true');
  const f4 = /\.mpw_tabBody > \.mpw_tabRow > :not\(\[data-mpw-tabactive\]\)\s*\{[^}]*height:\s*0 !important;[^}]*overflow:\s*hidden !important;/s.test(cssOn)
    && !src.includes('body.style.height = h + "px"')
    && /\[data-sidebar-right-panel\] \[data-dockkit-strip\]\s*\{\s*margin:\s*0 !important;\s*border-radius:\s*0 !important;\s*border:\s*none !important;\s*box-shadow:\s*none !important;/s.test(cssOn)
    && /\[data-sidebar-right-panel="push"\]\s*\{\s*box-sizing:\s*border-box !important;/s.test(cssOn)
    && src.includes('padding: "12px 12px 32px"');
  const unifyShared = /html body\[data-mpw-unify\] \[data-mpw-rs-surface\],[\s\S]*?\[data-sidebar-right-panel="push"\]\[data-sidebar-right-open="true"\]\s*\{([^}]*)\}/.exec(cssOn);
  const f5 = !!(unifyShared && !/position\s*:\s*relative/.test(unifyShared[1]))
    && cssOn.includes('html body[data-mpw-unify] [data-mpw-rs-surface]:not([data-sidebar-right-panel])')
    && cssOn.includes('html body:not([data-mpw-rsblur="off"]) [data-sidebar-right-panel="push"] [class*="_tabHost"]')
    && cssOn.includes('html body[data-mpw-unify] [data-sidebar-right-panel="push"] [class*="_emptyTabHost"]')
    && cssOn.includes('html body [data-sidebar-right-panel="push"]:not(:has([data-dockkit-float]))')
    && cssOn.includes('html body [data-sidebar-right-panel="push"][data-sidebar-right-opening]:not(:has([data-dockkit-float]))')
    && src.includes('document.querySelector(".pI_x6G_frame[data-animating]")');
  const f6 = /html body \[data-dsh-native-tab-host\] \[class\*="editorTreeSearch"\] \[class\*="editorSearchInput"\]\s*\{\s*min-height:\s*0 !important;\s*height:\s*28px !important;\s*box-sizing:\s*border-box !important;/s.test(cssOn)
    && /html body \[data-dsh-native-tab-host\] \[class\*="editorTreeSearch"\] \[class\*="editorSearchInput"\]/.test(cssNoWall);
  const f7 = /"--dsw-alias-interactive-bg-hover":\s*\{\s*light:\s*toAlpha\("--dsw-static-neutral-bluish-950",\s*0\.09\),\s*dark:\s*toAlpha\("--dsw-static-neutral-bluish-00",\s*0\.12\)/s.test(src)
    && /@media \(any-hover: hover\)[\s\S]*?\[role="menuitemcheckbox"\][\s\S]*?\[class\*="hRNjzW_item"\][\s\S]*?\[class\$="_sponsorPopItem"\]:hover/.test(cssOn)
    && !cssNoWall.includes('any-hover: hover');
  const f8 = /html body \.pI_x6G_frame\s*\{\s*overflow:\s*clip !important;\s*\}/s.test(cssOn)
    && !/html body \.pI_x6G_frame\s*\{\s*overflow:\s*clip !important;\s*\}/s.test(cssNoWall)
    && src.includes('if (frameEl && frameEl.scrollLeft) { try { frameEl.scrollLeft = 0; } catch (e) {} }');

  return {
    A1: a1, A2: a2, A3: a3,
    B1: b1, B2: b2, B3: b3, B4: b4, B5: b5, B6: b6, B7: b7,
    C1: c1, C2: c2, C3: c3,
    D1: d1, D2: d2, D3: d3, D4: d4, D5: d5,
    E1: e1,
    F1: f1, F2: f2, F3: f3, F4: f4, F5: f5, F6: f6, F7: f7, F8: f8,
  };
}

console.log('== A–D. DSH 0.3.0-rc.2 UI 回归断言 ==');
const base = evalChecks(CLIENT_PATH);
const LABELS = {
  A1: 'A1 右栏 panel 保留 host position: absolute，non-panel rs-surface 维持 relative',
  A2: 'A2 右栏 panel 使用 overflow: clip !important 阻止 alignChip scrollIntoView 拉偏',
  A3: 'A3 pointerdown 监听优先选中 mpwRightbarOpenIsLive 的活动面板',
  B1: 'B1 _62tZbq_material 透明化并禁用模糊（亮暗双档）',
  B2: 'B2 _62tZbq_surface / hRNjzW_list / hRNjzW_submenu / l8Yn8G_menuBody ::before 去模糊且被 popSurfaceSel 排除',
  B3: 'B3 kxABTG HoverCard 统一预览玻璃且 surfaceTheme/preview 保留子色，无壁纸不输出',
  B4: 'B4 l8Yn8G_menu 单层 ::before 玻璃且 l8Yn8G_menuBody 透明，无壁纸不输出',
  B5: 'B5 [data-session-panel] 及 9 个新浮层有壁纸补玻璃、无壁纸不输出',
  B6: 'B6 JS 辅助函数同步识别 _62tZbq_material / _62tZbq_surface / l8Yn8G_menu',
  B7: 'B7 插件市场 _sponsorPop 外壳有壁纸补弹层玻璃（亮暗双档、无子串误伤）、无壁纸不输出',
  C1: 'C1 GmDIwq_bubble 使用 --dsw-alias-label-primary 文字色、_key 徽标底与弹层玻璃',
  C2: 'C2 非 bubble [role="tooltip"] 亮暗均设 --dsw-alias-label-primary 并继承子色',
  C3: 'C3 [role="tooltip"]:not([data-mpw-pop-untrunc])::before 与 GmDIwq_bubble::before 压制双层模糊',
  D1: 'D1 5 个悬浮标题卡选择器进入 @supports (corner-shape: superellipse(1.5))',
  D2: 'D2 有壁纸时 5 个悬浮标题卡通过 ::before 提供磨砂（无壁纸不输出）',
  D3: 'D3 float 开启时插件/插件市场/自动化任务标题卡均吸附在 top: 10px',
  D4: 'D4 float 关闭时不输出悬浮吸顶标题卡规则',
  D5: 'D5 IM 机器人独立页标题栏排除 wide 桥并绘制吸顶圆角磨砂卡片',
  E1: 'E1 --mpw-corner-shape 对齐 superellipse(1.5) 且胶囊开关/正圆控件显式 corner-shape: round',
  F1: 'F1 本地壁纸目录/Steam/扫描网格支持 overscroll-behavior: auto 链式滚动',
  F2: 'F2 扫描网格缩略图媒体 absolute 叠放、非活跃媒体隐藏、dirOk 排除独立视频/图片文件',
  F3: 'F3 自定义 mpkg/scene 走 mpwHostJsonRetryDir、handleVideoTexes 清残留键、背景来源列表启用 sched',
  F4: 'F4 非激活 tab 零高防裁切、清内联高度锁、重置嵌套 dockkit-strip、push box-sizing、底留白 32px',
  F5: 'F5 unifyTakeover 移除右栏 position: relative、首帧 _tabHost 透明、右栏位移同步且动画期间推迟重活',
  F6: 'F6 文件页搜索框在 coarse 指针下收束 min-height: 0 与 height: 28px',
  F7: 'F7 interactive-bg-hover 改用轻度对比纱且 @media (any-hover: hover) 覆盖菜单与赞助项悬停',
  F8: 'F8 .pI_x6G_frame 使用 overflow: clip 防止右栏离屏位移引发 frame.scrollLeft 左移',
};
for (const [k, label] of Object.entries(LABELS)) ok(label, base[k], '');

console.log('== M. 变异自证（隔离副本；期望红集 == 实际红集）==');
const mutant = (id, from, to, expect) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mpw-dsh030-'));
  const anchorCount = CLIENT.split(from).length - 1;
  if (anchorCount !== 1) { console.log(`  ✗ ${id} 变异锚点必须唯一（R2）：实际出现 ${anchorCount} 次`); fail++; return; }
  const mut = CLIENT.replace(from, to);
  if (mut === CLIENT) { console.log(`  ✗ ${id} 变异锚点缺失（R2）`); fail++; return; }
  const p = path.join(dir, 'client.js');
  fs.writeFileSync(p, mut);
  let actual;
  try {
    const res = evalChecks(p);
    actual = Object.entries(res).filter(([, v]) => !v).map(([k]) => k).sort();
  } catch (e) {
    actual = ['THROW:' + String(e && e.message || e).slice(0, 60)];
  }
  const expSorted = [...expect].sort();
  const okSet = JSON.stringify(expSorted) === JSON.stringify(actual);
  if (okSet) { pass++; console.log(`  ✓ MUTANT-RED-OK ${id}  期望=${JSON.stringify(expSorted)} 实际=${JSON.stringify(actual)}`); }
  else { fail++; console.log(`  ✗ MUTANT-MISMATCH ${id}  期望=${JSON.stringify(expSorted)} 实际=${JSON.stringify(actual)}`); }
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}
};

mutant('M1 共享右栏规则恢复 position: relative',
  'html body:not([data-mpw-rsblur="off"]) [data-sidebar-right-panel="push"][data-sidebar-right-open="true"] {\n\t-webkit-backdrop-filter: none !important;',
  'html body:not([data-mpw-rsblur="off"]) [data-sidebar-right-panel="push"][data-sidebar-right-open="true"] {\n\tposition: relative;\n\t-webkit-backdrop-filter: none !important;',
  ['A1']);
mutant('M2 右栏 panel 恢复 overflow: hidden !important',
  '禁止再走 sticky 路线。 */\n\toverflow: clip !important;',
  '禁止再走 sticky 路线。 */\n\toverflow: hidden !important;',
  ['A2']);
mutant('M3 _62tZbq_material 恢复刷底（双层白回归）',
  'html body :is([data-menu-material], [data-trigger-menu], [class*="_62tZbq_surface"]) [class*="_62tZbq_material"][aria-hidden="true"] {\n    background-color: transparent !important;\n    -webkit-backdrop-filter: none !important;\n    backdrop-filter: none !important;\n  }',
  'html body :is([data-menu-material], [data-trigger-menu], [class*="_62tZbq_surface"]) [class*="_62tZbq_material"][aria-hidden="true"] {\n    background-color: var(--mpw-pop-surface) !important;\n    -webkit-backdrop-filter: none !important;\n    backdrop-filter: none !important;\n  }',
  ['B1']);
mutant('M4 移除 GmDIwq_bubble 表面规则',
  'html body [class*="_bubble_"],\n  html body [class*="GmDIwq_bubble"] {',
  'html body [class*="_bubble_"] {',
  ['C1']);
mutant('M5 移除自动化任务页 pageHeading 吸顶声明',
  'html body[data-mpw-float] [data-testid="task-manager-page"] [class*="pageHeading"] {\n\tposition: sticky !important;\n\ttop: 10px !important;\n\tz-index: 5 !important;\n\tpadding: 10px 20px !important;\n}',
  'html body[data-mpw-float] [data-testid="task-manager-page"] [class*="pageHeading"] {\n\ttop: 10px !important;\n\tz-index: 5 !important;\n\tpadding: 10px 20px !important;\n}',
  ['D3']);
mutant('M6 移除 _sponsorPop 亮色玻璃规则',
  'html body [class*="siGWGW_panel"],\n  html body [data-dsh-market-root] [class$="_sponsorPop"] {',
  'html body [class*="siGWGW_panel"] {',
  ['B7']);
mutant('M7 移除 mpwPluginChromeHeader 的 IM 机器人排除',
  'if (el.closest && el.closest(\'[data-plugin-panel], [data-plugin-bar], [data-natural], [data-plugin="@xmanrui/dsh-im"], .dim-page\')) { mark(); return true; }',
  'if (el.closest && el.closest(\'[data-plugin-panel], [data-plugin-bar], [data-natural]\')) { mark(); return true; }',
  ['D5']);
mutant('M8 --mpw-corner-shape 退回 superellipse(4)',
  '\t--mpw-corner-shape: superellipse(1.5);',
  '\t--mpw-corner-shape: superellipse(4);',
  ['E1']);
mutant('M9 wallGrid 退回无 auto 链式滚动',
  '.mpw_props.mpw_wallGrid { display: grid !important; grid-template-columns: 1fr 1fr; gap: 8px; align-items: start; overscroll-behavior: auto; }',
  '.mpw_props.mpw_wallGrid { display: grid !important; grid-template-columns: 1fr 1fr; gap: 8px; align-items: start; }',
  ['F1']);
mutant('M10 scanThumb 媒体退回 position: static',
  'html body [data-mpw-scan-grid] > .mpw_scanCell > .mpw_scanThumb > * {\n  position: absolute !important; inset: 0 !important;',
  'html body [data-mpw-scan-grid] > .mpw_scanCell > .mpw_scanThumb > * {\n  position: static !important;',
  ['F2']);
mutant('M11 handleVideoTexes 不清残留 webUrl/sceneKey',
  'slot: null,\n\t\t\t\t\twebUrl: null,\n\t\t\t\t\tsceneKey: null',
  'slot: null',
  ['F3']);
mutant('M12 移除非激活 tab 零高折叠规则',
  '.mpw_tabBody > .mpw_tabRow > :not([data-mpw-tabactive]) {\n\theight: 0 !important;',
  '.mpw_tabBody > .mpw_tabRow > :not([data-mpw-tabactive]) {\n\theight: auto !important;',
  ['F4']);
mutant('M13 unifyTakeover 右栏规则恢复 position: relative',
  'html body[data-mpw-unify] [data-sidebar-right-panel="push"][data-sidebar-right-open="true"] {\n\t/* ①(#Bug2/3 同家族 2026-11-03) 磨砂迁 ::before（右栏家族同一范式） */',
  'html body[data-mpw-unify] [data-sidebar-right-panel="push"][data-sidebar-right-open="true"] {\n\tposition: relative;\n\t/* ①(#Bug2/3 同家族 2026-11-03) 磨砂迁 ::before（右栏家族同一范式） */',
  ['F5']);
mutant('M14 移除文件搜索框 min-height 收束',
  'html body [data-dsh-native-tab-host] [class*="editorTreeSearch"] [class*="editorSearchInput"] {\n    min-height: 0 !important;',
  'html body [data-dsh-native-tab-host] [class*="editorTreeSearch"] [class*="editorSearchInput"] {\n    min-height: 44px !important;',
  ['F6']);
mutant('M15 interactive-bg-hover 退回 92% 纯白',
  'light: toAlpha("--dsw-static-neutral-bluish-950", 0.09),\n\t\t\t\t\tdark: toAlpha("--dsw-static-neutral-bluish-00", 0.12)',
  'light: toAlpha("--dsw-static-neutral-bluish-00", 0.92),\n\t\t\t\t\tdark: toAlpha("--dsw-static-neutral-bluish-850", 0.88)',
  ['F7']);
mutant('M16 .pI_x6G_frame 退回 overflow: hidden',
  'html body .pI_x6G_frame {\n\toverflow: clip !important;\n}',
  'html body .pI_x6G_frame {\n\toverflow: hidden !important;\n}',
  ['F8']);

console.log(`===== ${pass} 通过 / ${fail} 失败 =====`);
process.exit(fail ? 1 : 0);
