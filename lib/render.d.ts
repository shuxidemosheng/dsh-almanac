/**
 * 工具输出的 markdown 渲染（output.render 用）。
 *
 * dsh 的 ContentBlock 没有 markdown 块类型，markdown 就是 { type: 'text' } 块。
 * render 必须是纯函数、不得抛错：宿主在回放旧调用参数时也会调用它，参数形状
 * 不匹配时宁可输出兜底文案也不能抛。
 */
import type { AlmanacDay, BaziChart, FortuneResult, PickResult } from './types.js';
/** almanac_today 的 markdown 渲染。 */
export declare function renderAlmanac(value: AlmanacDay): string;
/** bazi_chart 的 markdown 渲染。 */
export declare function renderBazi(value: BaziChart): string;
/** almanac_pick_day 的 markdown 渲染。 */
export declare function renderPick(value: PickResult): string;
/** fortune_draw 的 markdown 渲染。 */
export declare function renderFortune(value: FortuneResult): string;
