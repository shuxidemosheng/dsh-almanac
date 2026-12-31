/**
 * WCAG 2.1 对比度计算（2026-12-31，用于配色对比度测试）。
 *
 * 公式按 W3C WCAG 2.1 定义：
 *   - sRGB 分量先线性化（<= 0.03928 时 c/12.92，否则 ((c+0.055)/1.055)^2.4）；
 *   - 相对亮度 L = 0.2126R + 0.7152G + 0.0722B；
 *   - 对比度 = (L_亮 + 0.05) / (L_暗 + 0.05)，范围 1–21。
 * 纯函数、无 DOM 依赖：测试直接 import 校验纸本主题与四化徽章配色。
 */
/** 颜色的相对亮度（0–1）。 */
export declare function relativeLuminance(hex: string): number;
/** 前景色与背景色的对比度（1–21；WCAG AA 正文要求 ≥ 4.5、大字/UI 组件 ≥ 3）。 */
export declare function contrastRatio(foreground: string, background: string): number;
