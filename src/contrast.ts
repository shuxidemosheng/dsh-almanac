/**
 * WCAG 2.1 对比度计算（2026-12-31，用于配色对比度测试）。
 *
 * 公式按 W3C WCAG 2.1 定义：
 *   - sRGB 分量先线性化（<= 0.03928 时 c/12.92，否则 ((c+0.055)/1.055)^2.4）；
 *   - 相对亮度 L = 0.2126R + 0.7152G + 0.0722B；
 *   - 对比度 = (L_亮 + 0.05) / (L_暗 + 0.05)，范围 1–21。
 * 纯函数、无 DOM 依赖：测试直接 import 校验纸本主题与四化徽章配色。
 */

/** 解析 #rgb / #rrggbb 为 [r, g, b]（0–255）；非法输入抛错。 */
function parseHex(hex: string): [number, number, number] {
  const raw = hex.trim().replace(/^#/, '')
  const full = raw.length === 3 ? raw.split('').map(ch => ch + ch).join('') : raw
  if (!/^[0-9a-fA-F]{6}$/.test(full)) throw new Error(`invalid hex color: ${hex}`)
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)]
}

/** 单通道线性化（sRGB → 线性）。 */
function linearize(channel255: number): number {
  const c = channel255 / 255
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** 颜色的相对亮度（0–1）。 */
export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex)
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
}

/** 前景色与背景色的对比度（1–21；WCAG AA 正文要求 ≥ 4.5、大字/UI 组件 ≥ 3）。 */
export function contrastRatio(foreground: string, background: string): number {
  const a = relativeLuminance(foreground)
  const b = relativeLuminance(background)
  const lighter = Math.max(a, b)
  const darker = Math.min(a, b)
  return (lighter + 0.05) / (darker + 0.05)
}
