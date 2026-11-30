/**
 * 程序员视角的宜忌翻译（0.5.0）。
 *
 * 定位：**纯文案映射层**，不参与任何历法计算。把 lunar-javascript 的宜忌词条
 * （"宜嫁娶"、"忌动土"）翻译成开发者能秒懂的动作（"合并长分支"、"别改 schema"）。
 * 这样做有三个好处：
 *   1. 零额外依赖、零网络，映射表就是一张常量表；
 *   2. 不改动宜忌本身，黄历语义仍然是 lunar-core 说了算；
 *   3. 开关关闭时完全不产生输出，老用户行为不变。
 *
 * 边界：这是**娱乐化翻译**，不是工程建议。映射表只覆盖高频词条，没命中就不输出
 * （宁可少给，不硬凑），调用方（render / client）负责标注"娱乐映射"。
 *
 * 维护：lunar-javascript 的词条是固定中文短语，新增词条时往下面两张表加一行即可。
 */
import type { DevHint } from './types.js';
export type { DevHint };
/**
 * 生成程序员视角：宜、忌各最多 4 条。
 *
 * 返回的两个数组都可能为空（当天词条都没命中映射表），调用方应据此决定是否渲染，
 * 不要输出空标题。
 */
export declare function devHintsFor(yi: readonly string[], ji: readonly string[]): {
    yi: DevHint[];
    ji: DevHint[];
};
