/**
 * 每日一句古语池（0.4.0 打卡面用，0.4.1 扩到 200 条）。
 *
 * 全部为真实公版古籍短句（作者卒年远超保护期，无版权风险），不杜撰；
 * 按日期确定性取一条（hash(YYYY-MM-DD) → 下标），同日同句、跨端一致。
 * 200 条 ≈ 大半年不重样（hash 取余非顺序轮播，偶发提前重复属正常）。
 */
export interface DailyQuote {
    text: string;
    source: string;
}
declare const QUOTES: readonly DailyQuote[];
export { QUOTES as QUOTE_LIST };
export declare const QUOTE_COUNT: number;
/** 按日期确定性取一条古语：同日同句。 */
export declare function dailyQuote(date: string): DailyQuote;
