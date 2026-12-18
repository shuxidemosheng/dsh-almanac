import type { LiuyaoResult, SolarTimeAdjustment } from './types.js';
/**
 * 起卦并装卦。
 *
 * @param values 六爻数值（6-9），自初爻至上爻；省略则由程序摇卦
 * @param dayGan 日干，用于起六神（甲乙青龙、丙丁朱雀、戊勾陈、己螣蛇、庚辛白虎、壬癸玄武）
 * @param solarTime 真太阳时/夏令时校正摘要（0.14.0）：调用方按校正后的日辰取 dayGan 时一并传入，仅用于展示
 */
export declare function buildLiuyao(values?: readonly number[], dayGan?: string, solarTime?: SolarTimeAdjustment): LiuyaoResult;
