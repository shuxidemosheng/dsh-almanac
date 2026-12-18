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
/** 六爻：本卦/变卦、动爻、世应、六爻纳甲六亲六神。 */
export declare function liuyaoAskPrompt(result: LiuyaoResult): string;
/** 梅花易数：本互变三卦、体用、动爻、起卦数。 */
export declare function meihuaAskPrompt(result: MeihuaResult): string;
/** 小六壬：落宫、断语、三步推演轨迹。 */
export declare function xiaoliurenAskPrompt(result: XiaoLiuRenResult): string;
/** 紫微斗数：命身宫/五行局/十二宫星曜与四化。 */
export declare function ziweiAskPrompt(chart: ZiweiChart): string;
/** 观音灵签：签号/等级/签题/签诗/浅释/象辞/分项/所问。 */
export declare function lingqianAskPrompt(sign: FortuneSign, question?: string): string;
