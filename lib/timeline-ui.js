import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { daysFromLabel } from './upcoming-core.js';
import { CASE_KIND_LABELS, CASE_STATUS_LABELS } from './case-core.js';
const SECONDARY = 'var(--dsw-alias-label-secondary, #6b7280)';
function SectionTitle({ palette, children }) {
    return (_jsx("div", { style: { fontSize: 10, color: palette.gold, letterSpacing: 0.5, marginBottom: 2 }, children: children }));
}
/**
 * 「某一天」的统一视图卡（P0-1）：一屏看完这一天的黄历摘要 + 打卡 + 日程 + 手账 + 卦例 + 未来信 + 生日。
 * 没有任何记录的日子不假装热闹，只给一句「这一天没有留下记录」。
 */
export function TimelineDayCard({ palette, day }) {
    const sectionStyle = {
        marginTop: 6, paddingTop: 6, borderTop: `1px dashed ${palette.revealBorder}`,
    };
    const festivals = [...day.festivals, ...(day.jieQi !== '' ? [`节气 · ${day.jieQi}`] : [])];
    return (_jsxs("div", { id: "almanac-timeline-day", style: {
            marginTop: 8, padding: '8px 10px', borderRadius: 10,
            border: `1px solid ${palette.revealBorder}`,
            background: `color-mix(in srgb, ${palette.revealBg} 55%, transparent)`,
        }, children: [_jsxs("div", { style: { display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }, children: [_jsx("span", { style: { fontSize: 13, fontWeight: 700, color: palette.ink }, children: day.date }), _jsx("span", { style: { fontSize: 11, color: SECONDARY }, children: day.weekday }), day.isToday && _jsx("span", { style: { fontSize: 10, color: palette.gold }, children: "\u4ECA\u5929" }), _jsx("span", { style: { flex: 1 } }), _jsx("span", { style: { fontSize: 10, color: SECONDARY }, children: day.lunarText })] }), _jsxs("div", { style: { fontSize: 10, color: SECONDARY, marginTop: 2 }, children: [day.ganzhi.year, "\u5E74 ", day.ganzhi.month, "\u6708 ", day.ganzhi.day, "\u65E5", festivals.length > 0 ? ` · ${festivals.join(' · ')}` : ''] }), !day.hasAny && (_jsx("div", { style: { marginTop: 6, fontSize: 10, color: SECONDARY }, children: "\u8FD9\u4E00\u5929\u6CA1\u6709\u7559\u4E0B\u8BB0\u5F55\uFF08\u65E5\u7A0B\u3001\u624B\u8D26\u3001\u5366\u4F8B\u3001\u672A\u6765\u4FE1\u3001\u6253\u5361\u90FD\u6CA1\u6709\uFF09\u3002\u7A7A\u767D\u4E5F\u662F\u53EF\u4EE5\u7684\u3002" })), day.checked && (_jsx("div", { style: { marginTop: 6, fontSize: 10, color: palette.gold }, children: "\u2713 \u8FD9\u4E00\u5929\u6253\u8FC7\u5361" })), day.events.length > 0 && (_jsxs("div", { style: sectionStyle, children: [_jsx(SectionTitle, { palette: palette, children: "\u65E5\u7A0B" }), day.events.map(event => (_jsxs("div", { style: { fontSize: 11, lineHeight: 1.7, color: palette.ink }, children: ["\u00B7 ", event.time ?? '全天', " ", event.title, event.note !== undefined && event.note !== '' ? `（${event.note}）` : ''] }, event.id)))] })), day.journal !== null && (_jsxs("div", { style: sectionStyle, children: [_jsx(SectionTitle, { palette: palette, children: "\u624B\u8D26" }), day.journal.mood.length > 0 && (_jsx("div", { style: { display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 3 }, children: day.journal.mood.map(tag => (_jsx("span", { style: {
                                fontSize: 9, padding: '1px 6px', borderRadius: 9,
                                border: `1px solid ${palette.revealBorder}`, color: SECONDARY,
                            }, children: tag }, tag))) })), day.journal.event !== '' && (_jsx("div", { style: { fontSize: 11, lineHeight: 1.75, color: palette.ink, whiteSpace: 'pre-wrap' }, children: day.journal.event })), day.journal.need !== undefined && day.journal.need !== '' && (_jsxs("div", { style: { fontSize: 10, color: SECONDARY, marginTop: 3 }, children: ["\u90A3\u65F6\u6700\u9700\u8981\uFF1A", day.journal.need] }))] })), day.cases.length > 0 && (_jsxs("div", { style: sectionStyle, children: [_jsx(SectionTitle, { palette: palette, children: "\u5366\u4F8B" }), day.cases.map(item => (_jsxs("div", { style: { fontSize: 11, lineHeight: 1.7, color: palette.ink }, children: ["\u00B7 ", CASE_KIND_LABELS[item.kind], " \u00B7 ", item.label, _jsxs("span", { style: { color: SECONDARY }, children: ["\uFF08", CASE_STATUS_LABELS[item.status], "\uFF09"] }), item.question !== '' && _jsxs("span", { style: { color: SECONDARY }, children: [" \u2014 ", item.question] })] }, item.id)))] })), day.letters.length > 0 && (_jsxs("div", { style: sectionStyle, children: [_jsx(SectionTitle, { palette: palette, children: "\u672A\u6765\u4FE1" }), day.letters.map(letter => (_jsxs("div", { style: { fontSize: 11, lineHeight: 1.7, color: palette.ink }, children: ["\u00B7 ", letter.openedAt !== undefined ? '已拆开' : letter.due ? '该拆了' : '封存中', letter.preview !== '' ? `：${letter.preview}` : ''] }, letter.id)))] })), day.birthdays.length > 0 && (_jsxs("div", { style: sectionStyle, children: [_jsx(SectionTitle, { palette: palette, children: "\u751F\u65E5" }), day.birthdays.map(item => (_jsxs("div", { style: { fontSize: 11, lineHeight: 1.7, color: palette.ink }, children: ["\u00B7 ", item.label] }, `${item.relation}-${item.label}`)))] }))] }));
}
/**
 * 「即将到来」清单（P0-2）：未来 N 天的日程 / 生日 / 未来信 / 节气，按日期升序。
 * 空清单返回一行说明（不返回 null，避免调用方还要再判一次）。
 */
export function UpcomingList({ palette, items }) {
    if (items.length === 0) {
        return (_jsx("div", { id: "almanac-upcoming", style: { fontSize: 10, color: SECONDARY, lineHeight: 1.7 }, children: "\u672A\u6765\u8FD9\u6BB5\u65F6\u95F4\u6CA1\u6709\u65E5\u7A0B\u3001\u751F\u65E5\u6216\u8282\u6C14\u3002\u53EF\u4EE5\u5728\u4E0B\u9762\u6DFB\u52A0\u4E00\u6761\u3002" }));
    }
    return (_jsx("div", { id: "almanac-upcoming", children: items.map(item => (_jsxs("div", { style: {
                display: 'flex', alignItems: 'baseline', gap: 6, fontSize: 11, lineHeight: 1.75, color: palette.ink,
            }, children: [_jsx("span", { style: { fontSize: 10, color: SECONDARY, minWidth: 52 }, children: item.date.slice(5) }), _jsx("span", { style: { fontSize: 10, color: palette.gold, minWidth: 44 }, children: daysFromLabel(item.daysFrom) }), _jsxs("span", { style: { flex: 1 }, children: [item.label, item.detail !== undefined ? _jsxs("span", { style: { color: SECONDARY }, children: [" \u00B7 ", item.detail] }) : null] })] }, `${item.date}-${item.kind}-${item.label}`))) }));
}
