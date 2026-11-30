import type { CompatibilityResult } from './types.js';
/**
 * 比对双方八字。
 *
 * @param self 本方：年柱、日柱与五行计数
 * @param partner 对方：同上
 */
export declare function compareCompatibility(self: {
    year: string;
    day: string;
    wuXingCounts: Record<string, number>;
}, partner: {
    year: string;
    day: string;
    wuXingCounts: Record<string, number>;
}): CompatibilityResult;
