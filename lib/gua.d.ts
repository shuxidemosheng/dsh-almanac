/**
 * 卦象基础层（0.6.0）：八卦、六十四卦名、互卦/变卦、五行生克。
 *
 * 六爻与梅花易数共用这一层。约定：爻序从下往上（下标 0 = 初爻，5 = 上爻），
 * 1 = 阳，0 = 阴 —— 与《周易》"自下而上"的记法一致，也与画卦顺序一致。
 */
/** 八卦：先天数为 key，lines 自下而上。 */
export interface Trigram {
    /** 先天数 1-8 */
    num: number;
    name: string;
    /** 卦象符号 */
    symbol: string;
    /** 取象：天泽火雷风水山地 */
    nature: string;
    wuXing: string;
    /** 三爻，自下而上，1 阳 0 阴 */
    lines: readonly number[];
}
export declare const TRIGRAMS: readonly Trigram[];
/** 按先天数取八卦（1-8）。 */
export declare function trigramByNum(num: number): Trigram;
/** 按三爻（自下而上）取八卦。 */
export declare function trigramByLines(lines: readonly number[]): Trigram;
/** 一个完整的卦：上下卦 + 六爻 + 名称。 */
export interface Hexagram {
    /** 上卦（外卦） */
    upper: Trigram;
    /** 下卦（内卦） */
    lower: Trigram;
    /** 六爻，自下而上（下标 0 = 初爻） */
    lines: number[];
    /** 卦名，如 "天泽履" */
    name: string;
    /** 卦象符号，如 "䷉" */
    symbol: string;
}
/** 用上下卦构造一个卦（六爻由三爻拼成）。 */
export declare function makeHexagram(upper: Trigram, lower: Trigram, lines?: number[]): Hexagram;
/**
 * 互卦：取本卦的第 2、3、4 爻为下卦，第 3、4、5 爻为上卦。
 * （爻序自下而上，下标 1/2/3 与 2/3/4。）
 */
export declare function mutualHexagram(hexagram: Hexagram): Hexagram;
/**
 * 变卦：把指定动爻（1-6，自下而上）的阴阳取反，其余不动。
 * 动爻不合法时抛错，避免静默返回原卦让调用方误以为"没有变化"。
 */
export declare function changedHexagram(hexagram: Hexagram, movingLine: number): Hexagram;
/**
 * 按多个动爻生成变卦（六爻用；梅花只有一爻动，走 changedHexagram）。
 * 动爻为空时返回原卦。
 */
export declare function applyMovingLines(hexagram: Hexagram, movingLines: readonly number[]): Hexagram;
/**
 * 两个五行的关系（以 a 为主体）。
 *
 * 返回"a 生 b / a 克 b / b 生 a / b 克 a / 同"——只描述方向，不判断吉凶：
 * 体用生克在梅花里确实有传统断法，但那属于解读，不属于卦象本身。
 */
export declare function wuXingRelation(a: string, b: string): string;
/** 转成工具输出用的扁平结构（见 types.HexagramBrief）。 */
export declare function toBrief(hexagram: Hexagram): import('./types.js').HexagramBrief;
/**
 * 六爻的阴阳标记，按视觉从上到下（上爻在第 1 行）绘制。
 * movingLines 支持单个或多个动爻（梅花一爻动，六爻可能多爻动）。
 */
export declare function drawLines(lines: readonly number[], movingLines?: number | readonly number[]): string[];
