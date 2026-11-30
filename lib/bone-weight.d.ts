import type { BoneWeightResult } from './types.js';
/**
 * 计算骨重。
 *
 * @param yearGanZhi 出生年干支（如 "癸亥"），来自八字年柱
 * @param lunarMonth 农历月 1-12（闰月调用方应传绝对值）
 * @param lunarDay   农历日 1-30
 * @param hour       出生小时 0-23；缺省按 12 点（午时）计，与八字时柱占位口径一致
 */
export declare function buildBoneWeight(yearGanZhi: string, lunarMonth: number, lunarDay: number, hour: number | undefined): BoneWeightResult;
