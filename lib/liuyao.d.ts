import type { LiuyaoResult, SolarTimeAdjustment } from './types.js';
/** 起卦月建 / 日辰干支（可选，提供后输出旬空、月破、逢日冲、月令旺相休囚死客观标记）。 */
export interface LiuyaoPillars {
    /** 月建干支（如 "庚子"）：按十二「节」精确到交节时刻换月 */
    monthGanZhi?: string;
    /** 日辰干支（如 "戊寅"）：23 点晚子时换日，其天干须与 dayGan 参数一致 */
    dayGanZhi?: string;
}
/**
 * 由日柱干支求旬空二支（如 "甲戌" → ["申", "酉"]）。
 *
 * 原理：十天干配十二地支，每旬以甲日起头共十天，天干用完一轮，地支还剩两位配不上，
 * 这两位就是「旬空」。六十甲子序号 j 中，天干索引 j % 10 恰好等于旬内偏移（甲日 0、乙日 1…），
 * 所以旬首序号 j0 = j - (j % 10)，旬首地支序 = j0 % 12（甲子 0→子、甲戌 10%12→戌、甲申 20%12→申…）；
 * 该旬从旬首地支顺数用掉偏移 0..9 共 10 位，剩下偏移 10、11 的两位即旬空。
 */
export declare function xunKongBranchesOf(dayGanZhi: string): [string, string];
/**
 * 起卦并装卦。
 *
 * @param values 六爻数值（6-9），自初爻至上爻；省略则由程序摇卦
 * @param dayGan 日干，用于起六神（甲乙青龙、丙丁朱雀、戊勾陈、己螣蛇、庚辛白虎、壬癸玄武）
 * @param solarTime 真太阳时/夏令时校正摘要（0.14.0）：调用方按校正后的日辰取 dayGan 时一并传入，仅用于展示
 * @param pillars 可选月建/日辰干支（0.42.0）：提供月建干支时标 `yueState`/`yuePo`；提供日辰干支时标 `riChong`/`xunKong`
 *   （其天干须等于 `dayGan`，否则抛错防止日辰与六神不一致）。不传则不挂新字段，完全兼容旧调用。
 */
export declare function buildLiuyao(values?: readonly number[], dayGan?: string, solarTime?: SolarTimeAdjustment, pillars?: LiuyaoPillars): LiuyaoResult;
