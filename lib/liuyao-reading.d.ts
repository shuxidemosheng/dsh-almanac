import type { LiuyaoResult } from './types.js';
export declare const LIUYAO_READING_SCHOOL = "\u300A\u589E\u5220\u535C\u6613\u300B\uFF08\u91CE\u9E64\u8001\u4EBA\u8457\u3001\u674E\u6587\u8F89\u589E\u5220\uFF09\u53E3\u5F84";
export declare const LIUYAO_READING_SOURCE = "\u539F\u6587\u636E\u7EF4\u57FA\u6587\u5E93\u300A\u589E\u522A\u535C\u6613\u300B\u8F6C\u5F55\u672C\uFF08\u7E41\u8F6C\u7B80\uFF1B\u8F6C\u5F55\u672C\u81EA\u8FF0\u672A\u7ECF\u7CBE\u6821\uFF0C\u5F15\u7528\u8BF7\u4EE5\u7EB8\u672C\u4E3A\u51C6\uFF09";
export declare const LIUYAO_READING_DISCLAIMER = "\u4EE5\u4E0A\u662F\u6309\u300A\u589E\u5220\u535C\u6613\u300B\u7684\u89C4\u5219\u5BF9\u672C\u6B21\u5366\u8C61\u7684\u5957\u7528\u7ED3\u679C\uFF0C\u5C5E\u4F20\u7EDF\u6C11\u4FD7\u89E3\u8BFB\uFF0C\u4E0D\u662F\u5BF9\u4E8B\u5B9E\u6216\u672A\u6765\u7684\u9884\u6D4B\uFF0C\u4E5F\u4E0D\u6784\u6210\u51B3\u7B56\u4F9D\u636E\uFF1B\u4E66\u4E2D\u540C\u7C7B\u5366\u8C61\u7684\u5E94\u9A8C\u8BB0\u8F7D\u5E76\u4E0D\u4E00\u81F4\u3002";
/** 地支六合：子丑、寅亥、卯戌、辰酉、巳申、午未（单测会用 ganzhi-utils.branchRelation 交叉核对）。 */
export declare const LIU_HE: Readonly<Record<string, string>>;
/** 地支六冲：子午、丑未、寅申、卯酉、辰戌、巳亥（同上交叉核对）。 */
export declare const LIU_CHONG: Readonly<Record<string, string>>;
export type ReadingTendency = 'good' | 'bad' | 'mixed' | 'multi';
/** 一个被选中的用神（按方向可能取一爻，也可能两类并列，如感情未提供性别时妻财、官鬼并列）。 */
export interface YongItem {
    key: string;
    label: string;
    position: number;
    /** 取用说明（含多现取舍规则） */
    rule: string;
    /** 原文依据 */
    basis: string;
}
/** 对单个用神的旺衰生克评估。 */
export interface YongEval {
    item: YongItem;
    /** 旺相 / 休囚 */
    state: string;
    moving: boolean;
    /** 生用神或扶助用神的来源描述 */
    sheng: string[];
    /** 克用神的来源描述 */
    ke: string[];
    /** 旬空、月破、回头生克等附注 */
    notes: string[];
}
/** 全卦逐爻的流派标记（暗动、日破、冲空则实、旬空是否为空、月破是否为破）。 */
export interface LineMark {
    position: number;
    name: string;
    basis: string;
}
/** 应期候选（传统规则的候选日期，不是预测）。 */
export interface YingQi {
    rule: string;
    branch: string;
    dates: string[];
    text: string;
}
export interface LiuyaoSchoolReading {
    school: string;
    direction: string;
    /** 被选中的用神（1–2 个） */
    yong: YongItem[];
    /** 以第一个用神为准的元神 / 忌神 / 仇神五行与卦中对应六亲 */
    gods: {
        key: string;
        wuXing: string;
        liuQin: string | null;
        positions: number[];
    }[];
    marks: LineMark[];
    evals: YongEval[];
    tendency: ReadingTendency;
    /** 常显的传统倾向与要点（每条自带「传统读法」限定语） */
    summary: string[];
    /** 明细：取用、生克来源、特殊规则 */
    details: string[];
    yingQi: YingQi[];
    /** 原文依据（章节 + 引文） */
    basis: string[];
    disclaimer: string;
}
/** 从 fromYmd 次日起，在 maxDays 天内找出日支等于 branch 的最近 count 个公历日期（按正午取日支，避免晚子时歧义）。 */
export declare function nextDatesForBranch(branch: string, fromYmd: string, count?: number, maxDays?: number): string[];
/**
 * 生成六爻流派参考。返回 null 表示该结果没有月建/日辰（旧版调用），无法按《增删卜易》评估旺衰。
 *
 * @param result 已装好的六爻盘（需含 monthGanZhi / dayGanZhi 与每爻 yueState / yuePo / riChong / xunKong）
 * @param options direction = 询问方向（决定取何爻为用神）；fromYmd = 应期候选的起算日（缺省本地今天）
 */
export declare function liuyaoSchoolReading(result: LiuyaoResult, options?: {
    direction?: string;
    fromYmd?: string;
}): LiuyaoSchoolReading | null;
/** 把流派参考整理成给模型 / 文本渲染用的行（每行自带出处或限定语）。 */
export declare function liuyaoReadingLines(reading: LiuyaoSchoolReading): string[];
