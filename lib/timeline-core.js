import { eventsOnDate } from './calendar-core.js';
import { buildAlmanac } from './lunar-core.js';
import { localDateOfIso } from './day-math.js';
/** 正文截断预览（按码点切，避免把代理对劈开）。 */
function previewOf(body, max = 24) {
    const chars = [...body.trim()];
    if (chars.length === 0)
        return '';
    return chars.length <= max ? chars.join('') : `${chars.slice(0, max).join('')}…`;
}
/** 公历月日（MM-DD）是否命中某人的生日。 */
function isBirthdayOn(birthDate, date) {
    if (birthDate === undefined || birthDate.length < 10)
        return false;
    return birthDate.slice(5, 10) === date.slice(5, 10);
}
/**
 * 某一天过生日的人：本人 + 亲友（按公历月日匹配，与档案里只存公历生日一致）。
 * 空档案 / 没有填生日的亲友返回空数组。
 */
export function birthdaysOn(profile, date) {
    const out = [];
    if (profile.self !== undefined && isBirthdayOn(profile.self.birthDate, date)) {
        out.push({ label: '我的生日', relation: 'self' });
    }
    for (const relative of profile.relatives) {
        if (isBirthdayOn(relative.birthDate, date)) {
            out.push({ label: `${relative.label}生日`, relation: 'relative' });
        }
    }
    return out;
}
/** 某一天的统一视图（纯函数，不读文件、不写任何东西）。 */
export function buildTimelineDay(input) {
    const { date } = input;
    const today = input.today ?? date;
    const almanac = buildAlmanac(date);
    const events = eventsOnDate(input.events, date).map(event => ({
        id: event.id,
        title: event.title,
        ...(event.time !== undefined ? { time: event.time } : {}),
        repeat: event.repeat,
        ...(event.note !== undefined ? { note: event.note } : {}),
    }));
    const entry = input.journalEntries.find(item => item.date === date);
    const journal = entry === undefined
        ? null
        : {
            mood: [...entry.mood],
            event: entry.event,
            ...(entry.need !== undefined ? { need: entry.need } : {}),
            updatedAt: entry.updatedAt,
        };
    // 卦例按创建时刻折算成本地日期后归日；同一天内按时刻升序
    const cases = input.cases
        .filter(item => localDateOfIso(item.at) === date)
        .slice()
        .sort((a, b) => a.at.localeCompare(b.at))
        .map(item => ({
        id: item.id,
        kind: item.kind,
        label: item.label,
        question: item.question,
        ...(item.direction !== undefined ? { direction: item.direction } : {}),
        status: item.status,
        ...(item.note !== undefined ? { note: item.note } : {}),
        ...(item.tags !== undefined ? { tags: [...item.tags] } : {}),
    }));
    const letters = input.letters
        .filter(letter => letter.openOn === date)
        .slice()
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
        .map(letter => ({
        id: letter.id,
        openOn: letter.openOn,
        ...(letter.openedAt !== undefined ? { openedAt: letter.openedAt } : {}),
        due: letter.openedAt === undefined && date <= today,
        preview: previewOf(letter.body),
    }));
    const birthdays = birthdaysOn(input.profile, date);
    const checked = (input.checkinDates ?? []).includes(date);
    return {
        date,
        weekday: almanac.weekday,
        lunarText: almanac.lunarText,
        ganzhi: { ...almanac.ganzhi },
        jieQi: almanac.jieQi,
        festivals: [...almanac.festivals, ...almanac.otherFestivals],
        isToday: date === today,
        checked,
        events,
        journal,
        cases,
        letters,
        birthdays,
        hasAny: checked || events.length > 0 || journal !== null || cases.length > 0 || letters.length > 0 || birthdays.length > 0,
    };
}
