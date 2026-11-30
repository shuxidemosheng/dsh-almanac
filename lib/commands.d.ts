/**
 * 斜杠命令：/huangli /bazi /zeji /lingqian。
 *
 * 关键事实（宿主 packages/interaction/commands 文档）："Parse and execute a
 * known command **without sending it to the model**"——handler 的返回文本直接
 * 进会话展示，模型看不到。所以这里直接调用本插件的计算函数 + render 函数，
 * 零模型 token、零工具调用往返，比让模型转述更快更稳。
 *
 * 注册纪律（照抄 dsh-skill-doctor/src/commands.ts 的成熟模式）：
 * - 软探测 ctx.get('commands', false)，服务缺失时静默跳过（老版本宿主无此服务
 *   也不影响这些工具）；不写进 inject，避免缺服务拖死整个插件加载；
 * - 每条命令独立 try/catch，名字被占用只 warn 那一条；
 * - 命令名必须匹配 /^[a-z][a-z0-9_-]*$/——中文命令名宿主不收，用拼音。
 */
import type { Context } from '@deepseek-ai/cordis';
/** /bazi 参数解析结果；date 为空表示没有可识别的出生日期。 */
export interface ParsedBaziArgs {
    year?: number;
    month?: number;
    day?: number;
    hour?: number;
    minute?: number;
    calendar?: 'solar' | 'lunar';
    gender?: 'male' | 'female';
    /** 附带流年（0.6.0）：需要性别，否则 buildBazi 会在 notes 里说明。 */
    liuNian?: boolean;
}
/**
 * 解析 /bazi 的自由文本。识别：公历日期（1998-08-23 / 1998/8/23 / 1998年8月23日）、
 * 时刻（14:30 / 14点 / 14点半 / 14时30分）、性别（男/女）、农历关键词（农历/lunar）、
 * 流年开关（流年/liunian）。
 * 农历日期不接受"年月日"以外的斜杠式（会与公历歧义），农历闰月写法如 "1998年闰7月2日"。
 */
export declare function parseBaziArgs(raw: string): ParsedBaziArgs;
/** /zeji 参数解析结果；event 为空表示没有事项。 */
export interface ParsedPickArgs {
    event: string;
    startDate?: string;
    endDate?: string;
    zodiac?: string;
}
/**
 * 解析 /zeji 参数："搬家"、"搬家 2026-12-01 2026-12-31"、"搬家 属马"。
 * 生肖 token：十二生肖名（"马"）或 "属X" 形态；命中即作为冲煞过滤。
 */
export declare function parsePickArgs(raw: string): ParsedPickArgs;
/** /liuren 参数解析结果：date 为空 = 今天，hour 为空 = 当前小时。 */
export interface ParsedLiurenArgs {
    date?: string;
    hour?: number;
}
/**
 * 解析 /liuren 的自由文本。识别公历日期（2026-12-01 / 2026/12/1 / 2026年12月1日）
 * 与时刻（14点 / 14时 / 14:30），两者都可省略。
 */
export declare function parseLiurenArgs(raw: string): ParsedLiurenArgs;
/** 命令名清单（供测试与文档）。 */
export declare const COMMAND_NAMES: readonly ["huangli", "bazi", "zeji", "lingqian", "liuren", "gua", "liuyao"];
/**
 * 尽力注册斜杠命令。由主入口 apply 里调用。
 * @param ctx - 插件上下文。
 */
export declare function registerCommands(ctx: Context): void;
