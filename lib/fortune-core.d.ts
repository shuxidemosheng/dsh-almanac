import type { FortuneSign } from './types.js';
/** 签文原始记录，形状与 data/guanyin-100.json 的元素一致。 */
export interface SignRecord {
    id: number;
    title: string;
    level: string;
    poem: string;
    gloss: string;
    xiang: string;
    items: Record<string, string>;
}
/**
 * 签文记录 → 输出形状。
 *
 * 主要做两件事：
 *   1. items 从对象转成有序的键值对数组（保持数据文件里的书写顺序）
 *   2. poem 在数据文件里是「，」连接的整行，按句拆回数组，便于逐句渲染
 */
export declare function toSignOut(record: SignRecord): FortuneSign;
/**
 * 抽一支签。
 *
 * 种子规则与工具保持一致：
 *   · 显式传 seed → 用它（同一 seed 永远抽到同一支，便于复现）
 *   · 不传 → `Date.now() ^ hashSeed(question)`，即"真随机 + 问题参与"
 *
 * @param signs 签库（100 条），由调用方提供：服务端从文件读，客户端从打包的 JSON 来
 * @param question 所问之事，可不填
 * @param seedInput 指定种子，可不填
 */
export declare function pickSign(signs: SignRecord[], question: string | undefined, seedInput: number | undefined): {
    sign: FortuneSign;
    seed: number;
};
