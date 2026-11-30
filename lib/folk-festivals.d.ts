/**
 * 农历民俗节日（0.6.0）：补 lunar-javascript `getOtherFestivals()` 的"这天干什么"。
 *
 * 库只给名称（人日、上巳节、寒衣节…），对多数人等于没给；这里补一句习俗说明。
 * 只收日期固定、习俗明确、且确实有人过的节日——库里的分龙节、会龙节、天灸日、
 * 五谷母节、十成节、正月晦、驱傩日、隔开日地方性太强，收了只是噪音；
 * 春社、秋社、寒食节的日期本就不是固定农历日（分别是立春/立秋后第五个戊日、
 * 冬至后一百零五日），库按固定日给出，这里宁可不用也不跟着错。
 */
import type { FolkFestivalInfo } from './types.js';
/**
 * 从库返回的次要节日名里挑出有说明的，按原顺序输出。
 * 没有说明的一律丢弃：只列名字对用户没有信息量。
 */
export declare function folkFestivalsOf(names: readonly string[]): FolkFestivalInfo[];
/** 已覆盖的节日名（供测试与文档核对）。 */
export declare const FOLK_FESTIVAL_NAMES: readonly string[];
