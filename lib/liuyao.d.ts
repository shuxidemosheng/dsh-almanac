import type { LiuyaoResult } from './types.js';
/**
 * 起卦。
 *
 * @param values 六爻数值（6-9），自初爻至上爻；省略则由程序摇卦
 */
export declare function buildLiuyao(values?: readonly number[]): LiuyaoResult;
