/**
 * dsh-almanac：DeepSeek Harness 的黄历工具箱。
 *
 * 七个模型工具，全部纯本地计算（lunar-javascript + 离线签文 JSON），无网络请求：
 * - almanac_today   单日黄历（宜忌/干支/冲煞/黄黑道/吉神方位/纳音/彭祖/星宿/节日）
 * - almanac_pick_day 择吉日：扫描日期范围内"宜"含目标事项的日子
 * - almanac_range   区间黄历：连续 1-7 天的精简黄历（横向比较一周用）
 * - bazi_chart      八字排盘（四柱/五行/十神/纳音/胎元命宫/大运/流年）
 * - fortune_draw    观音灵签（100 签离线）+ 每日运势（黄历因子 + 确定性种子）
 * - xiaoliuren      小六壬：按月/日/时三步顺数六神，附可手算复核的推演轨迹
 * - gua_divine      起卦：梅花易数时间起卦 / 六爻完整装卦（八宫纳甲六亲世应六神），不做吉凶论断
 *
 * 纪律（沿用 dsh-tool-todo-plus 的教训）：
 * - 绝不 export default（Loader 的 unwrapExports 会折叠模块并丢弃 inject）；
 * - 每个工具注册各自 try/catch，注册失败记日志后继续（entry 激活失败会让
 *   会话创建失败，输家必须优雅退出）；
 * - 注册前用 ctx.tools.get 冲突守卫，同名工具让位不硬抢；
 * - output.schema 与 types.ts 一一对应，宿主对返回值强制校验。
 */
import type { Context } from '@deepseek-ai/cordis';
import type { AlmanacConfig } from './types.js';
export declare const name = "almanac";
/** 宿主服务依赖：tools（注册模型工具）。 */
export declare const inject: readonly ["tools"];
/**
 * Cordis 插件主体。由 Loader 在组合挂载时调用。
 * @param ctx - 携带 tools 注册表的 Cordis 上下文。
 * @param config - patch 行里的 config（缺省用默认工具名）。
 */
export declare function apply(ctx: Context, config: AlmanacConfig | undefined): void;
