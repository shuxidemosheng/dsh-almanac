import type { LiuyaoStep } from './types.js';
/** 爻位名（初爻…上爻），下标 0-5。 */
export declare const LINE_ORDINALS: readonly ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"];
/** 某卦在八宫中的位置信息。 */
export interface PalaceInfo {
    /** 所属宫，如 "坎" */
    palace: string;
    /** 宫名五行，如 "水" */
    palaceWuXing: string;
    /** 0-7：本宫/一世…/游魂/归魂 */
    position: number;
    /** 位置名，如 "一世卦" */
    positionName: string;
    /** 世爻 1-6 */
    shi: number;
    /** 应爻 1-6 */
    ying: number;
}
/** 一爻的装卦结果。 */
export interface LineDetail {
    /** 纳甲干支，如 "丁巳" */
    ganZhi: string;
    /** 地支五行 */
    wuXing: string;
    /** 六亲：父母/兄弟/子孙/妻财/官鬼 */
    liuQin: string;
}
/** 卦码 → 宫位信息。 */
export declare function palaceOf(mark: string): PalaceInfo;
/**
 * 给一个卦装纳甲与六亲。
 *
 * @param mark 六爻卦码，自下而上，如 "110010"
 * @returns 六爻的纳甲、五行、六亲（自下而上）
 */
export declare function zhuangGua(mark: string): LineDetail[];
/**
 * 六神（自初爻向上）。
 *
 * @param dayGan 日干，如 "戊"
 */
export declare function sixGods(dayGan: string): string[];
/**
 * 装卦推导链（0.14.0）：把本卦的八宫归属、世应、纳甲、六亲、六神怎么装出来的
 * 摊成可手算复核的步骤（与小六壬的 steps 同构）。变卦那一步由 liuyao.ts 追加
 * ——只有它知道动爻与变卦。
 */
export declare function zhuangGuaTrace(mark: string, dayGan: string): LiuyaoStep[];
