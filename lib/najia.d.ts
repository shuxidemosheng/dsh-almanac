/**
 * 六爻装卦（0.7.0）：八宫归属、纳甲、六亲、世应、六神。
 *
 * 与 `liuyao.ts` 的分工：那里只管"摇出六爻、定本卦变卦"，这里管"给卦装上干支与六亲"。
 * 拆开是因为装卦的规则表自成一套，摇卦逻辑改动时不必碰它。
 *
 * 验证口径（重要）：本文件的所有规则都以 `bopo/najia`（MIT，47★，Python）为对照，
 * 64 卦 × 6 爻 = 384 条纳甲与 384 条六亲逐项比对零差异后才落地。
 * 该库社区规模不大（远不及紫微用的 iztro 4460★），可信度来自"与另一个独立实现
 * 64 卦全量一致"，而不是使用量——这一点在 HANDOFF 里也如实标注。
 *
 * 约定：爻序自下而上（下标 0 = 初爻），与《周易》画卦顺序一致。
 */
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
