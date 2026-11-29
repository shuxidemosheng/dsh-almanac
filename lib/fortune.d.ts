import type { FortuneResult } from './types.js';
/** fortune_draw 工具入口：按 mode 分派。 */
export declare function fortuneDraw(mode: 'daily' | 'draw', options?: {
    date?: string;
    zodiac?: string;
    question?: string;
    seed?: number;
}): FortuneResult;
