/**
 * 设置 → 日历：入口说明 + 工作台外观。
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

function settingsLabel(item, lang) {
    return lang === "en" ? item.en : item.zh;
}

function CalendarSettingsSection({ close } = {}) {
    useUILanguage();
    const [dshStyle, setDshStyle] = useDshStyle(React);
    const [dshFont, setDshFont] = useDshFont(React);
    const [layout, setLayout] = useCalendarPreference(CALENDAR_LAYOUT_KEY, loadCalendarLayout, CALENDAR_LAYOUT_EVENT);
    const [palette, setPalette] = useCalendarPreference(CALENDAR_PALETTE_KEY, loadCalendarPalette, CALENDAR_PALETTE_EVENT);
    const [timeZone, setTimeZone] = useCalendarPreference(CALENDAR_TIMEZONE_KEY, loadCalendarTimeZone, CALENDAR_TIMEZONE_EVENT);
    const [weekStartHour, setWeekStartHour] = useCalendarPreference(CALENDAR_WEEK_START_KEY, loadCalendarWeekStartHour, CALENDAR_WEEK_START_EVENT);
    const dark = useCalendarDarkMode(true);
    const zones = calendarTimeZoneIds();
    const zoneOptions = timeZone === "system" || zones.includes(timeZone) ? zones : [timeZone, ...zones];
    const lang = UI_LANG;
    const layoutOptions = calendarLayoutOptions();
    const resetAppearance = () => {
        setDshStyle("harness");
        setDshFont("auto");
        setLayout("native");
        setPalette("default");
    };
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
        ),
        h("div", { className: styles.settingsGroup },
            h("div", { className: styles.settingsGroupHead },
                h("h2", { className: styles.settingsGroupTitle }, t("settings.timeTitle")),
                h("p", { className: styles.settingsGroupHint }, t("settings.timeHint"))
            ),
            h("div", { className: styles.settingsRow },
                h("label", { className: styles.settingsRowLabel, htmlFor: "dsh-calendar-timezone" }, t("settings.timeZoneLabel")),
                h("select", {
                    id: "dsh-calendar-timezone",
                    className: styles.settingsSelect,
                    value: timeZone,
                    onChange: event => setTimeZone(event.target.value)
                },
                    h("option", { value: "system" }, t("settings.timeZoneSystem") + " · " + systemTimeZone()),
                    zoneOptions.map(zone => h("option", { key: zone, value: zone }, zone))
                )
            ),
            h("div", { className: styles.settingsRow },
                h("label", { className: styles.settingsRowLabel, htmlFor: "dsh-calendar-week-start" }, t("settings.weekStartLabel")),
                h("select", {
                    id: "dsh-calendar-week-start",
                    className: styles.settingsSelect,
                    value: String(weekStartHour),
                    onChange: event => setWeekStartHour(Number(event.target.value))
                }, Array.from({ length: 24 }, (_, hour) => h("option", { key: hour, value: String(hour) }, pad2(hour) + ":00"))),
                h("p", { className: styles.settingsHint }, t("settings.weekStartHint"))
            )
        ),
        h("div", { className: styles.settingsGroup },
            h("div", { className: styles.settingsGroupHead },
                h("h2", { className: styles.settingsGroupTitle }, t("settings.appearanceTitle")),
                h("p", { className: styles.settingsGroupHint }, t("settings.appearanceHint"))
            ),
            h("div", { className: styles.settingsRow },
                h("span", { className: styles.settingsRowLabel }, t("settings.styleLabel")),
                h("div", { className: styles.settingsStyleGrid, role: "group", "aria-label": t("settings.styleLabel") },
                    DSH_STYLES.map(preset => h("button", {
                        key: preset.id,
                        type: "button",
                        className: clsx(styles.settingsChoice, dshStyle === preset.id && styles.settingsChoiceActive),
                        "aria-pressed": dshStyle === preset.id,
                        onClick: () => setDshStyle(preset.id)
                    },
                        h("span", { className: styles.settingsSwatch, style: { background: preset.swatch } }),
                        h("span", null, preset.id === "harness"
                            ? calendarText("DSH 原生（跟随主题）", "DSH native (follow theme)")
                            : settingsLabel(preset, lang))
                    ))
                )
            ),
            h("div", { className: styles.settingsRow },
                h("label", { className: styles.settingsRowLabel, htmlFor: "dsh-calendar-font" }, t("settings.fontLabel")),
                h("select", {
                    id: "dsh-calendar-font",
                    className: styles.settingsSelect,
                    value: dshFont,
                    onChange: event => setDshFont(event.target.value)
                }, DSH_FONTS.map(preset => h("option", { key: preset.id, value: preset.id }, settingsLabel(preset, lang))))
            ),
            h("div", { className: styles.settingsRow },
                h("span", { className: styles.settingsRowLabel }, t("settings.layoutLabel")),
                h("div", { className: styles.settingsChoices, role: "group", "aria-label": t("settings.layoutLabel") },
                    layoutOptions.map(option => h("button", {
                        key: option.id,
                        type: "button",
                        className: clsx(styles.settingsChoice, layout === option.id && styles.settingsChoiceActive),
                        "aria-pressed": layout === option.id,
                        onClick: () => setLayout(option.id)
                    }, option.label))
                )
            ),
            h("div", { className: styles.settingsRow },
                h("span", { className: styles.settingsRowLabel }, t("settings.paletteLabel")),
                h("div", { className: styles.settingsChoices, role: "group", "aria-label": t("settings.paletteLabel") },
                    CALENDAR_PALETTES.map(option => h("button", {
                        key: option.id,
                        type: "button",
                        className: clsx(styles.settingsChoice, palette === option.id && styles.settingsChoiceActive),
                        "aria-pressed": palette === option.id,
                        onClick: () => setPalette(option.id)
                    },
                        h("span", { className: styles.settingsSwatch, style: { background: option[dark ? "dark" : "light"] } }),
                        h("span", null, settingsLabel(option, lang))
                    ))
                )
            ),
            h("div", { className: styles.settingsActions },
                h("button", { type: "button", className: styles.settingsReset, onClick: resetAppearance }, t("settings.reset"))
            )
        )
    );
}
