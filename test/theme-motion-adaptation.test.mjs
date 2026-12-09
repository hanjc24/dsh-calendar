import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mountEnv, PKG, SOURCE, ROOT_URL } from './helpers/calendar-workbench.mjs';

test('DSH >=0.2.2-rc.3 manifest, window clearances, drag exclusion, and dsh-updates footer are intact', async () => {
  assert.equal(PKG.engines?.dsh, '>=0.2.2-rc.3');
  assert.deepEqual(PKG.dsh?.client?.inject, [
    '@deepseek-ai/dsh-client-ui-settings',
    '@deepseek-ai/dsh-client-ui-layout',
    '@deepseek-ai/dsh-client-ui-sidebar',
  ]);
  assert.match(SOURCE, /data-plugin-update-footer|__StardustPluginUpdatesFooter/);
  const { probe, win } = await mountEnv();
  try {
    assert.match(probe.CSS, /--dsh-frame-top-clearance/);
    assert.match(probe.CSS, /--dsh-frame-leading-clearance/);
    assert.match(probe.CSS, /\[data-window-drag-exclude\]\{-webkit-app-region:no-drag\}/);
  } finally {
    win.close();
  }
});

test('native style defers surfaces, colors and fonts to the host theme', async () => {
  assert.doesNotMatch(SOURCE, /#090a0f|#0b0d13|#10121a|#121211|#151517/i);
  const { probe, win } = await mountEnv({ darkHost: true });
  try {
    for (const layout of ['native', 'floating', 'spotlight', 'cards']) {
      assert.deepEqual(probe.calendarAppearance(layout, 'default', 'dark', 'harness'), {}, `layout ${layout} must not inline host surface tokens`);
      assert.deepEqual(probe.calendarAppearance(layout, 'default', 'light', 'harness'), {}, `layout ${layout} must not inline light surface tokens`);
    }
    const palette = probe.calendarAppearance('native', 'aurora', 'dark', 'harness');
    assert.equal(palette['--dsw-alias-accent'], '#a78bfa');
    assert.equal(palette['--dsw-alias-link'], '#a78bfa');
    assert.equal(palette['--dsw-alias-state-business-primary'], '#a78bfa');
    assert.equal(palette['--dsw-alias-bg-base'], undefined, 'native must leave surfaces to the host');
    assert.equal(palette['--dsw-alias-label-primary'], undefined, 'native must leave text to the host');
    assert.ok(probe.CSS.includes('[data-dsh-style="harness"]{--dsh-font-body:var(--dsw-font-family)'), 'native fonts follow the host');
  } finally {
    win.close();
  }
});

test('opt-in presets derive dark surfaces from the host and use dark palette accents', async () => {
  const { probe, win } = await mountEnv();
  try {
    assert.match(probe.CSS, /body\[data-ds-dark-theme\]/, 'dark mode is keyed off the DSH body attribute');
    assert.match(probe.CSS, /--dsh-host-bg-base/, 'host dark tokens are captured before presets override them');
    assert.match(probe.CSS, /color-scheme:dark/, 'presets switch to a dark color scheme');

    const dark = probe.calendarAppearance('native', 'aurora', 'dark', 'pixel8bit');
    assert.equal(dark['--dsw-alias-accent'], '#a78bfa', 'dark event palette uses its dark accent');
    assert.equal(dark['--dsw-alias-state-business-primary'], '#a78bfa');
    const light = probe.calendarAppearance('native', 'aurora', 'light', 'pixel8bit');
    assert.equal(light['--dsw-alias-accent'], '#7c3aed', 'light event palette keeps its light accent');
  } finally {
    win.close();
  }

  const darkEnv = await mountEnv({ darkHost: true });
  try {
    darkEnv.win.localStorage.setItem('dsh-stardust:ui-style', 'pixel8bit');
    darkEnv.win.localStorage.setItem('dsh-calendar:palette', 'aurora');
    const { container, unmount } = await darkEnv.render(darkEnv.react.createElement(darkEnv.probe.CalendarPanel, { workbench: true }));
    try {
      const root = container.querySelector('.dshc-root');
      assert.equal(root.getAttribute('data-dsh-style'), 'pixel8bit');
      assert.equal(root.style.getPropertyValue('--dsw-alias-accent'), '#a78bfa', 'non-harness styles follow DSH dark mode');
    } finally {
      await unmount();
    }
  } finally {
    darkEnv.win.close();
  }
});

test('appearance lives in Settings; style, font, layout and palette update the workbench live', async () => {
  const { win, react, probe, render } = await mountEnv({ withHostModal: true });
  const App = () => react.createElement(react.Fragment, null,
    react.createElement(probe.CalendarPanel, { workbench: true }),
    react.createElement(probe.CalendarSettingsSection, { close() {} }),
  );
  const { container, unmount } = await render(react.createElement(App));
  try {
    const rootSection = container.querySelector('.dshc-root');
    const settingsSection = container.querySelector('section[aria-label="日历"]');
    assert.ok(rootSection, 'workbench renders');
    assert.ok(settingsSection, 'settings page renders');
    assert.equal(rootSection.getAttribute('data-dsh-style'), 'harness');
    assert.equal(rootSection.getAttribute('data-dsh-font'), 'auto');
    assert.equal(rootSection.getAttribute('data-calendar-layout'), 'native', 'fresh calendar defaults to DSH native');
    assert.equal(rootSection.style.getPropertyValue('--dsw-alias-bg-base'), '');
    assert.equal(rootSection.querySelector('.dsh-style-trigger'), null, 'style switcher must leave the workbench');
    assert.equal(rootSection.querySelector('.dsh-font-trigger'), null, 'font switcher must leave the workbench');
    assert.equal(rootSection.querySelector('[aria-label="布局"]'), null, 'layout picker must leave the workbench');
    assert.equal(rootSection.querySelector('[aria-label="日历配色"]'), null, 'palette picker must leave the workbench');

    assert.deepEqual(
      Array.from(probe.DSH_STYLES, item => item.id),
      ['harness', 'cream', 'claude', 'pixel8bit', 'mint', 'glass', 'eink', 'blueprint', 'risograph', 'win98', 'songhui', 'frutiger', 'gazette'],
    );
    assert.equal(probe.DSH_DEFAULT_FONT, 'auto');
    assert.deepEqual(
      Array.from(probe.DSH_FONTS, item => item.id),
      ['arcade', 'auto', 'songkai', 'fangsong', 'poster', 'retro98', 'serif', 'modern'],
    );
    assert.ok(probe.CSS.toLowerCase().includes('#f6f3ec'), 'gazette newsprint surface present in CSS');

    const appearanceSummary = [...settingsSection.querySelectorAll('summary')].find(el => /界面风格|Appearance/.test(el.textContent || ''));
    assert.ok(appearanceSummary, 'settings exposes a collapsible appearance section');
    await react.act(async () => { appearanceSummary.click(); });

    const pixelOption = [...settingsSection.querySelectorAll('button')].find(el => /8-Bit/.test(el.textContent || ''));
    assert.ok(pixelOption, 'settings exposes the 8-Bit style option');
    await react.act(async () => { pixelOption.click(); });
    assert.equal(win.localStorage.getItem('dsh-stardust:ui-style'), 'pixel8bit');
    assert.equal(rootSection.getAttribute('data-dsh-style'), 'pixel8bit', 'workbench follows the settings change live');
    assert.equal(rootSection.style.getPropertyValue('--dsw-alias-bg-base'), '');

    const fontSelect = settingsSection.querySelector('select#dsh-calendar-font');
    assert.ok(fontSelect, 'settings exposes the font pairing select');
    fontSelect.value = 'songkai';
    await react.act(async () => { fontSelect.dispatchEvent(new win.Event('change', { bubbles: true })); });
    assert.equal(win.localStorage.getItem('dsh-stardust:ui-font'), 'songkai');
    assert.equal(rootSection.getAttribute('data-dsh-font'), 'songkai');

    const bentoOption = [...settingsSection.querySelectorAll('button')].find(el => (el.textContent || '').trim() === 'Bento 卡片');
    assert.ok(bentoOption, 'settings exposes every layout option');
    await react.act(async () => { bentoOption.click(); });
    assert.equal(win.localStorage.getItem('dsh-calendar:layout'), 'cards');
    assert.equal(rootSection.getAttribute('data-calendar-layout'), 'bento');

    const auroraOption = [...settingsSection.querySelectorAll('button')].find(el => (el.textContent || '').includes('极光紫'));
    assert.ok(auroraOption, 'settings exposes every event palette');
    await react.act(async () => { auroraOption.click(); });
    assert.equal(win.localStorage.getItem('dsh-calendar:palette'), 'aurora');
    assert.equal(rootSection.style.getPropertyValue('--dsw-alias-state-business-primary'), '#7c3aed');
    assert.equal(rootSection.style.getPropertyValue('--dsw-alias-bg-base'), '');

    let newBtn = null;
    for (let i = 0; i < 30 && !newBtn; i++) {
      newBtn = [...container.querySelectorAll('button')].find(b => b.textContent.trim() === '新建日程' && !b.disabled);
      if (!newBtn) await react.act(async () => new Promise(r => setTimeout(r, 10)));
    }
    assert.ok(newBtn, 'New event button must become enabled');

    const zoneSelect = settingsSection.querySelector('select#dsh-calendar-timezone');
    assert.ok(zoneSelect, 'settings exposes the display timezone select');
    zoneSelect.value = 'America/New_York';
    await react.act(async () => { zoneSelect.dispatchEvent(new win.Event('change', { bubbles: true })); });
    assert.equal(win.localStorage.getItem('dsh-calendar:timezone'), 'America/New_York');
    assert.equal(rootSection.querySelector('.dsh-calendar_zone').textContent, 'America/New_York', 'topbar zone follows the setting');

    const weekTab = [...container.querySelectorAll('[role="tab"]')].find(tab => (tab.textContent || '').trim() === '周');
    assert.ok(weekTab, 'week tab is available');
    await react.act(async () => { weekTab.click(); });
    let hour8 = null;
    for (let i = 0; i < 30 && !hour8; i++) {
      hour8 = container.querySelector('[data-hour="8"]');
      if (!hour8) await react.act(async () => new Promise(r => setTimeout(r, 10)));
    }
    assert.ok(hour8, 'week view renders hour slots');
    assert.equal(hour8.getAttribute('tabindex'), '0', 'week view defaults to 08:00');
    await react.act(async () => { await new Promise(r => setTimeout(r, 20)); });
    assert.equal(container.querySelector('.dshc-week').scrollTop, 8 * 44, 'week view scrolls to 08:00 on open');
    const startSelect = settingsSection.querySelector('select#dsh-calendar-week-start');
    assert.ok(startSelect, 'settings exposes the week start hour select');
    startSelect.value = '10';
    await react.act(async () => { startSelect.dispatchEvent(new win.Event('change', { bubbles: true })); });
    assert.equal(win.localStorage.getItem('dsh-calendar:week-start-hour'), '10');
    let hour10 = null;
    for (let i = 0; i < 30 && !hour10; i++) {
      hour10 = container.querySelector('[data-hour="10"]');
      if (!hour10) await react.act(async () => new Promise(r => setTimeout(r, 10)));
    }
    assert.equal(hour10.getAttribute('tabindex'), '0', 'week view follows the start hour live');
    assert.equal(container.querySelector('[data-hour="8"]').getAttribute('tabindex'), '-1');
    await react.act(async () => { await new Promise(r => setTimeout(r, 20)); });
    assert.equal(container.querySelector('.dshc-week').scrollTop, 10 * 44, 'week view rescrolls when the hour changes');

    const heightSelect = settingsSection.querySelector('select#dsh-calendar-week-height');
    assert.ok(heightSelect, 'settings exposes the week hour height select');
    heightSelect.value = '64';
    await react.act(async () => { heightSelect.dispatchEvent(new win.Event('change', { bubbles: true })); });
    assert.equal(win.localStorage.getItem('dsh-calendar:week-hour-height'), '64');
    const weekNode = container.querySelector('.dshc-week');
    assert.equal(weekNode.style.getPropertyValue('--dshc-hour-height'), '64px', 'week rows follow the configured height');
    await react.act(async () => { await new Promise(r => setTimeout(r, 20)); });
    assert.equal(weekNode.scrollTop, 10 * 64, 'week view rescrolls with the configured row height');

    const refreshSelect = settingsSection.querySelector('select#dsh-calendar-auto-refresh');
    assert.ok(refreshSelect, 'settings exposes the auto-refresh select');
    refreshSelect.value = '30';
    await react.act(async () => { refreshSelect.dispatchEvent(new win.Event('change', { bubbles: true })); });
    assert.equal(win.localStorage.getItem('dsh-calendar:auto-refresh-seconds'), '30');

    await react.act(async () => { newBtn.click(); });

    const portalDialog = win.document.body.querySelector('.host-portal-modal[role="dialog"]');
    assert.ok(portalDialog, 'Modal must portal to document.body');
    assert.equal(portalDialog.getAttribute('data-dsh-style'), 'pixel8bit');
    assert.equal(portalDialog.getAttribute('data-dsh-font'), 'songkai');
    assert.equal(portalDialog.hasAttribute('data-window-drag-exclude'), true);

    const reset = [...settingsSection.querySelectorAll('button')].find(el => /恢复默认/.test(el.textContent || ''));
    assert.ok(reset, 'settings offers a reset to DSH native');
    await react.act(async () => { reset.click(); });
    assert.equal(win.localStorage.getItem('dsh-stardust:ui-style'), 'harness');
    assert.equal(win.localStorage.getItem('dsh-stardust:ui-font'), 'auto');
    assert.equal(win.localStorage.getItem('dsh-calendar:layout'), 'native');
    assert.equal(win.localStorage.getItem('dsh-calendar:palette'), 'default');
    assert.equal(rootSection.getAttribute('data-dsh-style'), 'harness');
    assert.equal(rootSection.getAttribute('data-calendar-layout'), 'native');
    assert.equal(rootSection.style.getPropertyValue('--dsw-alias-accent'), '', 'default palette leaves accent to the host');
  } finally {
    await unmount();
  }
});

test('settings connection group reports status, copies the calendar ID and embeds the form', async () => {
  const { win, react, probe, render } = await mountEnv();
  const baseFetch = win.fetch;
  win.fetch = async (url, init) => {
    const body = init && init.body ? JSON.parse(String(init.body)) : {};
    if (body.action === 'connection') {
      return { ok: true, status: 200, json: async () => ({ ok: true, value: { configured: true, provider: 'google', calendarId: 'cal-123@group.calendar.google.com', settingsAvailable: true, hasClientSecret: true, hasRefreshToken: true } }) };
    }
    return baseFetch(url, init);
  };
  globalThis.fetch = win.fetch;
  let copied = '';
  Object.defineProperty(win.navigator, 'clipboard', { value: { async writeText(value) { copied = String(value); } }, configurable: true });
  try { Object.defineProperty(globalThis, 'navigator', { value: win.navigator, configurable: true }); } catch { /* ignore */ }
  const { container, unmount } = await render(react.createElement(probe.CalendarSettingsSection, { close() {} }));
  try {
    let summary = null;
    for (let i = 0; i < 40; i++) {
      summary = [...container.querySelectorAll('summary')].find(el => /日历连接|Calendar connection/.test(el.textContent || ''));
      if (summary && !/读取连接|Loading connection/.test(summary.textContent || '')) break;
      await react.act(async () => new Promise(resolve => setTimeout(resolve, 10)));
    }
    assert.ok(summary, 'settings renders the calendar connection disclosure');
    assert.match(summary.textContent || '', /Google · 已连接|Google · Connected/, 'summary shows a short provider/status line instead of the full ID');
    assert.doesNotMatch(summary.textContent || '', /cal-123/, 'summary must not dump the full calendar ID');
    const details = summary.parentElement;
    assert.equal(details.open, false, 'connection starts collapsed');
    const summaryCopy = summary.querySelector('button');
    assert.ok(summaryCopy, 'summary exposes a copy button for the calendar ID');
    await react.act(async () => { summaryCopy.click(); });
    assert.equal(copied, 'cal-123@group.calendar.google.com', 'summary copy uses the full calendar ID');
    assert.equal(details.open, false, 'copying must not expand the connection section');
    await react.act(async () => { summary.click(); });
    assert.equal(details.open, true, 'connection form expands');
    const fieldCopy = container.querySelector('input[id$="-calendarId"]').parentElement.querySelector('button');
    assert.ok(fieldCopy, 'the calendar ID field has its own copy button');
    await react.act(async () => { fieldCopy.click(); });
    assert.equal(copied, 'cal-123@group.calendar.google.com');
    assert.equal(details.open, true, 'field copy keeps the section open');
    assert.ok([...container.querySelectorAll('button')].some(button => /保存并启用|Save and enable/.test(button.textContent || '')), 'the embedded form has its save action');
  } finally {
    await unmount();
  }
});

test('workbench SVG micro-animation icons and reduced-motion rules stay intact', async () => {
  const { win, react, probe, render } = await mountEnv();
  await react.act(async () => {
    probe.writeDshStyle('mint', win);
    probe.writeDshFont('retro98', win);
  });
  const { container, unmount } = await render(react.createElement(probe.CalendarPanel, { workbench: true }));
  try {
    const root = container.querySelector('.dshc-root');
    assert.ok(root);
    assert.equal(root.getAttribute('data-dsh-style'), 'mint');
    assert.equal(root.getAttribute('data-dsh-font'), 'retro98');

    const icons = [...container.querySelectorAll('svg[data-dsh-icon]')].map(el => el.getAttribute('data-dsh-icon'));
    for (const expected of ['calendar', 'left', 'right', 'refresh']) {
      assert.ok(icons.includes(expected), `expected SVG icon with data-dsh-icon="${expected}", got ${icons.join(',')}`);
    }

    assert.match(probe.CSS, /steps\(2,\s*end\)/);
    assert.match(probe.CSS, /dsh-icon-wiggle/);
    assert.match(probe.CSS, /dsh-icon-pop/);
    assert.match(probe.CSS, /@starting-style/);
    assert.match(probe.CSS, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  } finally {
    await unmount();
  }
});

test('CoachmarkTour (? 引导), spotlight + directional arrow, inline prompt copy, modal auto-close, and >=0.2.2-rc.3 docs work end-to-end', async () => {
  const refZh = readFileSync(new URL('docs/REFERENCE.zh.md', ROOT_URL), 'utf8');
  const refEn = readFileSync(new URL('docs/REFERENCE.en.md', ROOT_URL), 'utf8');
  const workbenchDoc = readFileSync(new URL('docs/WORKBENCH.md', ROOT_URL), 'utf8');
  assert.doesNotMatch(refZh + '\n' + refEn + '\n' + workbenchDoc, /0\.2\.1-rc\.3/);
  assert.match(refZh, />=0\.2\.2-rc\.3/);
  assert.match(refEn, />=0\.2\.2-rc\.3/);

  let openTour;
  const { win, react, probe, render } = await mountEnv({ withHostModal: true, scheduleTour(callback) {
    openTour = callback;
    return 0;
  } });
  let copiedPrompt = '';
  Object.defineProperty(win.navigator, 'clipboard', {
    value: { async writeText(val) { copiedPrompt = String(val); } },
    configurable: true,
  });
  try { Object.defineProperty(globalThis, 'navigator', { value: win.navigator, configurable: true }); } catch {}

  let popoverShown = 0;
  let popoverHidden = 0;
  win.HTMLElement.prototype.showPopover = function showPopover() { popoverShown += 1; };
  win.HTMLElement.prototype.hidePopover = function hidePopover() { popoverHidden += 1; };

  const { container, unmount } = await render(react.createElement(probe.CalendarPanel, { workbench: true }));
  try {
    // CSS includes popover polyfill selector, directional arrow rules, pixel8bit 0px/4px hard shadow, and reduced-motion gate
    assert.match(probe.CSS, /\[popover\]:is\(:popover-open,\s*\.\\:popover-open\)\s*\{\s*display:\s*block\s*\}/);
    assert.match(probe.CSS, /\[data-side=["']?bottom["']?\]\s*>/);
    assert.match(probe.CSS, /4px 4px 0px #1e2826/);
    assert.match(probe.CSS, /@media\s*\(prefers-reduced-motion:\s*no-preference\)/);

    // Zero static top-level workflow <details> clutter in calendar shell
    assert.equal(container.querySelectorAll('details').length, 0, 'static <details> workflow guide must be removed');

    const trigger = container.querySelector('[data-calendar-tour-trigger]');
    assert.ok(trigger, '? 引导 trigger button must sit in topbar actions');
    assert.match(trigger.textContent, /\?\s*引导/);
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(trigger.hasAttribute('aria-haspopup'), false, 'must not set aria-haspopup on coachmark trigger');

    // Advance only the first-visit timer, independent of machine rendering load.
    assert.equal(typeof openTour, 'function');
    await react.act(async () => { openTour(); });
    const autoCard = container.querySelector('[data-tour-card="calendar-toolbar"]');
    assert.ok(autoCard, 'first-visit auto-open must mount step 1 CoachmarkTour after 280ms');
    assert.equal(trigger.getAttribute('aria-expanded'), 'true');
    assert.equal(popoverShown >= 1, true, 'tour layer promoted via showPopover()');
    const tourLayer = container.querySelector('[data-calendar-tour]');
    assert.equal(tourLayer.getAttribute('popover'), 'manual', 'setAttribute("popover", "manual") applied');
    assert.notEqual(win.document.activeElement, container.querySelector('[data-tour-next]'), 'auto-open must not hijack focus');

    // Opening a modal dialog (New Event) immediately closes the auto-opened tour
    let newBtn = null;
    for (let i = 0; i < 30 && !newBtn; i++) {
      newBtn = [...container.querySelectorAll('button')].find(b => b.textContent.trim() === '新建日程' && !b.disabled);
      if (!newBtn) await react.act(async () => new Promise(r => setTimeout(r, 10)));
    }
    assert.ok(newBtn, 'New event button enabled');
    await react.act(async () => { newBtn.click(); });
    assert.equal(container.querySelector('[data-tour-card]'), null, 'auto-tour closes immediately when modal opens');

    // Close New Event modal via Escape or Cancel button
    const cancelBtn = [...win.document.body.querySelectorAll('.host-portal-modal button')].find(b => b.textContent.includes('取消'));
    assert.ok(cancelBtn, 'Cancel button in New event modal');
    await react.act(async () => { cancelBtn.click(); });
    assert.equal(win.document.body.querySelector('.host-portal-modal'), null);

    // Manually click `? 引导` in topbar: tour opens at step 1/4 and focuses [data-tour-next]
    await react.act(async () => { trigger.click(); });
    const step1Card = container.querySelector('[data-tour-card="calendar-toolbar"]');
    assert.ok(step1Card, 'manual trigger opens step 1');
    assert.equal(step1Card.getAttribute('role'), 'dialog');
    assert.equal(step1Card.getAttribute('aria-modal'), 'false');
    assert.ok(step1Card.getAttribute('aria-labelledby'));
    assert.ok(container.querySelector('[data-tour-spotlight="calendar-toolbar"]'), 'spotlight cutout rendered');
    assert.ok(step1Card.querySelector('[data-tour-arrow]'), 'directional 10x10 arrow rendered');
    assert.match(step1Card.textContent, /1 \/ 4/);
    assert.match(step1Card.textContent, /日期与视图/);
    assert.equal(win.document.activeElement, step1Card.querySelector('[data-tour-next]'), 'manual open focuses Next button');

    // Advance to Step 2 (drag & shortcuts)
    await react.act(async () => { container.querySelector('[data-tour-next]').click(); });
    const step2Card = container.querySelector('[data-tour-card="calendar-canvas"]');
    assert.ok(step2Card);
    assert.match(step2Card.textContent, /2 \/ 4/);
    assert.match(step2Card.textContent, /拖拽改期与键盘快捷键/);
    assert.match(step2Card.textContent, /Ctrl\/⌘\+Shift\+K/);

    // Advance to Step 3 (availability & inline 1-click prompt copy)
    await react.act(async () => { container.querySelector('[data-tour-next]').click(); });
    const step3Card = container.querySelector('[data-tour-card="availability"]');
    assert.ok(step3Card);
    assert.match(step3Card.textContent, /3 \/ 4/);
    const copyPromptBtn = step3Card.querySelector('[data-copy-prompt]');
    assert.ok(copyPromptBtn, 'Step 3 exposes inline 1-click prompt copy button');
    await react.act(async () => { copyPromptBtn.click(); });
    assert.equal(copiedPrompt, '帮我查一下本周工作时间的空闲时段，整理成可发送的会议候选时间');
    assert.equal(copyPromptBtn.getAttribute('data-copied'), 'true');
    assert.match(step3Card.querySelector('[role="status"]').textContent, /已复制指令/);

    // Advance to Step 4 (conflicts & smart drafts) and complete tour
    await react.act(async () => { container.querySelector('[data-tour-next]').click(); });
    const step4Card = container.querySelector('[data-tour-card="smart-draft"]');
    assert.ok(step4Card);
    assert.match(step4Card.textContent, /4 \/ 4/);
    assert.match(step4Card.textContent, /冲突检查与从文字 \/ 截图智能建日程/);
    const doneBtn = step4Card.querySelector('[data-tour-next]');
    assert.match(doneBtn.textContent, /完成引导/);

    await react.act(async () => { doneBtn.click(); });
    await react.act(async () => new Promise(r => setTimeout(r, 15)));
    assert.equal(container.querySelector('[data-tour-card]'), null, 'tour closes on Done');
    assert.equal(win.localStorage.getItem('dsh-calendar.tour.v1'), 'done', 'persists done in localStorage');
    assert.equal(trigger.getAttribute('aria-expanded'), 'false');
    assert.equal(popoverHidden >= 1, true, 'hidePopover() called on unmount');
    assert.equal(win.document.activeElement, trigger, 'restores focus to ? 引导 trigger on manual close');
  } finally {
    await unmount();
  }
});

test('workbench caches events, auto-refreshes, and uses a spinner instead of skeleton blocks', () => {
  assert.match(SOURCE, /CALENDAR_DATA_CACHE/, 'event cache exists');
  assert.match(SOURCE, /autoRefreshSeconds \* 1000/, 'auto refresh interval comes from the preference');
  assert.match(SOURCE, /loadCalendarAutoRefreshSeconds/, 'auto refresh preference loader exists');
  assert.match(SOURCE, /readCalendarDataCache/, 'cached events are replayed before fetching');
  assert.match(SOURCE, /loadingSpinner/, 'loading state uses a spinner');
  assert.doesNotMatch(SOURCE, /dshc-skel/, 'skeleton blocks are gone');
});

test('v3 header, sliding tab indicator, shimmer skeleton, and row hover actions work in calendar', async () => {
  const now = new Date();
  const start = new Date(now.getTime() + 3600000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const end = new Date(now.getTime() + 5400000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const { win, react, probe, render } = await mountEnv({
    withHostModal: true,
    events: [{ uid: 'evt-1', summary: 'V3 Design Review', start, end, allDay: false, location: 'Studio' }],
  });
  const { container, unmount } = await render(react.createElement(probe.CalendarPanel, { workbench: true }));
  try {
    for (const token of ['dsh-header', 'dsh-tab-indicator', 'dsh-split-resizer', 'dsh-skeleton', 'dsh-row-actions', 'dsh-pixel-cursor']) {
      assert.ok(probe.CSS.includes(token), `missing v3 CSS token ${token}`);
    }

    const header = container.querySelector('[data-dsh-header]');
    assert.ok(header, 'unified topbar exposes [data-dsh-header]');
    const rootEl = container.querySelector('.dshc-root');
    assert.equal(rootEl.getAttribute('data-calendar-layout'), 'native', 'fresh calendar defaults to DSH native');
    assert.equal(container.querySelector('[data-calendar-focus-ribbon="true"]'), null, 'the third focus-ribbon header is gone');
    const nextPill = container.querySelector('[data-tour="calendar-next-event"]');
    assert.ok(nextPill, 'next event moves into the calendar footer');
    assert.ok(nextPill.closest('footer'), 'next-event pill sits in the footer');
    assert.match(nextPill.textContent, /V3 Design Review/, 'footer next-event pill shows the upcoming event');
    assert.doesNotMatch(nextPill.closest('footer').textContent, /个日程|events/, 'the range-dependent event count is gone');
    const conflictStatus = container.querySelector('[data-calendar-conflict-status="true"]');
    assert.ok(conflictStatus, 'conflict status renders in the footer');
    assert.match(conflictStatus.textContent, /无时间冲突/, 'footer shows the conflict-free state');
    assert.equal(container.textContent.includes('+ 快速新建'), false, 'quick-add no longer duplicates the top-right New event button');
    assert.match(probe.CSS, /#e6ecf6[\s\S]*#005fb8/i, 'win98 Mica Fluent backdrop + accent present');

    const tablist = container.querySelector('[data-dsh-tablist]');
    assert.ok(tablist, 'workspace tabs expose [data-dsh-tablist]');
    assert.ok(tablist.querySelector('.dsh-tab-indicator'), 'sliding tab indicator renders in tablist');

    const dateTrigger = container.querySelector('button[aria-label="选择日期"]');
    assert.ok(dateTrigger, 'toolbar exposes the date picker button');
    await react.act(async () => { dateTrigger.click(); });
    const dateDialog = container.querySelector('[role="dialog"][aria-label="选择日期"]');
    assert.ok(dateDialog, 'date picker opens a popover');
    assert.ok(dateDialog.querySelector('.dsh-calendar_miniCalendar'), 'popover contains the mini calendar');
    const previousTitle = container.querySelector('.dshc-monthhead').textContent;
    const pick = dateDialog.querySelector('button[aria-pressed]');
    assert.ok(pick, 'popover exposes date cells');
    await react.act(async () => { pick.click(); });
    assert.equal(container.querySelector('[role="dialog"][aria-label="选择日期"]'), null, 'picking a date closes the popover');
    assert.notEqual(container.querySelector('.dshc-monthhead').textContent, previousTitle, 'picking a date moves the calendar anchor');

    // Switch to Agenda view to verify [data-dsh-row] + .dsh-row-actions + .dsh-pixel-cursor
    const agendaTab = [...container.querySelectorAll('[role="tab"]')].find(t => t.textContent.includes('议程'));
    assert.ok(agendaTab, 'Agenda view tab exists');
    await react.act(async () => { agendaTab.click(); });
    const row = container.querySelector('[data-dsh-row]');
    assert.ok(row, 'Agenda view renders [data-dsh-row]');
    assert.ok(row.querySelector('.dsh-pixel-cursor'), 'Agenda row includes pixel8bit cursor');
    assert.ok(row.querySelector('.dsh-row-actions'), 'Agenda row includes .dsh-row-actions');
  } finally {
    await unmount();
  }
});

test('each calendar of a multi-calendar connection can be hidden from the toolbar filter', async () => {
  const day = new Date();
  day.setHours(12, 0, 0, 0);
  const at = (hours) => new Date(day.getTime() + hours * 3600000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const events = [
    { uid: 'home-1', summary: 'Home thing', start: at(0), end: at(1), allDay: false, calendarId: 'home', calendarName: 'Home' },
    { uid: 'work-1', summary: 'Work thing', start: at(2), end: at(3), allDay: false, calendarId: 'work', calendarName: 'Work' },
    { uid: 'old-1', summary: 'Legacy entry', start: at(4), end: at(5), allDay: false },
  ];
  const calendars = [{ id: 'home', name: 'Home' }, { id: 'work', name: 'Work' }];
  const { react, probe, render } = await mountEnv({ events, calendars });
  const { container, unmount } = await render(react.createElement(probe.CalendarPanel, { workbench: true }));
  try {
    await react.act(async () => new Promise(r => setTimeout(r, 30)));
    const filterTrigger = container.querySelector('button[aria-label="选择要显示的日历"]');
    assert.ok(filterTrigger, 'toolbar exposes the calendar filter');
    await react.act(async () => { filterTrigger.click(); });
    const box = (name) => [...container.querySelectorAll('input[type="checkbox"]')].find(input => input.closest('label')?.textContent.includes(name));
    assert.ok(box('Home') && box('Work'), 'one checkbox per calendar');
    assert.match(container.textContent, /Work thing/);
    await react.act(async () => { box('Work').click(); });
    assert.doesNotMatch(container.textContent, /Work thing/, 'unticking a calendar hides its events');
    assert.match(container.textContent, /Home thing/);
    assert.match(container.textContent, /Legacy entry/);
    await react.act(async () => { box('Home').click(); });
    assert.doesNotMatch(container.textContent, /Home thing/);
    assert.doesNotMatch(container.textContent, /Legacy entry/, 'all hidden also hides entries without a calendar id');
    assert.match(container.textContent, /hidden|已隐藏/, 'says so when every calendar is hidden');
    await react.act(async () => { box('Work').click(); });
    assert.match(container.textContent, /Work thing/, 'ticking it again brings the events back');
    const refresh = () => react.act(async () => { container.querySelector('button[aria-label="刷新"]').click(); });
    const work = calendars.pop();
    await refresh();
    assert.equal(container.querySelector('button[aria-label="选择要显示的日历"]'), null, 'a single calendar has no filter button');
    assert.match(container.textContent, /Home thing/, 'a single calendar ignores previous per-calendar exclusions');
    calendars.push(work);
    await refresh();
    const filterAgain = container.querySelector('button[aria-label="选择要显示的日历"]');
    assert.ok(filterAgain, 'the filter returns when a second calendar is present');
    await react.act(async () => { filterAgain.click(); });
    const boxAgain = (name) => [...container.querySelectorAll('input[type="checkbox"]')].find(input => input.closest('label')?.textContent.includes(name));
    assert.equal(boxAgain('Work').checked, true, 'previous per-calendar exclusions do not disable the visible calendar');
    assert.match(container.textContent, /Work thing/);
  } finally {
    await unmount();
  }
});

test('a read-only connection shows no create, import or edit controls', async () => {
  const now = new Date();
  const start = new Date(now.getTime() + 3600000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const end = new Date(now.getTime() + 5400000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const events = [{ uid: 'evt-ro', summary: 'Read only review', start, end, allDay: false }];
  const label = (container) => [...container.querySelectorAll('button')].map(b => b.textContent).join('|');
  const writable = await mountEnv({ events });
  const writableView = await writable.render(writable.react.createElement(writable.probe.CalendarPanel, { workbench: true }));
  try {
    assert.match(label(writableView.container), /新建|New event/, 'a writable calendar offers New event');
    assert.match(label(writableView.container), /导入|Import/, 'a writable calendar offers Import');
  } finally {
    await writableView.unmount();
  }
  const { win, react, probe, render } = await mountEnv({ events, readOnly: true });
  const { container, unmount } = await render(react.createElement(probe.CalendarPanel, { workbench: true }));
  try {
    assert.doesNotMatch(label(container), /新建|New event|快速新建|Quick add|导入|Import/, 'no write buttons on a read-only calendar');
    const agendaTab = [...container.querySelectorAll('[role="tab"]')].find(t => t.textContent.includes('议程'));
    await react.act(async () => { agendaTab.click(); });
    const row = container.querySelector('[data-dsh-row]');
    assert.ok(row, 'events are still listed');
    assert.equal(row.querySelector('.dsh-row-actions'), null, 'no edit button on the row');
    await react.act(async () => { row.querySelector('button').click(); });
    const detail = container.querySelector('[role="dialog"]');
    assert.ok(detail, 'the row opens read-only details');
    assert.match(detail.textContent, /Read only review/);
    assert.doesNotMatch(label(detail), /编辑|Edit|保存|Save|删除|Delete/);
    assert.equal(detail.querySelector('input'), null);
  } finally {
    await unmount();
  }
});
