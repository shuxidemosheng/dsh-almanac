/**
 * 紫微斗数排盘（0.6.0）。
 *
 * 实现范围（刻意收窄，理由见下）：
 *   定命宫/身宫、五行局、十二宫、十四主星（含庙旺利陷）、四化，
 *   以及左辅右弼、文昌文曲、天魁天钺、禄存、擎羊、陀罗、火星、铃星、地空、地劫、天马。
 *
 * 庙旺利陷（0.40.0）：只标十四主星；表取自 iztro 2.7.1（MIT）STARS_INFO 亮度表（全书派口径），
 * 按地支子起每星 12 字（庙/旺/得/利/平/不/陷）。辅煞星各派差异大，不标。
 *
 * **未实现**：大限流年、格局判断。这些不是"来不及"，是"没有可靠底本就不给"——
 * 一个看起来完整但错了几颗星的盘，比一个明确标注缺项的盘更糟。
 *
 * 排盘规则采用通行本（安命宫"寅起正月顺数、子时逆数"；紫微定位用"局数除日取商余、
 * 余偶顺行余奇逆行"的公式法，已与水二局/木三局的传统表逐项核对一致）。
 */
import type { ZiweiChart } from './types.js';
/** 闰月口径（0.14.0）：split = 折中法（默认）；current = 全按本月；next = 全按下月。 */
export type ZiweiLeapMonthRule = 'split' | 'current' | 'next';
/** 排盘输入：由调用方（lunar-core）从农历与干支算好后传入，本模块不碰历法。 */
export interface ZiweiInput {
    /**
     * 农历年干支，如 "戊寅"。
     *
     * 注意与八字不同：紫微以**正月初一**换年，八字以立春换年。
     * 春节后立春前的生辰两者年干支不同（如 2017-01-28 农历为丁酉，八字仍属丙申），
     * 传错会导致五虎遁、四化、禄存全部偏移。
     */
    yearGanZhi: string;
    /** 农历月 1-12（闰月时传本月数字，是否闰由 isLeapMonth 标明） */
    lunarMonth: number;
    /** 农历日 1-30 */
    lunarDay: number;
    /** 时辰序号 1-12（子=1） */
    hourOrdinal: number;
    /**
     * 农历月是否为闰月。
     *
     * 闰月归属是紫微的流派分歧点。默认采用通行的"折中法"：
     * 闰月**初一至十五按本月**排宫，**十六至三十按下月**排宫。
     * 这与 iztro 的 fixLeap=true 逐盘核对一致（2020 闰四月廿九 → 五月，
     * 2014 闰九月初五 → 九月）。具体用哪种口径由 `leapMonthRule` 决定。
     */
    isLeapMonth?: boolean;
    /**
     * 闰月口径（0.14.0，仅在 isLeapMonth 为 true 时生效）：
     * - `split`（默认，折中法）：初一至十五按本月、十六至三十按下月
     * - `current`：整个闰月都按本月
     * - `next`：整个闰月都按下月（闰腊月无下月，仍按十二月）
     */
    leapMonthRule?: ZiweiLeapMonthRule;
}
/**
 * 排盘。
 *
 * 宫位顺序：从命宫起，按 PALACES 顺序逆行排布十二宫。
 */
export declare function buildZiwei(input: ZiweiInput): ZiweiChart;
