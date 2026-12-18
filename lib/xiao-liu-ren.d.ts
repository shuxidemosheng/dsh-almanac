import type { SolarCorrectionOptions } from './solar-time.js';
import type { XiaoLiuRenResult } from './types.js';
/** 十二时辰地支（下标 0 = 子时）。 */
export declare const HOUR_BRANCHES: readonly ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
/** 六神名（供 schema enum / 展示用）。 */
export declare const XLR_DEITY_NAMES: readonly string[];
/**
 * 小时 → 时辰序号（子=1 … 亥=12）。
 *
 * 23 点与 0 点同属子时：`(hour + 1) % 24` 把 23 点折回 0，再按每两小时一个时辰取整。
 */
export declare function hourBranchOrdinal(hour: number): number;
/** 时辰地支名，如 "午时"。 */
export declare function hourBranchName(hour: number): string;
/**
 * 起课。date 缺省为今天，hour 缺省为当前小时（0-23）。
 *
 * 农历月日取自 lunar-javascript；闰月返回负数（如闰二月 = -2），取绝对值按本月计。
 * 0.14.0 起可传 options（真太阳时/夏令时校正）：给了经度按校正后的时刻起课，跨日跨时辰跟着变。
 */
export declare function buildXiaoLiuRen(date?: string, hour?: number, options?: SolarCorrectionOptions): XiaoLiuRenResult;
