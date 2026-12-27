import type { SolarCorrectionOptions } from './solar-time.js';
import type { MeihuaResult } from './types.js';
/** 报数起卦的输入（0.38.0）。 */
export interface MeihuaNumberInput {
    /** 所报第一个数：定上卦 */
    upper: number;
    /** 所报第二个数：定下卦 */
    lower: number;
    /** 动爻是否加起卦时刻的时辰数（子 1 … 亥 12）——流派之别，默认不加 */
    addHour?: boolean;
}
/** 报数上限：再大的数取余结果也一样，设上限只为挡住离谱输入。 */
export declare const MEIHUA_NUMBER_MAX = 9999;
/**
 * 起卦：默认时间起卦；给 `cast` 则报数起卦。
 *
 * @param date 公历日期 YYYY-MM-DD，缺省今天
 * @param hour 小时 0-23，缺省当前
 * @param options 真太阳时/夏令时校正（0.14.0）：给了经度按校正后的时刻起卦（跨日、跨时辰会跟着变）
 * @param cast   报数起卦（0.38.0）：给了就按所报两数取卦；date/hour 只作起卦时刻的记录（addHour 时才参与动爻）
 */
export declare function buildMeihua(date?: string, hour?: number, options?: SolarCorrectionOptions, cast?: MeihuaNumberInput): MeihuaResult;
