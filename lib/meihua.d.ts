import type { SolarCorrectionOptions } from './solar-time.js';
import type { MeihuaResult } from './types.js';
/**
 * 时间起卦。
 *
 * @param date 公历日期 YYYY-MM-DD，缺省今天
 * @param hour 小时 0-23，缺省当前
 * @param options 真太阳时/夏令时校正（0.14.0）：给了经度按校正后的时刻起卦（跨日、跨时辰会跟着变）
 */
export declare function buildMeihua(date?: string, hour?: number, options?: SolarCorrectionOptions): MeihuaResult;
