/**
 * 「今日 12 时辰节律带」纯逻辑层（0.34.0）。
 *
 * 把一天拆成 12 个时辰（子丑寅…亥），每格包含：
 * - 该时辰的黄历天神与吉凶（黄道吉时 / 黑道凶时），以及该时辰自己的宜/忌词条；
 * - 与「我的黄历」档案里本人/亲友生肖的地支冲合（六合/三合/六冲…），提示某时段冲谁；
 * - 叠加用户当天的定时日程（落在哪个时辰）与全天日程；
 * - 当前时辰标记（仅当日期是今天时按本机时钟判断）。
 *
 * 特殊处理：子时跨日（23:00–01:00），黄历把它拆成「早子 00:00」与「晚子 23:00」两格，
 * 两格值神与吉凶可能不同（例：2026-12-25 早子壬子黄道吉、晚子甲子黑道凶）。
 * 因此子时单元格保留两条 slot 明细，格子的主吉凶取早子（00:00–01:00），
 * 明细面板两条都展示，不做简化合并——避免把「凶」误报成「吉」。
 *
 * 与全插件一致：只列传统说法（黄道/黑道、地支冲合、时辰宜忌），不判断吉凶、不替用户做决定。
 */
import { buildAlmanac } from './lunar-core.js';
import { eventsOnDate } from './calendar-core.js';
import { branchRelation } from './ganzhi-utils.js';
import { branchOfZodiac, computePersonChart } from './my-almanac-core.js';
const HOUR_DEFS = [
    { branch: '子', label: '子时', range: '23:00–01:00', shortRange: '23–01', hours: [23, 0], slotStarts: ['00:00', '23:00'], startClock: 23, endClock: 1 },
    { branch: '丑', label: '丑时', range: '01:00–03:00', shortRange: '01–03', hours: [1, 2], slotStarts: ['01:00'], startClock: 1, endClock: 3 },
    { branch: '寅', label: '寅时', range: '03:00–05:00', shortRange: '03–05', hours: [3, 4], slotStarts: ['03:00'], startClock: 3, endClock: 5 },
    { branch: '卯', label: '卯时', range: '05:00–07:00', shortRange: '05–07', hours: [5, 6], slotStarts: ['05:00'], startClock: 5, endClock: 7 },
    { branch: '辰', label: '辰时', range: '07:00–09:00', shortRange: '07–09', hours: [7, 8], slotStarts: ['07:00'], startClock: 7, endClock: 9 },
    { branch: '巳', label: '巳时', range: '09:00–11:00', shortRange: '09–11', hours: [9, 10], slotStarts: ['09:00'], startClock: 9, endClock: 11 },
    { branch: '午', label: '午时', range: '11:00–13:00', shortRange: '11–13', hours: [11, 12], slotStarts: ['11:00'], startClock: 11, endClock: 13 },
    { branch: '未', label: '未时', range: '13:00–15:00', shortRange: '13–15', hours: [13, 14], slotStarts: ['13:00'], startClock: 13, endClock: 15 },
    { branch: '申', label: '申时', range: '15:00–17:00', shortRange: '15–17', hours: [15, 16], slotStarts: ['15:00'], startClock: 15, endClock: 17 },
    { branch: '酉', label: '酉时', range: '17:00–19:00', shortRange: '17–19', hours: [17, 18], slotStarts: ['17:00'], startClock: 17, endClock: 19 },
    { branch: '戌', label: '戌时', range: '19:00–21:00', shortRange: '19–21', hours: [19, 20], slotStarts: ['19:00'], startClock: 19, endClock: 21 },
    { branch: '亥', label: '亥时', range: '21:00–23:00', shortRange: '21–23', hours: [21, 22], slotStarts: ['21:00'], startClock: 21, endClock: 23 },
];
/** HH:mm → 小时整数。 */
function hourOfTime(time) {
    const h = Number(time.slice(0, 2));
    return Number.isFinite(h) ? h : 0;
}
/** 把黄历 hourDetail 收窄成我们需要的字段（容错缺字段）。 */
function toSlotDetail(detail, fallbackStart) {
    if (detail === undefined)
        return null;
    return {
        start: typeof detail.start === 'string' ? detail.start : fallbackStart,
        ganZhi: typeof detail.ganZhi === 'string' ? detail.ganZhi : '',
        tianShen: typeof detail.tianShen === 'string' ? detail.tianShen : '',
        tianShenType: typeof detail.tianShenType === 'string' ? detail.tianShenType : '',
        tianShenLuck: typeof detail.tianShenLuck === 'string' ? detail.tianShenLuck : '',
        yi: Array.isArray(detail.yi) ? [...detail.yi] : [],
        ji: Array.isArray(detail.ji) ? [...detail.ji] : [],
    };
}
/** 本地日期 YYYY-MM-DD（用于判断“今天”与日程日期比较）。 */
function localYmd(now) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
/**
 * 构建某日的 12 时辰节律。
 *
 * @param almanac 该日黄历（`buildAlmanac(date)` 的结果，只用其 date）
 * @param options 当日日程、我的档案、当前时间（测试注入）
 */
export function buildHourRhythm(almanac, options = {}) {
    const date = almanac.date;
    const now = options.now ?? new Date();
    const isToday = localYmd(now) === date;
    const nowHour = now.getHours();
    // 当日日程：统一用 eventsOnDate 判断“当天是否发生”（覆盖一次性、公历/农历周年与闰月规则），
    // 调用方传全量或已过滤列表都能得到一致结果；无 time 的归入全天日程。
    const allDayEvents = [];
    const timedEvents = [];
    for (const event of eventsOnDate(options.events ?? [], date)) {
        if (typeof event.time === 'string' && /^\d{2}:\d{2}$/.test(event.time)) {
            timedEvents.push({ id: event.id, title: event.title, time: event.time, hour: hourOfTime(event.time) });
        }
        else {
            allDayEvents.push({ id: event.id, title: event.title });
        }
    }
    // 预取 13 个时辰格（00:00 早子、01:00 丑 … 21:00 亥、23:00 晚子）的 hourDetail
    const details = new Map();
    const starts = HOUR_DEFS.flatMap(def => def.slotStarts);
    for (const start of starts) {
        const hour = hourOfTime(start);
        try {
            const detail = buildAlmanac(date, hour).hourDetail;
            const slot = toSlotDetail(detail, start);
            if (slot !== null)
                details.set(start, slot);
        }
        catch { /* 单格计算失败不影响其他格 */ }
    }
    // 档案派生：本人年支与亲友地支（仅算一次）
    const profile = options.profile;
    let selfBranch;
    if (profile?.self !== undefined) {
        try {
            selfBranch = computePersonChart(profile.self).yearBranch;
        }
        catch {
            selfBranch = undefined;
        }
    }
    const relatives = (profile?.relatives ?? [])
        .map(rel => ({ label: rel.label, branch: branchOfZodiac(rel.zodiac) ?? '' }))
        .filter(item => item.branch !== '');
    const cells = HOUR_DEFS.map(def => {
        const slots = def.slotStarts
            .map(start => details.get(start))
            .filter((slot) => slot !== undefined);
        // 主吉凶：取第一条（子时 = 早子 00:00），无数据时按非吉处理
        const lucky = slots.length > 0 && slots[0].tianShenLuck === '吉';
        // 日程归属：小时落在该时辰的 hours 集合里（子时含 23 与 0）
        const cellEvents = timedEvents
            .filter(e => def.hours.includes(e.hour))
            .map(e => ({ id: e.id, title: e.title, time: e.time }))
            .sort((a, b) => a.time.localeCompare(b.time));
        // 个人冲合：本人年支 + 亲友生肖
        let personal;
        if (selfBranch !== undefined || relatives.length > 0) {
            const notes = [];
            let selfRelation;
            let selfClash = false;
            if (selfBranch !== undefined) {
                selfRelation = branchRelation(def.branch, selfBranch);
                selfClash = selfRelation === '六冲';
                if (selfRelation !== undefined) {
                    notes.push(selfRelation === '六冲'
                        ? `冲你的生肖（${selfBranch}）`
                        : `与你的生肖（${selfBranch}）${selfRelation}`);
                }
            }
            const clashedRelatives = [];
            for (const rel of relatives) {
                if (branchRelation(def.branch, rel.branch) === '六冲') {
                    clashedRelatives.push(rel.label);
                }
            }
            if (clashedRelatives.length > 0) {
                notes.push(`冲 ${clashedRelatives.map(label => `${label}（${relatives.find(r => r.label === label)?.branch ?? ''}）`).join('、')}`);
            }
            personal = {
                ...(selfRelation !== undefined ? { selfRelation } : {}),
                selfClash,
                clashedRelatives,
                notes,
            };
        }
        return {
            branch: def.branch,
            label: def.label,
            range: def.range,
            shortRange: def.shortRange,
            lucky,
            slots,
            events: cellEvents,
            ...(personal !== undefined ? { personal } : {}),
            isCurrent: isToday && def.hours.includes(nowHour),
        };
    });
    // 合并连续黄道吉时（线性相邻：子→丑→…→亥；不做首尾环绕合并，避免把 23:00–01:00 与 21:00–23:00 混成一段）
    const luckyWindows = [];
    let run = [];
    const flush = () => {
        if (run.length === 0)
            return;
        const first = run[0];
        const last = run[run.length - 1];
        const pad = (n) => String(n).padStart(2, '0');
        const range = `${pad(first.startClock)}:00–${pad(last.endClock)}:00`;
        luckyWindows.push({
            startClock: first.startClock,
            endClock: last.endClock,
            branches: run.map(def => def.branch),
            range,
            label: `${range}（${run.map(def => def.branch).join('、')}）`,
        });
        run = [];
    };
    for (const def of HOUR_DEFS) {
        const cell = cells.find(c => c.branch === def.branch);
        if (cell?.lucky === true)
            run.push(def);
        else
            flush();
    }
    flush();
    const notes = [
        '时辰吉凶按黄历值日天神黄道/黑道标注（只列传统说法，不构成吉凶保证）。',
        '冲合按地支六冲/六合/三合判定，生肖按八字立春口径；子时保留早子（00:00–01:00）与晚子（23:00–24:00）两条明细。',
    ];
    if (selfBranch === undefined && relatives.length === 0) {
        notes.push('未填写本人/亲友档案：只显示时辰黄历宜忌与日程，不显示冲合提示。');
    }
    return { date, cells, allDayEvents, luckyWindows, notes };
}
