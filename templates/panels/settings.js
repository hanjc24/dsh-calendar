/**
 * 设置 → 日历：连接、界面风格、时间与视图。
 * 形态对齐原生设置节：宿主 token、原生卡片/胶囊按钮，跟随设置弹窗的明暗与语言。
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

function SettingsDisclosure({ title, summary, summaryTitle, open, onToggle, action, children }) {
    return h("details", {
        className: styles.settingsDisclosure,
        open,
        onToggle: event => { if (typeof onToggle === "function") onToggle(event.currentTarget.open); }
    },
        h("summary", { className: styles.settingsDisclosureSummary },
            h("span", { className: styles.settingsDisclosureText },
                h("span", { className: styles.settingsGroupTitle }, title),
                summary ? h("span", { className: styles.settingsDisclosureMeta, title: summaryTitle || undefined }, summary) : null
            ),
            h("span", { className: styles.settingsDisclosureActions },
                action || null,
                h("span", { className: styles.settingsDisclosureChevron, "aria-hidden": "true" }, h(Icon, { name: "down", size: 14 }))
            )
        ),
        h("div", { className: styles.settingsDisclosureBody }, children)
    );
}

function CalendarSettingsSection({ close } = {}) {
    useUILanguage();
    const [dshStyle, setDshStyle] = useDshStyle(React);
    const [dshFont, setDshFont] = useDshFont(React);
    const [layout, setLayout] = useCalendarPreference(CALENDAR_LAYOUT_KEY, loadCalendarLayout, CALENDAR_LAYOUT_EVENT);
    const [palette, setPalette] = useCalendarPreference(CALENDAR_PALETTE_KEY, loadCalendarPalette, CALENDAR_PALETTE_EVENT);
    const [timeZone, setTimeZone] = useCalendarPreference(CALENDAR_TIMEZONE_KEY, loadCalendarTimeZone, CALENDAR_TIMEZONE_EVENT);
    const [weekStartHour, setWeekStartHour] = useCalendarPreference(CALENDAR_WEEK_START_KEY, loadCalendarWeekStartHour, CALENDAR_WEEK_START_EVENT);
    const [weekHourHeight, setWeekHourHeight] = useCalendarPreference(CALENDAR_WEEK_HEIGHT_KEY, loadCalendarWeekHourHeight, CALENDAR_WEEK_HEIGHT_EVENT);
    const [autoRefreshSeconds, setAutoRefreshSeconds] = useCalendarPreference(CALENDAR_AUTO_REFRESH_KEY, loadCalendarAutoRefreshSeconds, CALENDAR_AUTO_REFRESH_EVENT);
    const [connection, setConnection] = useState(null);
    const [connectionError, setConnectionError] = useState(null);
    const [connectionOpen, setConnectionOpen] = useState(false);
    const [appearanceOpen, setAppearanceOpen] = useState(false);
    const [copiedCalendarId, setCopiedCalendarId] = useState(false);
    const copyTimer = useRef(0);
    const dark = useCalendarDarkMode(true);
    const zones = calendarTimeZoneIds();
    const zoneOptions = timeZone === "system" || zones.includes(timeZone) ? zones : [timeZone, ...zones];
    const lang = UI_LANG;
    const layoutOptions = calendarLayoutOptions();
    const stylePreset = DSH_STYLES.find(preset => preset.id === dshStyle) || DSH_STYLES[0];
    const palettePreset = CALENDAR_PALETTES.find(option => option.id === palette) || CALENDAR_PALETTES[0];
    const layoutLabel = (layoutOptions.find(option => option.id === layout) || layoutOptions[0]).label;
    const appearanceSummary = [
        dshStyle === "harness" ? t("settings.styleNative") : settingsLabel(stylePreset, lang),
        layoutLabel,
        settingsLabel(palettePreset, lang)
    ].join(" \u00b7 ");

    useEffect(() => {
        let alive = true;
        api("connection", {}).then(value => {
            if (!alive) return;
            setConnection(value);
            setConnectionError(null);
        }).catch(error => {
            if (!alive) return;
            setConnectionError(backendMessage(error));
            setConnectionOpen(true);
        });
        return () => { alive = false; };
    }, []);

    useEffect(() => {
        if (connection !== null && connection.configured === false) setConnectionOpen(true);
    }, [connection]);

    useEffect(() => () => { if (copyTimer.current) clearTimeout(copyTimer.current); }, []);
    const copyCalendarId = async event => {
        event.preventDefault();
        event.stopPropagation();
        const value = connection?.calendarId;
        if (!value) return;
        if (!await copyText(value)) return;
        setCopiedCalendarId(true);
        if (copyTimer.current) clearTimeout(copyTimer.current);
        copyTimer.current = setTimeout(() => setCopiedCalendarId(false), 1600);
    };
    const applyConnection = value => {
        if (value?.connection) setConnection(value.connection);
        else if (value?.disconnected) setConnection(previous => Object.assign({}, previous || {}, { configured: false, disconnected: true }));
        try { window.dispatchEvent(new window.Event(CALENDAR_CONNECTION_EVENT)); } catch { /* non-DOM host */ }
    };
    const providerLabel = connection === null
        ? ""
        : ({ google: "Google", icloud: "iCloud", nextcloud: "Nextcloud", custom: calendarText("自建 CalDAV", "Custom CalDAV") }[connection.provider] || connection.provider || "");
    const account = connection === null || connection.provider === "google"
        ? ""
        : connection.username || connection.user || connection.calendar || "";
    const connectionText = connection === null
        ? t("settings.connectionLoading")
        : connection.configured === false
            ? t("settings.connectionNone")
            : [providerLabel, account, t("settings.connectionConnected")].filter(Boolean).join(" \u00b7 ") + (connection.readOnly ? " \u00b7 " + t("settings.connectionReadOnly") : "");

    const resetAppearance = () => {
        setDshStyle("harness");
        setDshFont("auto");
        setLayout("native");
        setPalette("default");
    };
    return h("section", { className: styles.settingsSection, "aria-label": t("nav.title") },
        h("div", { className: styles.settingsHeader },
            h("p", { className: styles.settingsLead }, t("settings.hint")),
            h("button", {
                type: "button",
                className: styles.settingsAction,
                onClick: () => openCalendarWorkbench(close)
            }, t("settings.open"))
        ),
        h(SettingsDisclosure, {
            title: t("settings.connectionTitle"),
            summary: connectionText,
            summaryTitle: connection?.calendarId || "",
            open: connectionOpen,
            onToggle: setConnectionOpen,
            action: connection?.calendarId ? h("button", {
                type: "button",
                className: styles.settingsDisclosureCopy,
                title: t("settings.copyCalendarId"),
                "aria-label": t("settings.copyCalendarId"),
                onClick: copyCalendarId
            }, copiedCalendarId ? t("settings.copied") : t("settings.copyIdShort")) : null
        },
            connectionError ? h("div", { className: clsx(styles["dshc-alert"], styles.error), role: "alert" }, connectionError) : null,
            h(ConnectionForm, { embedded: true, connection, onClose: () => { }, onSaved: applyConnection })
        ),
        h(SettingsDisclosure, {
            title: t("settings.appearanceTitle"),
            summary: appearanceSummary,
            open: appearanceOpen,
            onToggle: setAppearanceOpen
        },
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
                    h("option", { value: "system" }, t("settings.timeZoneSystem") + " \u00b7 " + systemTimeZone()),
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
            ),
            h("div", { className: styles.settingsRow },
                h("label", { className: styles.settingsRowLabel, htmlFor: "dsh-calendar-week-height" }, t("settings.weekHeightLabel")),
                h("select", {
                    id: "dsh-calendar-week-height",
                    className: styles.settingsSelect,
                    value: String(weekHourHeight),
                    onChange: event => setWeekHourHeight(Number(event.target.value))
                }, [36, 44, 52, 64, 80].map(value => h("option", { key: value, value: String(value) },
                    value === 44 ? calendarText("44px(默认)", "44px (default)") : value + " px"
                ))),
                h("p", { className: styles.settingsHint }, t("settings.weekHeightHint"))
            ),
            h("div", { className: styles.settingsRow },
                h("label", { className: styles.settingsRowLabel, htmlFor: "dsh-calendar-auto-refresh" }, t("settings.autoRefreshLabel")),
                h("select", {
                    id: "dsh-calendar-auto-refresh",
                    className: styles.settingsSelect,
                    value: String(autoRefreshSeconds),
                    onChange: event => setAutoRefreshSeconds(Number(event.target.value))
                }, [0, 30, 60, 120, 300, 600].map(value => h("option", { key: value, value: String(value) },
                    value === 0 ? t("settings.autoRefreshOff")
                        : value < 60 ? t("settings.autoRefreshSeconds", { n: value })
                            : t("settings.autoRefreshMinutes", { n: value / 60 })
                ))),
                h("p", { className: styles.settingsHint }, t("settings.autoRefreshHint"))
            )
        )
    );
}
