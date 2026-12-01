import type { LiuyaoResult } from './types.js';
/**
 * 起卦并装卦。
 *
 * @param values 六爻数值（6-9），自初爻至上爻；省略则由程序摇卦
 * @param dayGan 日干，用于起六神（甲乙青龙、丙丁朱雀、戊勾陈、己螣蛇、庚辛白虎、壬癸玄武）
 */
export declare function buildLiuyao(values?: readonly number[], dayGan?: string): LiuyaoResult;
