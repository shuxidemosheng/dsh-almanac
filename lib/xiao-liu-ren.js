/**
 * 小六壬（又称马前课、掌诀）：按农历月、日、时辰三步顺数六神。
 *
 * 推演规则（通行本"月上起日，日上起时"）：
 *   1. 正月从「大安」起，顺数到当月，落宫为月位；
 *   2. 从月位起「初一」，顺数到当日，落宫为日位；
 *   3. 从日位起「子时」，顺数到当下时辰，落宫为时位 —— 时位就是结果。
 *
 * 为什么把三步轨迹一起返回：小六壬是少数"规则完全确定、可以手算复核"的民俗占法，
 * 把每一步的起止和落宫都摊开，用户掐指一算能对上，比只丢一个结论可信得多。
 *
 * 版本说明（不同抄本有差异，这些差异必须讲清楚，不能装作唯一答案）：
 * - 六神顺序固定：大安 → 留连 → 速喜 → 赤口 → 小吉 → 空亡 → 大安…（循环）；
 * - 民间另有"寅位起正月"的掌诀起法，在本掌诀排布下与"大安起正月"等价；
 * - 闰月按本月计，不另起一位；
 * - 断语为民间流传文本，用字随抄本有出入，此处照通行本收录，不擅自改写，
 *   也不把它解释成对未来的断言。
 */
import { castSolar } from './lunar-core.js';
/** 六神顺序（顺数方向），数组下标即掌位序号减一。 */
const DEITIES = [
    {
        name: '大安',
        wuXing: '木',
        direction: '东方',
        color: '青',
        summary: '身不动，主平安',
        verse: '大安事事昌，求财在坤方，失物去不远，宅舍保安康，行人身未动，病者主无妨，将军回田野，仔细更推详。',
    },
    {
        name: '留连',
        wuXing: '水',
        direction: '北方',
        color: '黑',
        summary: '卒未归，主迟滞',
        verse: '留连事难成，求谋日未明，官事凡宜缓，去者未回程，失物南方见，急讨方称心，更须防口舌，人口且平平。',
    },
    {
        name: '速喜',
        wuXing: '火',
        direction: '南方',
        color: '赤',
        summary: '人便至，主喜庆',
        verse: '速喜喜来临，求财向南行，失物申未午，逢人路上寻，官事有福德，病者无祸侵，田宅六畜吉，行人有信音。',
    },
    {
        name: '赤口',
        wuXing: '金',
        direction: '西方',
        color: '白',
        summary: '官事凶，主口舌',
        verse: '赤口主口舌，官非切要防，失物急去寻，行人有惊慌，鸡犬多作怪，病者出西方，更须防咀咒，恐怕染瘟殃。',
    },
    {
        name: '小吉',
        wuXing: '木',
        direction: '东方',
        color: '青',
        summary: '人来喜，主和合',
        verse: '小吉最吉昌，路上好商量，阴人来报喜，失物在坤方，行人立便至，交易甚是强，凡事皆和合，病者祈上苍。',
    },
    {
        name: '空亡',
        wuXing: '土',
        direction: '中央',
        color: '黄',
        summary: '音信稀，主落空',
        verse: '空亡事不祥，阴人多乖张，求财无利益，行人有灾殃，失物寻不见，官事有刑伤，病人逢暗鬼，析解可安康。',
    },
];
/** 十二时辰地支（下标 0 = 子时）。 */
export const HOUR_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
/** 六神名（供 schema enum / 展示用）。 */
export const XLR_DEITY_NAMES = DEITIES.map(deity => deity.name);
/** 小六壬的免责声明：比通用声明更具体，强调民间版本差异。 */
const XLR_DISCLAIMER = '小六壬为民间占时之法，不同抄本起法与断语存在差异，此处按通行本推算；结果仅供娱乐参考，不构成任何决策依据。';
/**
 * 小时 → 时辰序号（子=1 … 亥=12）。
 *
 * 23 点与 0 点同属子时：`(hour + 1) % 24` 把 23 点折回 0，再按每两小时一个时辰取整。
 */
export function hourBranchOrdinal(hour) {
    return Math.floor(((hour + 1) % 24) / 2) + 1;
}
/** 时辰地支名，如 "午时"。 */
export function hourBranchName(hour) {
    return `${HOUR_BRANCHES[hourBranchOrdinal(hour) - 1]}时`;
}
/**
 * 起课。date 缺省为今天，hour 缺省为当前小时（0-23）。
 *
 * 农历月日取自 lunar-javascript；闰月返回负数（如闰二月 = -2），取绝对值按本月计。
 * 0.14.0 起可传 options（真太阳时/夏令时校正）：给了经度按校正后的时刻起课，跨日跨时辰跟着变。
 */
export function buildXiaoLiuRen(date, hour, options) {
    const { solar, clock } = castSolar(date, hour, options);
    const lunar = solar.getLunar();
    const lunarMonth = Math.abs(lunar.getMonth());
    const lunarDay = lunar.getDay();
    const h = clock.hour;
    // 三步顺数：每步都以"当前落宫"为起点，数到目标（含起点本身算第 1 位）。
    const monthIdx = (lunarMonth - 1) % 6;
    const dayIdx = (monthIdx + lunarDay - 1) % 6;
    const branchOrdinal = hourBranchOrdinal(h);
    const hourIdx = (dayIdx + branchOrdinal - 1) % 6;
    const monthInChinese = `${lunar.getMonthInChinese()}月`;
    const dayInChinese = lunar.getDayInChinese();
    const branch = HOUR_BRANCHES[branchOrdinal - 1];
    return {
        solarText: solar.toYmd(),
        lunarText: `${monthInChinese}${dayInChinese}`,
        lunarMonth,
        lunarDay,
        shiChen: `${branch}时`,
        hour: h,
        steps: [
            {
                label: '起月',
                detail: `正月从大安起，顺数至${monthInChinese}`,
                from: '大安',
                to: DEITIES[monthIdx].name,
                position: monthIdx + 1,
            },
            {
                label: '起日',
                detail: `从${DEITIES[monthIdx].name}起初一，顺数至${dayInChinese}`,
                from: DEITIES[monthIdx].name,
                to: DEITIES[dayIdx].name,
                position: dayIdx + 1,
            },
            {
                label: '起时',
                detail: `从${DEITIES[dayIdx].name}起子时，顺数至${branch}时`,
                from: DEITIES[dayIdx].name,
                to: DEITIES[hourIdx].name,
                position: hourIdx + 1,
            },
        ],
        result: DEITIES[hourIdx],
        ...(clock.adjustment === undefined ? {} : { solarTime: clock.adjustment }),
        disclaimer: XLR_DISCLAIMER,
    };
}
