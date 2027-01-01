/**
 * 占卜结果 → 发给模型的解读请求（0.25.0）。
 *
 * 纯函数：把盘面结果整理成一段自包含的提问文本，用户点「发给模型解读」或
 * 输入框旁的「占卜问」时，写入对话输入框并发送；模型据此解读，不再依赖
 * 用户复述盘面。
 *
 * 口径：只给盘面事实与读法框架，明确要求模型"不下吉凶结论、不替用户做决定"，
 * 与 SKILL / reading-guide 的边界一致。
 */
import type { FortuneSign, LiuyaoResult, MeihuaResult, XiaoLiuRenResult, ZiweiChart } from './types.js';
import type { PersonalDayInsight } from './my-almanac-core.js';
import type { PickPlanResult } from './pick-workbench-core.js';
import type { HourRhythm } from './hour-rhythm-core.js';
/** 询问方向选项（界面下拉与 prompt 共用一份，不两处维护）。 */
export declare const DIVINATION_DIRECTIONS: readonly ["综合", "财运", "事业", "感情", "健康", "学业", "出行"];
export type DivinationDirection = typeof DIVINATION_DIRECTIONS[number];
/** 问事类占卜的上下文：所问之事（可空）与询问方向（默认综合）。 */
export interface AskContext {
    question?: string;
    direction?: string;
}
/** 六爻：本卦/变卦、动爻、世应、六爻纳甲六亲六神。 */
export declare function liuyaoAskPrompt(result: LiuyaoResult, context?: AskContext, schoolReadingLines?: string[]): string;
/** 梅花易数：本互变三卦、体用、动爻、起卦数。 */
export declare function meihuaAskPrompt(result: MeihuaResult, context?: AskContext, schoolReadingLines?: string[]): string;
/** 小六壬：落宫、断语、三步推演轨迹。 */
export declare function xiaoliurenAskPrompt(result: XiaoLiuRenResult, context?: AskContext): string;
/** 紫微斗数：命身宫/五行局/十二宫星曜与四化。 */
export declare function ziweiAskPrompt(chart: ZiweiChart): string;
/** 观音灵签：签号/等级/签题/签诗/浅释/象辞/分项/所问/询问方向。 */
export declare function lingqianAskPrompt(sign: FortuneSign, question?: string, direction?: string): string;
/** 我的黄历（0.32.0）：把某日与本人/亲友的关系事实整理成发给模型的提问文本。 */
export declare function myAlmanacPrompt(insight: PersonalDayInsight): string;
/** 大事择日工作台（0.33.0）：把候选日与透明打分依据整理成发给模型的对比提问文本。 */
export declare function pickPlanAskPrompt(result: PickPlanResult): string;
/** 今日 12 时辰节律带（0.34.0）：整理成发给模型的「按传统时辰说法帮我安排今天」提问文本。 */
export declare function hourRhythmPrompt(rhythm: HourRhythm): string;
