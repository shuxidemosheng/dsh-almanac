/**
 * 盘面速览 / 证据卡（2026-12-31）。
 *
 * 把一次占卜/排盘的「盘面事实」与「依据（规则 / 口径 / 来源）」整理成一张可核对、可复制的卡片：
 * - rows：一眼能看的事实（卦名 / 动爻 / 世应 / 体用 / 落宫 / 命宫主星 / 流年等）；
 * - basis：这些事实怎么来的（起卦数值约定、京房八变、纳甲六亲六神规则、梅花取数、小六壬顺数、
 *   紫微农历年与闰月口径、对拍底本、灵签签库与随机方式）。
 * 只复述事实与规则，不判吉凶、不做解读（解读交给「怎么读」与「发给模型解读」）。
 *
 * 纯函数、无 DOM 依赖：客户端面板直接渲染，测试也能直接断言。
 */
import type { FortuneSign, LiuyaoResult, MeihuaResult, XiaoLiuRenResult, ZiweiChart } from './types.js';
export interface EvidenceRow {
    label: string;
    value: string;
}
export interface EvidenceCard {
    /** 卡片标题，如「六爻 · 盘面速览」 */
    title: string;
    /** 速览行：盘面事实（label: value） */
    rows: EvidenceRow[];
    /** 依据：每条事实的规则 / 口径 / 来源 */
    basis: string[];
    /** 可复制纯文本：标题 + 速览行 + 依据 */
    text: string;
}
/** 六爻 · 盘面速览。 */
export declare function liuyaoEvidenceCard(result: LiuyaoResult): EvidenceCard;
/** 梅花易数 · 盘面速览。 */
export declare function meihuaEvidenceCard(result: MeihuaResult): EvidenceCard;
/** 小六壬 · 盘面速览。 */
export declare function xiaoliurenEvidenceCard(result: XiaoLiuRenResult): EvidenceCard;
/** 紫微盘面速览的输入上下文（面板上有、ZiweiChart 里没有的展示信息）。 */
export interface ZiweiEvidenceContext {
    /** 公历出生日期 YYYY-MM-DD */
    date?: string;
    /** 出生小时（字符串或数字，原样展示） */
    hour?: string | number;
    /** male / female */
    gender?: string;
    /** split / current / next */
    leapRule?: string;
}
/** 紫微斗数 · 盘面速览。 */
export declare function ziweiEvidenceCard(chart: ZiweiChart, context?: ZiweiEvidenceContext): EvidenceCard;
/** 观音灵签 · 签面速览。 */
export declare function lingqianEvidenceCard(sign: FortuneSign, question?: string, direction?: string): EvidenceCard;
