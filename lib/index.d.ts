/**
 * dsh-almanac：DeepSeek Harness 的黄历工具箱。
 *
 * 十一个模型工具，全部纯本地计算（lunar-javascript + 离线签文 JSON + 本机存储文件），无网络请求：
 * - almanac_today   单日黄历（宜忌/干支/冲煞/黄黑道/吉神方位/纳音/彭祖/星宿/节日）
 * - almanac_pick_day 择吉日：扫描日期范围内"宜"含目标事项的日子
 * - almanac_range   区间黄历：连续 1-7 天的精简黄历（横向比较一周用）
 * - bazi_chart      八字排盘（四柱/五行/十神/纳音/胎元命宫/大运/流年/紫微）
 * - fortune_draw    观音灵签（100 签离线）+ 每日运势（黄历因子 + 确定性种子）
 * - xiaoliuren      小六壬：按月/日/时三步顺数六神，附可手算复核的推演轨迹
 * - gua_divine      起卦：梅花易数时间/报数起卦 / 六爻完整装卦（八宫纳甲六亲世应六神与月建日辰客观层），不做吉凶论断
 * - calendar_event  本地日程增删改查（农历周年与提醒）
 * - my_almanac      我的黄历（个人/亲友档案与干支十神/犯太岁关系）
 * - almanac_pick_plan 大事择日工作台
 * - divination_cases 卦例库只读查询与统计（读取服务端卦例文件，0.42.0）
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
/** 导出供单测直接构建并注入临时文件路径（正常 apply 不传 file，读 $DSH_HOME/almanac-cases.json）。 */
export declare function buildDivinationCasesTool(toolName: string, file?: string): import("@deepseek-ai/dsh-tools").ToolDefinition;
export declare function apply(ctx: Context, config: AlmanacConfig | undefined): void;
