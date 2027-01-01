/**
 * 按心情场景的「古人的一句话」（0.43.0 候选，情感陪伴 P2）。
 *
 * 定位：与「每日古语」（按日期确定性取一句）不同，这里让用户**先选此刻的心境**，再看对应场景的
 * 古诗文原句与一句极短的「处境共读」——用户自己选场景，诗句就不会「说错话」；古人提供的不是预言，
 * 而是「有人曾和你一样难」的见证感（心理学上接近「普遍化体验」：知道不是只有自己这样，孤独与羞耻会轻一点）。
 *
 * 纪律：
 * 1. 只收公版名句（作者逝世远超 100 年），出处写清作者与篇名；
 * 2. note 只交代写作处境或句子大意，不做心理诊断、不空喊加油、不编造典故；
 * 3. 纯数据 + 纯函数，不碰 DOM / 存储 / 网络。
 */
export interface ComfortQuote {
    /** 古诗文原句 */
    text: string;
    /** 作者与篇名 */
    source: string;
    /** 一句处境共读（白话，交代写作背景或句子意思） */
    note: string;
}
export interface ComfortScene {
    id: string;
    /** 场景标签（用户自选） */
    label: string;
    quotes: readonly ComfortQuote[];
}
export declare const COMFORT_SCENES: readonly ComfortScene[];
/** 按 id 取场景（未知 id 返回 undefined，调用方回退到未选择状态）。 */
export declare function comfortSceneById(id: string): ComfortScene | undefined;
/** 全部句子展平（供测试查重与统计）。 */
export declare function allComfortQuotes(): ComfortQuote[];
