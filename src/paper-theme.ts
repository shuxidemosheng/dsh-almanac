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
  bg: string
  ink: string
  ink2: string
  ink3: string
  line: string
  line2: string
  line3: string
  surface: string
  red: string
  gold: string
  green: string
}

export const PAPER_LIGHT: PaperTheme = {
  // 0.13.0 参数微调：宣纸黄略调浅、降饱和；墨线加深一档，避免白底上线条「飘」
  bg: '#f8f2e4',
  ink: '#1e1b16',
  ink2: '#5c5343',
  ink3: '#756b55',
  line: 'rgba(70,55,25,0.26)',
  line2: 'rgba(70,55,25,0.40)',
  line3: 'rgba(70,55,25,0.56)',
  surface: 'rgba(90,70,30,0.08)',
  red: '#b4291f',
  gold: '#826522',
  green: '#2f6b3d',
}

/** 深色主题下的「夜纸」：墨底 + 暖白字，仍用朱红做点缀。 */
export const PAPER_DARK: PaperTheme = {
  bg: '#211d16',
  ink: '#ece3cf',
  ink2: '#b9ad93',
  ink3: '#958a70',
  line: 'rgba(220,205,165,0.24)',
  line2: 'rgba(220,205,165,0.38)',
  line3: 'rgba(220,205,165,0.55)',
  surface: 'rgba(220,205,165,0.09)',
  red: '#d76a58',
  gold: '#c8a258',
  green: '#7fb389',
}

/** 四化配色：固定色，不随主题 token 走——纸本主题下 brand-primary 已改成朱红，若沿用会与「忌」撞色。 */
export const HUA_COLOR: Readonly<Record<string, string>> = {
  禄: '#2f7d45', // 墨绿
  权: '#2f5f9e', // 靛蓝
  科: '#23746c', // 青
  忌: '#b4291f', // 朱红
}

/** 朱红：传统点缀色，只用于「标记」（命宫框、回纹角饰、要点竖条），不铺大面积。 */
export const CINNABAR = '#b4291f'
