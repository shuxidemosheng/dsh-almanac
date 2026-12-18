/**
 * 占卜盘面「怎么读」文案层（0.24.0）。
 *
 * 纯函数、不依赖 DOM：输入盘面结果，输出分节的读法说明，供占卜面板的
 * 「怎么读」折叠区（默认收起）渲染，单测直接打这里。
 *
 * 口径纪律：
 * - 只讲"传统上怎么看"（体用生克、世应、六亲取用、十二宫、四化象意等），
 *   并列指出流派差异，不下吉凶结论、不给决策建议；
 * - 引用盘面真实数据（卦名、世应爻位、体用关系、命宫地支、四化落星等），
 *   让用户能把说明对回盘面，而不是泛泛而谈；
 * - 末尾固定带边界说明，与 SKILL / README 的"仅供参考、娱乐"口径一致。
 */
import type { LiuyaoResult, MeihuaResult, XiaoLiuRenResult, ZiweiChart } from './types.js';
export interface GuideSection {
    heading: string;
    text: string;
}
/** 问事类盘面的上下文（0.26.0）：所问之事与询问方向；不传时保持原有读法框架。 */
export interface GuideContext {
    question?: string;
    direction?: string;
}
/** 六爻：本卦/变卦、动爻、世应、六亲取用、六神。 */
export declare function liuyaoGuide(result: LiuyaoResult, context?: GuideContext): GuideSection[];
/** 梅花易数：本互变三卦、体用生克、动爻。 */
export declare function meihuaGuide(result: MeihuaResult, context?: GuideContext): GuideSection[];
/** 小六壬：六神含义、三步顺数、断语口径。 */
export declare function xiaoliurenGuide(result: XiaoLiuRenResult, context?: GuideContext): GuideSection[];
/** 紫微斗数：十二宫、命身宫、四化、主星象意、三方四正。 */
export declare function ziweiGuide(chart: ZiweiChart): GuideSection[];
