import type { MeihuaResult } from './types.js';
export declare const MEIHUA_READING_SCHOOL = "\u300A\u6885\u82B1\u6613\u6570\u00B7\u4F53\u7528\u603B\u8BC0\u300B\u53E3\u5F84";
export declare const MEIHUA_READING_SOURCE = "\u539F\u6587\u636E\u7EF4\u57FA\u6587\u5E93\u300A\u6885\u82B1\u6613\u6570\u300B\u5377\u4E8C\u3008\u4F53\u7528\u603B\u8BC0\u3009\uFF08\u516C\u6709\u9886\u57DF\uFF1B\u7E41\u8F6C\u7B80\uFF0C\u8F6C\u5F55\u672C\u300C\u5E72\u300D\u5B57\u6309\u300C\u4E7E\u300D\u8BFB\uFF09";
export declare const MEIHUA_READING_DISCLAIMER = "\u4EE5\u4E0A\u662F\u6309\u300A\u6885\u82B1\u6613\u6570\u00B7\u4F53\u7528\u603B\u8BC0\u300B\u7684\u89C4\u5219\u5BF9\u672C\u6B21\u5366\u8C61\u7684\u5957\u7528\u7ED3\u679C\uFF0C\u5C5E\u4F20\u7EDF\u6C11\u4FD7\u89E3\u8BFB\uFF0C\u4E0D\u662F\u5BF9\u4E8B\u5B9E\u6216\u672A\u6765\u7684\u9884\u6D4B\uFF0C\u4E5F\u4E0D\u6784\u6210\u51B3\u7B56\u4F9D\u636E\u3002";
type Season = '春' | '夏' | '秋' | '冬' | '四季月';
/** 他卦（用卦/体互/用互/变卦）与体卦的五行关系。 */
export type RelationToTi = '生体' | '克体' | '比和' | '体生' | '体克';
/** 体卦与用卦之间的关系类型（决定总诀吉凶句）。 */
export type TiYongRelation = '用生体' | '用克体' | '比和' | '体生用' | '体克用';
export interface OtherGua {
    label: '用卦' | '体互' | '用互' | '变卦';
    trigram: string;
    wuXing: string;
    relation: RelationToTi;
}
export interface MeihuaSchoolReading {
    school: string;
    monthBranch: string;
    season: Season;
    tiQi: '盛' | '衰' | '平';
    others: OtherGua[];
    tiDang: number;
    yongDang: number;
    tendency: 'good' | 'bad' | 'mixed';
    summary: string[];
    details: string[];
    basis: string[];
    disclaimer: string;
}
/** 由起卦时刻（result.solarText + result.hour）取月建地支（按节气交节精确换月，与六爻月建同口径）。 */
export declare function meihuaMonthBranchOf(result: Pick<MeihuaResult, 'solarText' | 'hour'>): string;
/**
 * 生成梅花流派参考（永远有值：月建可由 solarText + hour 还原）。
 *
 * @param result buildMeihua 的结果（时间起卦与报数起卦均可）
 */
export declare function meihuaSchoolReading(result: MeihuaResult): MeihuaSchoolReading;
/** 把梅花流派参考整理成给模型 / 文本渲染用的行。 */
export declare function meihuaReadingLines(reading: MeihuaSchoolReading): string[];
export {};
