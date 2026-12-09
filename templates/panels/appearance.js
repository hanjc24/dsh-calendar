// Event palettes only tint the accent; the native style itself follows host tokens.
const CALENDAR_PALETTE_KEY = "dsh-calendar:palette";
const CALENDAR_PALETTES = [
    { id: "default", zh: "默认蓝", en: "Default blue", light: "#2563eb", dark: "#7aaaff" },
    { id: "aurora", zh: "极光紫", en: "Aurora", light: "#7c3aed", dark: "#a78bfa" },
    { id: "ember", zh: "余烬橙", en: "Ember", light: "#d97706", dark: "#fbbf24" },
    { id: "mint", zh: "薄荷绿", en: "Mint", light: "#059669", dark: "#34d399" }
];

let calendarAppearanceContext;
function getCalendarAppearanceContext() {
    return calendarAppearanceContext ||= React.createContext(undefined);
}

function loadCalendarPalette() {
    const preset = readCalendarPreference(CALENDAR_PALETTE_KEY);
    return CALENDAR_PALETTES.some(option => option.id === preset) ? preset : "default";
}

const CALENDAR_SPOTLIGHT_CARDS = ["dshc-slot", "dshc-chip", "dshc-row", "card", "slotCard", "miniCalendar"]
    .map(name => "." + styles[name]).join(", ");

function moveCalendarSpotlight(event) {
    if (event.pointerType === "touch") return;
    const card = event.target?.closest?.(CALENDAR_SPOTLIGHT_CARDS);
    if (!card || !event.currentTarget.contains(card)) return;
    const { left, top } = card.getBoundingClientRect();
    card.style.setProperty("--calendar-spotlight-x", (event.clientX - left) + "px");
    card.style.setProperty("--calendar-spotlight-y", (event.clientY - top) + "px");
}

function useCalendarDarkMode(enabled) {
    const read = () => enabled && typeof document !== "undefined" && !!document.body?.hasAttribute("data-ds-dark-theme");
    const [dark, setDark] = useState(read);
    useEffect(() => {
        if (!enabled || typeof window === "undefined" || typeof window.MutationObserver !== "function" || !document?.body) {
            setDark(false);
            return;
        }
        const observer = new window.MutationObserver(() => setDark(read()));
        observer.observe(document.body, { attributes: true, attributeFilter: ["data-ds-dark-theme"] });
        setDark(read());
        return () => observer.disconnect();
    }, [enabled]);
    return dark;
}

/**
 * Only the optional event palette is projected onto host tokens. The native
 * style leaves surfaces, text, borders and fonts to DSH; the other presets keep
 * their own token definitions in themes-and-motion.css.
 */
function calendarAppearance(layout, palette, scheme, dshStyle = "harness") {
    const swatch = CALENDAR_PALETTES.find(option => option.id === palette) || CALENDAR_PALETTES[0];
    if (!dshStyle || dshStyle === "harness") {
        if (palette === "default")
            return {};
        const accent = swatch[scheme];
        return {
            "--dsw-alias-accent": accent,
            "--dsw-alias-link": accent,
            "--dsw-alias-state-business-primary": accent
        };
    }
    // Defer surface, ink, border, radius, and button tokens to `[data-dsh-style]` in themes-and-motion.css,
    // while keeping layout island variables and explicit custom event-palette overrides harmonious.
    const accent = swatch[scheme] || swatch.light;
    const overrides = {
        "--dsw-alias-calendar-island-tint": "color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent)",
        "--dsw-alias-calendar-island-surface": "color-mix(in srgb, var(--dsw-alias-bg-layer-1) 88%, transparent)",
        "--dsw-alias-accent": palette === "default" ? "var(--dsw-alias-state-business-primary)" : accent
    };
    if (palette !== "default") {
        overrides["--dsw-alias-state-business-primary"] = accent;
    }
    return overrides;
}

function CalendarPalettePicker({ palette, dark, onChange }) {
    return h("div", { className: styles.paletteChoices, role: "group", "aria-label": calendarText("日历配色", "Calendar palette") },
        CALENDAR_PALETTES.map(option => {
            const label = calendarText(option.zh, option.en);
            return h(Btn, {
                key: option.id, variant: "ghost", className: styles.paletteSwatch, title: label,
                "aria-label": label, "aria-pressed": option.id === palette,
                style: { "--dsw-alias-accent": option[dark ? "dark" : "light"] },
                onClick: () => onChange(option.id)
            });
        })
    );
}
