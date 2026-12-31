/**
 * 纸本主题色板与占卜配色（独立成模块，便于对比度测试直接 import，不依赖 React）。
 *
 * 2026-12-31 对比度审计（WCAG 2.1 AA，正文 ≥ 4.5）：
 *   - PAPER_LIGHT.ink3  #857b66 → #756b55（3.75 → 4.71）
 *   - PAPER_LIGHT.gold  #96762e → #826522（3.82 → 4.91）
 *   - PAPER_DARK.ink3   #8d8268 → #958a70（4.41 → 4.91）
 *   - PAPER_DARK.red    #d1604f → #d76a58（4.39 → 4.87）
 * 其余（ink / ink2 / green / 四化徽章白字）原本已达标；测试见 tests/almanac.test.mjs「配色对比度」。
 */
/** 纸本配色（方案 B：黑白灰 + 朱红 + 宣纸黄）。只作用于占卜视图的子树。 */
export interface PaperTheme {
    bg: string;
    ink: string;
    ink2: string;
    ink3: string;
    line: string;
    line2: string;
    line3: string;
    surface: string;
    red: string;
    gold: string;
    green: string;
}
export declare const PAPER_LIGHT: PaperTheme;
/** 深色主题下的「夜纸」：墨底 + 暖白字，仍用朱红做点缀。 */
export declare const PAPER_DARK: PaperTheme;
/** 四化配色：固定色，不随主题 token 走——纸本主题下 brand-primary 已改成朱红，若沿用会与「忌」撞色。 */
export declare const HUA_COLOR: Readonly<Record<string, string>>;
/** 朱红：传统点缀色，只用于「标记」（命宫框、回纹角饰、要点竖条），不铺大面积。 */
export declare const CINNABAR = "#b4291f";
