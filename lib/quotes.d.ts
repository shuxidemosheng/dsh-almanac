/**
 * 每日一句古语池（0.4.0 打卡面用）。
 *
 * 全部为真实公版古籍短句（作者卒年远超保护期，无版权风险），不杜撰；
 * 按日期确定性取一条（hash(YYYY-MM-DD) → 下标），同日同句、跨端一致。
 */
export interface DailyQuote {
    text: string;
    source: string;
}
/** 按日期确定性取一条古语：同日同句。 */
export declare function dailyQuote(date: string): DailyQuote;
/** 古语池大小（测试与调试用）。 */
export declare const QUOTE_COUNT: number;
