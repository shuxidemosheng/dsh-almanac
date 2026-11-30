/**
 * 紫微斗数排盘（0.6.0）。
 *
 * 实现范围（刻意收窄，理由见下）：
 *   定命宫/身宫、五行局、十二宫、十四主星、四化，
 *   以及左辅右弼、文昌文曲、天魁天钺、禄存、擎羊、陀罗。
 *
 * **未实现**：火星铃星与地空地劫（各家起法差异大，容易排错却无从核对）、
 * 星曜庙旺利陷、大限流年、格局判断。这些不是"来不及"，是"没有可靠底本就不给"——
 * 一个看起来完整但错了几颗星的盘，比一个明确标注缺项的盘更糟。
 *
 * 排盘规则采用通行本（安命宫"寅起正月顺数、子时逆数"；紫微定位用"局数除日取商余、
 * 余偶顺行余奇逆行"的公式法，已与水二局/木三局的传统表逐项核对一致）。
 */
import type { ZiweiChart } from './types.js';
/** 排盘输入：由调用方（lunar-core）从农历与干支算好后传入，本模块不碰历法。 */
export interface ZiweiInput {
    /** 年干支，如 "戊寅" */
    yearGanZhi: string;
    /** 农历月 1-12（闰月已取绝对值） */
    lunarMonth: number;
    /** 农历日 1-30 */
    lunarDay: number;
    /** 时辰序号 1-12（子=1） */
    hourOrdinal: number;
}
/**
 * 排盘。
 *
 * 宫位顺序：从命宫起，按 PALACES 顺序逆行排布十二宫。
 */
export declare function buildZiwei(input: ZiweiInput): ZiweiChart;
