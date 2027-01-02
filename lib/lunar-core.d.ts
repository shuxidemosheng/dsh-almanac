import type { ZiweiLeapMonthRule } from './ziwei.js';
import type { SolarCorrectionOptions } from './solar-time.js';
/**
 * 起卦时刻干支选项：真太阳时/夏令时校正 + 晚子时日柱口径。
 * `sect` 与八字 `BaziInput.sect` 同义：1（缺省）= 23:00 起算次日日柱；2 = 晚子时（23:00–24:00）日柱仍算当天。
 * 注意：六爻默认（缺省）沿用 23 点换日（与八字默认 sect=2 不同），需要对齐时显式传 sect。
 */
export interface GuaPillarOptions extends SolarCorrectionOptions {
    sect?: 1 | 2;
}
/** 所有工具输出统一携带的免责声明。 */
export declare const DISCLAIMER = "\u4F20\u7EDF\u5386\u6CD5\u4E0E\u547D\u7406\u5185\u5BB9\u4EC5\u4F9B\u53C2\u8003\u4E0E\u5A31\u4E50\uFF0C\u4E0D\u6784\u6210\u4EFB\u4F55\u4E13\u4E1A\u5EFA\u8BAE\u3002\u5B9C\u5FCC\u6570\u636E\u7531\u5F00\u6E90\u4E07\u5E74\u5386\u5E93\u6574\u7406\uFF0C\u53EF\u80FD\u4E0E\u5176\u4ED6\u9EC4\u5386\u7248\u672C\u5B58\u5728\u51FA\u5165\u3002";
/** 择日扫描的日期上限：黄历词条是按天的，超过两个月的扫描对模型没有意义。 */
export declare const PICK_MAX_DAYS = 62;
/** 择日返回明细的上限：超过 40 条命中说明范围内吉日很密，列表没必要全给。 */
export declare const PICK_MAX_LISTED = 40;
/** forward 模式向后扫描的天数上限（返回值有 limit 封顶，token 可控，所以范围可以放宽）。 */
export declare const PICK_FORWARD_MAX_DAYS = 180;
/** forward 模式默认命中上限。 */
export declare const PICK_FORWARD_DEFAULT_LIMIT = 5;
/**
 * 两个 YYYY-MM-DD 之间的整天数（to - from），返回负数表示 to 在 from 之前。
 *
 * 用 Date.UTC 构造再相减，避开本机时区与夏令时：黄历日期是"日历日"，不含时刻
 * 语义，用本地时间构造会在跨时区/夏令时切换时差出一天。日期非法直接抛错，
 * 由调用方决定是否兜底（客户端展示层一律 try/catch）。
 */
export declare function daysBetween(from: string, to: string): number;
/**
 * 把可选的 date 参数变成 Solar 对象。
 * 未提供 → 今天；提供 → 校验后构造（Solar.fromYmd 对 2 月 30 日这类日期会抛错）。
 */
/** 起卦/起课用的「标准时刻」（0.14.0）：钟表日期 + 小时经真太阳时/夏令时校正后的结果。 */
export interface CastClock {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute: number;
    /** 真的发生了校正（经度不为 120°、触发夏令时回拨或启用均时差）时才存在 */
    adjustment?: import('./types.js').SolarTimeAdjustment;
}
/**
 * 起卦/起课时刻校正（0.14.0）：把「钟表日期 + 小时」换算成排盘用的标准时刻。
 *
 * 与 buildBazi 同一口径：先还原夏令时（1986–1991 夏季默认回拨 60 分钟，与 bazi_chart 一致），
 * 再按经度修正，可选叠加均时差。不给 options 时只有夏令时回拨会生效——跨日时日期一起退。
 * 未指定 hour 且按「此刻」起卦时，带上当前分钟，避免经度校正后落在时辰边界却判错。
 */
export declare function castClockOf(date: string | undefined, hour: number | undefined, options?: SolarCorrectionOptions): CastClock;
/** 起卦时刻 → Solar 对象（0.14.0，梅花易数 / 小六壬用）。 */
export declare function castSolar(date: string | undefined, hour: number | undefined, options?: SolarCorrectionOptions): {
    solar: any;
    clock: CastClock;
};
/**
 * 取起卦时的日干（0.7.0，六爻起六神用）。
 *
 * 六爻的日辰以**子时换日**：23:00 起已算次日，因此必须用 getDayGanExact()。
 * 注意不能复用 resolveSolar——它只取年月日，时分被丢掉后退化成 0 点，
 * Exact 也就无从判断子时，23:30 起卦会拿到当天（而非次日）的日干，六神整盘偏移一格。
 *
 * @param date 公历 YYYY-MM-DD，缺省今天
 * @param hour 小时 0-23，缺省当前小时（仅缺省日期时有意义）
 * @param options 真太阳时/夏令时校正（0.14.0）：给了经度按校正后的时刻取日干
 */
export declare function dayGanOf(date?: string, hour?: number, options?: GuaPillarOptions): string;
/**
 * 起卦时刻的月建 / 日辰干支（与 dayGanOf 同一精确口径）：
 * - `dayGanZhi` 用 `getDayInGanZhiExact()`（23 点晚子时换日，与 `getDayGanExact()` 同源，
 *   保证天干、地支、旬空、六神同属一个日柱，不会在 23:00–24:00 出现干是次日、支是当天的错位）；
 * - `monthGanZhi` 用 `getMonthInGanZhiExact()`（按十二「节」精确到交节时刻换月柱，如惊蛰交节后才换卯月），
 *   与六爻月建口径一致；`dayGan` 直接取 `dayGanZhi[0]`。
 */
export declare function guaPillarsOf(date?: string, hour?: number, options?: GuaPillarOptions): {
    dayGan: string;
    dayGanZhi: string;
    monthGanZhi: string;
};
export declare function resolveSolar(date: string | undefined, label: string): any;
/** buildAlmanac 的可选行为开关（0.5.0）。 */
export interface BuildAlmanacOptions {
    /**
     * 开启后附加 devHints（程序员视角：宜忌词条 → 开发动作）。
     * 默认关闭，保证既有调用方的输出形状不变；只有词条命中映射表时才挂字段。
     */
    developerView?: boolean;
}
/** 生成单日完整黄历数据。date 未提供时取今天；hour 提供时附该时辰完整宜忌；event 提供时附单事项判定。 */
export declare function buildAlmanac(date: string | undefined, hour?: number, event?: string, options?: BuildAlmanacOptions): import('./types.js').AlmanacDay;
/** 单日节令/节日速查（0.16.0 年度回顾用）：只取节气名与节日名，不算宜忌/时辰。 */
export interface DayOccasion {
    date: string;
    jieQi: string;
    /** 主表节日 + 其他节日（含民俗节日名），去重 */
    festivals: string[];
}
export declare function dayOccasionOf(date: string): DayOccasion;
/**
 * 区间内的节气列表（0.46.0「即将到来」与 .ics 导出用）。
 * 返回 from..to（含两端）内的节气日 `{ date, name }`，按日期升序；非法日期或 from > to 返回空数组。
 * 走 `getNextJieQi()` 跳跃式推进（约 24 次/年），不逐日扫描，所以长区间也很便宜。
 */
export declare function jieQiBetween(from: string, to: string): {
    date: string;
    name: string;
}[];
/** 区间黄历的最大天数：再长就该用择吉日或按月看，一天天列出来模型也读不完。 */
export declare const RANGE_MAX_DAYS = 7;
/**
 * 连续多日的精简黄历（0.6.0）。
 *
 * 复用 buildAlmanac 保证与单日工具口径一致（同一天在两边给出的宜忌必须相同），
 * 再逐日裁掉时辰格/纳音/星宿等只在"单日深看"时才需要的字段。
 * days 非法时抛错，由工具层转成友好提示。
 */
export declare function buildRange(startDate: string | undefined, days: number, options?: BuildAlmanacOptions): import('./types.js').RangeResult;
/**
 * 五档判定（对照 zeri-mcp 的 checkDate 语义，馀事勿取日显式判"不宜"）：
 * - 忌/宜：当日忌/宜列表直接含目标词条（忌优先——两表同提时按更严格的一档）；
 * - 不宜：宜为"馀事勿取"或忌为"诸事不宜"——黄历未认可任何正经事项；
 * - 未明确：两表都没提到该事项（黄历无表态）；
 * - 未收录：事项不在词条表与别名映射里。
 * hour 同时给出时附该时辰宜忌的复核（hourCheck），当日判定与时辰判定分开呈现。
 */
export declare function judgeEvent(day: import('./types.js').AlmanacDay, event: string, hour?: number): import('./types.js').EventVerdict;
/**
 * 2020–2030 扫描得到的宜词条全集（构建期探测固化）。
 * 末尾的 "无" / "馀事勿取" / "诸事不宜" 是占位词，不参与事项匹配。
 */
export declare const ALMANAC_TERMS: readonly string[];
/** 事项匹配结果：命中的黄历词条集合（保持发现顺序）。 */
export interface ResolvedEvent {
    terms: string[];
}
/**
 * 把用户的事项描述解析成黄历词条集合。
 * 三级匹配：① 本身就是标准词条；② 别名表（请求包含别名也算命中）；
 * ③ 与标准词条互为子串。全失败返回空数组。
 */
export declare function resolveEvent(input: string): ResolvedEvent;
/** pickDays 的选项（0.3.0 起选项式：日期可省 → forward 模式）。 */
export interface PickOptions {
    /** 事项（口语词或标准词条） */
    event: string;
    /** 显式范围起点；不给 = forward 模式（两个必须同时给） */
    startDate?: string;
    /** 显式范围终点（含）；不给 = forward 模式（两个必须同时给） */
    endDate?: string;
    /** 择日对象生肖，剔除当日冲该生肖的日子 */
    zodiac?: string;
    /** 只保留周六/日的命中（婚嫁等需要亲友到场的场景） */
    weekendOnly?: boolean;
    /** forward 模式命中上限（1-10，默认 5）；range 模式忽略（按 40 上限截断） */
    limit?: number;
}
/**
 * 择吉日扫描。两种模式：
 * - range：显式 [startDate, endDate] 闭区间（≤62 天），返回全部命中（明细上限 40 条）；
 * - forward（0.3.0）：日期省略时从今天向后扫最多 180 天，凑满 limit（默认 5）个命中即停，
 *   rangeStart/rangeEnd/totalDays 反映实际扫过的区间。
 * zodiac/weekendOnly 两种模式都生效；事项未收录时 matchedEvent=false 且不扫描。
 */
export declare function pickDays(options: PickOptions): import('./types.js').PickResult;
export interface BaziInput {
    year: number;
    month: number;
    day: number;
    hour?: number;
    minute?: number;
    /** 输入历法：solar（默认）| lunar。农历闰月用负数月份（如 2023 年闰二月 → -2）。 */
    calendar?: 'solar' | 'lunar';
    /** 提供性别才排大运（起运方向由性别 + 年干阴阳决定）。 */
    gender?: 'male' | 'female';
    /** 子时流派：1 = 23:00 起算次日日柱；2 = 晚子时日柱仍算当天（库默认）。 */
    sect?: 1 | 2;
    /**
     * 当地经度（东经正、西经负），0.11.0 起支持真太阳时。
     * 给定时按「每偏离东经 120° 一度差 4 分钟」修正时辰；不给则按钟表时间。
     */
    longitude?: number;
    /** 夏令时：默认 auto（1986–1991 年夏季自动回拨 60 分钟）；off 表示用户已自行换算过。 */
    dst?: 'auto' | 'off';
    /** 是否在经度校正之上再叠加均时差（默认 false，与主流排盘口径一致）。 */
    equationOfTime?: boolean;
    /**
     * 附加流年（0.6.0）：需要 gender（流年挂在起运后的大运段上，没有大运就没有流年）。
     * 只输出客观干支/年龄/所属大运，不做吉凶判断。
     */
    liuNian?: boolean;
    /** 流年起始年份（公历），默认今年。 */
    liuNianFrom?: number;
    /** 流年条数 1-10，默认 10。 */
    liuNianCount?: number;
    /**
     * 附加流月（0.42.0）：**不需要 gender**（流月由流年干支与十二「节」交节决定，不依赖大运）。
     * 返回 targetYear 年立春至次年立春前共 12 个流月的干支、十神与精确起止交节时刻，不含吉凶判断。
     */
    liuYue?: boolean;
    /** 流月所属流年的公历年（立春为界），默认今年（当前公历年）。 */
    liuYueYear?: number;
    /** 附称骨算命（0.6.0）：按年干支 + 农历月/日/时折钱相加，只给重量不算命。 */
    boneWeight?: boolean;
    /** 附合婚比对（0.6.0）：对方生辰；只输出地支关系与五行分布，不打分。 */
    partner?: {
        year: number;
        month: number;
        day: number;
        hour?: number;
        minute?: number;
        calendar?: 'solar' | 'lunar';
    };
    /** 附紫微斗数排盘（0.6.0）：命身宫/五行局/十二宫/主星四化；0.40.0 起含庙旺、四层十二神、大限流年小限、自化飞星。 */
    ziwei?: boolean;
    /**
     * 紫微闰月口径（0.14.0）：split 折中法（默认）| current 全按本月 | next 全按下月。
     * 仅 ziwei: true 且生月为闰月时生效；不传与 0.13.0 行为一致。
     */
    ziweiLeapMonth?: ZiweiLeapMonthRule;
    /** 紫微流年目标公历年（0.40.0，可选，默认当前年）：决定 liuNian / xiaoXian 输出。 */
    ziweiYear?: number;
}
/**
 * 收集指定流年的 12 个流月（0.42.0）：从 targetYear 年「立春」交节时刻起到次年「立春」交节时刻前，
 * 依次按十二「节」（立春、惊蛰、清明、立夏、芒种、小暑、立秋、白露、寒露、立冬、大雪、小寒）换月。
 *
 * 口径要点：
 * - **按节换月，不按农历初一换月**（惊蛰换卯月，不是二月初一换卯月），与八字月柱同口径；
 * - 区间左闭右开：交节时刻起算入本流月，下一「节」交节时刻起算入下一流月；
 * - 月干支用交节后 2 分钟的 `getMonthInGanZhiExact()` 取（避免卡在交节整分边界），与五虎遁结果一致；
 * - 十神取流月天干对日主天干的 `LunarUtil.SHI_SHEN`（与 buildBazi 十神表同源）；
 * - 不需要 gender（不依赖大运），只给客观数据，不含吉凶判断。
 */
export declare function collectLiuYue(targetYear: number, dayGan: string, birthSolarYear: number): {
    year: number;
    ganZhi: string;
    items: import('./types.js').LiuYueItem[];
};
/** 排八字。历法/日期/时辰校验失败抛友好错误；性别给定时附起运与大运。 */
export declare function buildBazi(input: BaziInput): import('./types.js').BaziChart;
/**
 * 紫微排盘（0.11.0）：按「公历日期 + 钟表时刻」起盘，内部先做真太阳时/夏令时校正。
 *
 * 为什么不复用 buildBazi 的 ziwei 分支：面板只要紫微盘，走八字整条链路要顺带算大运、
 * 五行统计、藏干等一堆用不上的东西。这里直接取校正后的农历年月日调 buildZiwei。
 *
 * 关键：`hourOrdinal` 必须用**校正后**的小时——真太阳时把 13:05 拉到 12:55 时，
 * 命宫会跟着变，这正是校正的意义所在。
 */
export declare function buildZiweiAtClock(input: {
    year: number;
    month: number;
    day: number;
    hour: number;
    minute?: number;
    longitude?: number;
    dst?: 'auto' | 'off';
    /** 闰月口径（0.14.0）：split 折中法（默认）| current 全按本月 | next 全按下月 */
    leapMonthRule?: ZiweiLeapMonthRule;
    /** 性别（0.40.0）：长生、博士十二神顺逆用 */
    gender?: 'male' | 'female';
    /** 流年目标公历年（0.40.0，可选，默认当前年）：决定 liuNian / xiaoXian 输出 */
    ziweiYear?: number;
}): import('./types.js').ZiweiChart;
/** 生肖的合法取值（fortune_draw 的 zodiac 参数用）。 */
export declare const ZODIAC_LIST: readonly string[];
/** 从 "子鼠" 式对照取生肖名。 */
export declare function zodiacLabel(zodiac: string): string;
