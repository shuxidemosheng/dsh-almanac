/**
 * 每日运势的纯计算（0.4.0 从 fortune.ts 抽出）。
 *
 * 不依赖签文 JSON、node:fs——宿主半（fortune.ts）与客户端半（client.tsx 的
 * 打卡面）共用这一份实现，保证"工具输出"与"卡片打卡"永远同一套分数。
 *
 * 随机性设计（仅服务于占卜娱乐，可被预测是有意为之——见确定性种子）：
 * 种子 = FNV-1a(日期 + 生肖)，同一天同一生肖恒定；分数主要权重来自当日黄历
 * （黄道/黑道、建除十二神、冲煞），随机抖动只做微调。
 */
import type { DailyFortuneResult } from './types.js';
/** FNV-1a 32 位字符串散列——把 (日期|生肖|问题) 压成种子。 */
export declare function hashSeed(text: string): number;
/** mulberry32：小型确定性 PRNG，同一种子产生完全一致的序列。 */
export declare function mulberry32(seed: number): () => number;
/**
 * 每日运势：黄历因子为主、确定性抖动为辅。
 * - 黄道 +2 / 黑道 0；天神吉 +1
 * - 建除：除危定执成开 +1，建满平收 0，破闭 -1
 * - 生肖被当日冲煞冲到 → 直接压到 2 分（冲煞日不宜大事）
 * - 种子抖动 ±0.5 后取整，同日同生肖恒定。
 */
export declare function dailyFortune(date: string | undefined, zodiac: string | undefined): DailyFortuneResult;
