/**
 * 「觉得还不错？去 GitHub 点个 Star」温和提示（0.44.0 候选）。
 *
 * 设计原则（与插件一贯的「克制、不打扰」一致）：
 * 1. 不拦截、不遮挡：只是黄历面板底部一条可关闭的细条，用户随时能关；
 * 2. 门槛：累计使用满 3 次（打卡天数 + 问卜记录条数）后才可能出现，新用户不会一打开就被求好评；
 * 3. 可退：点「以后再说」静默 14 天；点「不再提示」永久不再出现；点过「去点 Star」后也不再提示；
 * 4. 不伪装成系统弹窗、不编造「只有 1 人未评价」之类话术、不做倒计时、不做全屏遮罩。
 *
 * 纯函数模块：不碰 DOM / 存储 / 网络；实际读写 localStorage 与打开链接由 client.tsx 负责。
 */
/** 插件仓库地址（与 package.json 的 repository 一致）。 */
export declare const GITHUB_REPO_URL = "https://github.com/shuxidemosheng/dsh-almanac";
/** localStorage 键：记录用户对提示条的处理（关闭/稍后/不再提示）。 */
export declare const STAR_PROMPT_KEY = "dsh-almanac-star-prompt-v1";
/** 「以后再说」静默时长：14 天。 */
export declare const STAR_PROMPT_SNOOZE_MS: number;
/** 出现门槛：累计使用次数（打卡天数 + 问卜记录条数）达到该值。 */
export declare const STAR_PROMPT_MIN_USES = 3;
export type StarPromptState = {
    status: 'never';
} | {
    status: 'snoozed';
    until: number;
};
/** 解析 localStorage 里存的提示状态；非法/空值一律当作「从未处理过」（返回 null）。 */
export declare function parseStarPromptState(raw: string | null): StarPromptState | null;
export declare function serializeStarPromptState(state: StarPromptState): string;
/** 生成「以后再说」状态：从 now 起静默 14 天。 */
export declare function snoozeStarPrompt(now: number): StarPromptState;
/** 生成「不再提示」状态：永久。 */
export declare function neverShowStarPrompt(): StarPromptState;
/**
 * 判断当前是否应显示提示条：
 * - 已「不再提示」→ 永不显示；
 * - 已「以后再说」且未到期 → 不显示；
 * - 否则：累计使用次数（打卡天数 + 问卜记录条数）达到门槛才显示。
 */
export declare function shouldShowStarPrompt(state: StarPromptState | null, signals: {
    now: number;
    checkinDays: number;
    inquiries: number;
}): boolean;
