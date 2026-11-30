import type { MeihuaResult } from './types.js';
/**
 * 时间起卦。
 *
 * @param date 公历日期 YYYY-MM-DD，缺省今天
 * @param hour 小时 0-23，缺省当前
 */
export declare function buildMeihua(date?: string, hour?: number): MeihuaResult;
