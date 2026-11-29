import type { Context } from '@deepseek-ai/cordis';
export declare const name = "almanac-skill";
/** 宿主服务依赖：skills（注册 runtime skill）。 */
export declare const inject: readonly ["skills"];
/** patch 行 config。 */
export interface SkillEntryConfig {
    /** 技能目录（相对包根，默认 skills/chinese-almanac）。 */
    dir?: string;
}
/**
 * 注册 chinese-almanac 技能。由 Cordis Loader 调用。
 * @param ctx - 携带 skills 注册表的 Cordis 上下文。
 * @param config - patch 行里的 config（dir 可覆盖技能目录）。
 */
export declare function apply(ctx: Context, config: SkillEntryConfig | undefined): void;
