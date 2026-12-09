function calendarText(zh, en) {
    return UI_LANG === "en" ? en : zh;
}

const WEEKDAYS_EN = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function weekDayLabel(index) {
    return UI_LANG === "en" ? WEEKDAYS_EN[index] : "周" + WEEKDAYS_ZH[index];
}

function conflictSummary(events) {
    const sorted = events.map(event => ({ event, start: +startDate(event), end: +endDate(event) }))
        .sort((a, b) => a.start - b.start);
    const conflicted = new Set();
    let count = 0;
    let overlap;
    for (const [index, current] of sorted.entries()) {
        for (let i = index + 1; i < sorted.length && sorted[i].start < current.end; i++) {
            const next = sorted[i];
            if (!overlaps(current.event, next.event)) continue;
            count++;
            conflicted.add(current.event);
            conflicted.add(next.event);
            const end = Math.min(current.end, next.end);
            if (!overlap && next.start < end) overlap = {
                start: new Date(next.start), end: new Date(end),
                allDay: current.event.allDay && next.event.allDay
            };
        }
    }
    return { count, conflicted, overlap };
}

function MiniCalendar({ anchor, onPick }) {
    const [browsed, setBrowsed] = useState(null);
    const grid = useRef(null);
    const month = browsed?.anchor === anchor ? browsed.month : anchor;
    const days = monthGridDays(month);
    const today = dayKey(calendarToday());
    const selected = dayKey(anchor);
    const monthFocus = days.findIndex(day => dayKey(day) === selected);
    const [focused, setFocused] = useState("");
    const focusIndex = days.findIndex(day => dayKey(day) === focused);
    const tabStop = focusIndex >= 0 ? focusIndex : monthFocus >= 0 ? monthFocus : days.findIndex(day => day.getMonth() === month.getMonth());
    const browse = delta => setBrowsed({ anchor, month: addMonths(month, delta) });

    function moveFocus(event, index) {
        const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
        if (!Object.hasOwn(offsets, event.key)) return;
        event.preventDefault();
        const next = index + offsets[event.key];
        grid.current?.querySelectorAll("button")[next]?.focus();
    }

    return h("div", { className: styles.miniCalendar, "data-dsh-card": "" },
        h("div", { className: styles.miniHeading },
            h("h2", null, formatMonthTitle(month)),
            h("div", { className: styles.period },
                h(IconButton, { icon: "left", label: calendarText("上个月", "Previous month"), onClick: () => browse(-1) }),
                h(IconButton, { icon: "right", label: calendarText("下个月", "Next month"), onClick: () => browse(1) })
            )
        ),
        h("div", { className: styles.miniGrid, ref: grid },
            WEEKDAYS_ZH.map((day, index) => h("span", { className: styles.miniWeekday, key: day, title: weekDayLabel(index) }, UI_LANG === "en" ? WEEKDAYS_EN[index].slice(0, 2) : day)),
            days.map((day, index) => {
                const key = dayKey(day);
                return h("button", {
                    key, type: "button", onClick: () => onPick(day), onFocus: () => setFocused(key),
                    className: clsx(styles.miniDay, day.getMonth() !== month.getMonth() && styles.out),
                    "aria-pressed": selected === key, "aria-current": today === key ? "date" : undefined,
                    "aria-label": formatDay(day, { withYear: true }),
                    tabIndex: index === tabStop ? 0 : -1,
                    onKeyDown: event => moveFocus(event, index)
                }, day.getDate());
            })
        )
    );
}

/** 悬浮在触发按钮下方；靠 viewport 坐标避免被卡片 overflow 裁掉。 */
function useAnchoredPopover(open, setOpen) {
    const triggerRef = useRef(null);
    const panelRef = useRef(null);
    useEffect(() => {
        if (!open) return undefined;
        const onPointer = event => {
            if (panelRef.current?.contains?.(event.target) || triggerRef.current?.contains?.(event.target)) return;
            setOpen(false);
        };
        const onKey = event => {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            event.preventDefault();
            setOpen(false);
        };
        const onResize = () => setOpen(false);
        document.addEventListener("pointerdown", onPointer);
        document.addEventListener("keydown", onKey);
        window.addEventListener("resize", onResize);
        return () => {
            document.removeEventListener("pointerdown", onPointer);
            document.removeEventListener("keydown", onKey);
            window.removeEventListener("resize", onResize);
        };
    }, [open, setOpen]);
    return { triggerRef, panelRef };
}

function DateJump({ anchor, onPick }) {
    const [open, setOpen] = useState(false);
    const { triggerRef, panelRef } = useAnchoredPopover(open, setOpen);
    const label = calendarText("选择日期", "Pick a date");
    return h("div", { className: styles.dateJump },
        h("span", { className: styles.dateJumpTrigger, ref: triggerRef },
            h(IconButton, {
                icon: "calendar", label, title: label,
                "aria-haspopup": "dialog", "aria-expanded": open,
                onClick: () => setOpen(value => !value)
            })
        ),
        open ? h("div", {
            ref: panelRef, className: styles.datePopover, role: "dialog", "aria-modal": "false",
            "aria-label": label
        }, h(MiniCalendar, { anchor, onPick: day => { onPick(day); setOpen(false); } })) : null
    );
}

function CalendarFilter({ calendars, hiddenCalendars, onToggle }) {
    const [open, setOpen] = useState(false);
    const { triggerRef, panelRef } = useAnchoredPopover(open, setOpen);
    const label = calendarText("选择要显示的日历", "Choose visible calendars");
    return h("div", { className: styles.calendarFilter },
        h("span", { className: styles.calendarFilterTrigger, ref: triggerRef },
            h(IconButton, {
                icon: "filter", label, title: label,
                "aria-haspopup": "dialog", "aria-expanded": open,
                onClick: () => setOpen(value => !value)
            })
        ),
        open ? h("div", {
            ref: panelRef, className: styles.calendarFilterPopover, role: "dialog", "aria-modal": "false",
            "aria-label": label
        },
            h("div", { className: styles.calendarFilterList },
                calendars.map(calendar => h(Chk, {
                    key: calendar.id,
                    checked: !hiddenCalendars.has(calendar.id),
                    label: calendar.name,
                    title: calendar.name,
                    onChange: () => onToggle(calendar.id)
                }))
            )
        ) : null
    );
}
