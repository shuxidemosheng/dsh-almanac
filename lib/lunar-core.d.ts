/** 所有工具输出统一携带的免责声明。 */
export declare const DISCLAIMER = "\u4F20\u7EDF\u5386\u6CD5\u4E0E\u547D\u7406\u5185\u5BB9\u4EC5\u4F9B\u53C2\u8003\u4E0E\u5A31\u4E50\uFF0C\u4E0D\u6784\u6210\u4EFB\u4F55\u4E13\u4E1A\u5EFA\u8BAE\u3002\u5B9C\u5FCC\u6570\u636E\u7531\u5F00\u6E90\u4E07\u5E74\u5386\u5E93\u6574\u7406\uFF0C\u53EF\u80FD\u4E0E\u5176\u4ED6\u9EC4\u5386\u7248\u672C\u5B58\u5728\u51FA\u5165\u3002";
/** 择日扫描的日期上限：黄历词条是按天的，超过两个月的扫描对模型没有意义。 */
export declare const PICK_MAX_DAYS = 62;
/** 择日返回明细的上限：超过 40 条命中说明范围内吉日很密，列表没必要全给。 */
export declare const PICK_MAX_LISTED = 40;
/** 生成单日完整黄历数据。date 未提供时取今天；hour 提供时附该时辰完整宜忌。 */
export declare function buildAlmanac(date: string | undefined, hour?: number): import('./types.js').AlmanacDay;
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
/** 逐日扫描 [start, end] 闭区间，筛出"宜"含任一目标词条的日子；zodiac 给定时剔除冲煞日。 */
export declare function pickDays(event: string, start: string, end: string, zodiac?: string): import('./types.js').PickResult;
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
}
/** 排八字。历法/日期/时辰校验失败抛友好错误；性别给定时附起运与大运。 */
export declare function buildBazi(input: BaziInput): import('./types.js').BaziChart;
/** 生肖的合法取值（fortune_draw 的 zodiac 参数用）。 */
export declare const ZODIAC_LIST: readonly string[];
/** 从 "子鼠" 式对照取生肖名。 */
export declare function zodiacLabel(zodiac: string): string;
