/**
 * 设置 → 日历：只放说明和入口，不再内嵌完整日历工作台。
 * 形态对齐原生设置节：宿主 token、原生卡片与胶囊按钮，跟随设置弹窗的明暗与语言。
 */
function openCalendarWorkbench(close) {
    let layout;
    try { layout = calendarHostContext?.get?.("layout") || calendarHostContext?.layout; } catch { /* 没有 layout 服务 */ }
    let opened = false;
    try {
        if (typeof layout?.selectPanel === "function") {
            layout.selectPanel(CALENDAR_PANEL_ID);
            opened = true;
        }
    }
    catch { /* 主面板没注册时留在设置页，不要把用户关在没有内容的页面上 */ }
    if (opened && typeof close === "function") close();
}

function CalendarSettingsSection({ close } = {}) {
    useUILanguage();
    return h("section", { className: styles.settingsSection, "aria-label": t("nav.title") },
        h("p", { className: styles.settingsLead }, t("settings.hint")),
        h("div", { className: styles.settingsCard },
            h("div", { className: styles.settingsCopy },
                h("h2", { className: styles.settingsTitle }, t("settings.cardTitle")),
                h("p", { className: styles.settingsHint }, t("settings.cardHint"))
            ),
            h("button", {
                type: "button",
                className: styles.settingsAction,
                onClick: () => openCalendarWorkbench(close)
            }, t("settings.open"))
        )
    );
}
