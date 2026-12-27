import { type BranchRelation, type TaiSuiRelation } from './ganzhi-utils.js';
/** 五行合法取值。 */
export declare const WU_XING_LIST: readonly ["木", "火", "土", "金", "水"];
export type WuXing = (typeof WU_XING_LIST)[number];
/** 亲友人数上限（避免月历逐格计算与模型上下文膨胀）。 */
export declare const MAX_RELATIVES = 12;
/**
 * 十神传统象征（中性、不评价吉凶）。
 * 十神由「日主天干」与「另一天干」的生克与阴阳关系决定，直接查 lunar-javascript
 * 的 LunarUtil.SHI_SHEN 表（key = 日主天干 + 目标天干），与 buildBazi 完全同源。
 */
export declare const TEN_GOD_NOTES: Readonly<Record<string, string>>;
/** 本人在档案里存的原始输入（只存输入，派生结果每次重算）。 */
export interface MySelfInput {
    /** 公历出生日期 YYYY-MM-DD */
    birthDate: string;
    /** 出生小时（0-23，钟表时间；可不填，不填则时柱不可靠） */
    birthHour?: number;
    /** 用户自填的喜用五行（可选；插件不自动断喜用） */
    xiYongWuXing?: WuXing;
}
/** 亲友条目在文件里的存储形状（zodiac 为按立春年柱确定后的生肖，防止手选填错）。 */
export interface MyRelative {
    id: string;
    label: string;
    birthDate?: string;
    zodiac: string;
}
/** 档案文件里保存的完整形状。 */
export interface MyProfile {
    self?: MySelfInput;
    relatives: MyRelative[];
}
/** 计算出来的本人命盘摘要（派生值，不落盘）。 */
export interface PersonChartBrief {
    zodiac: string;
    yearBranch: string;
    yearGanZhi: string;
    dayGanZhi: string;
    dayMaster: string;
    dayBranch: string;
    dayWuXing: string;
    /** 时柱是否按真实出生小时排出（未填 birthHour 时为 false） */
    timeKnown: boolean;
}
export type NormalizeProfileResult = {
    ok: true;
    value: MyProfile;
} | {
    ok: false;
    message: string;
};
/** 生肖名 → 地支；未知生肖返回 undefined。 */
export declare function branchOfZodiac(zodiac: string): string | undefined;
/** 地支 → 生肖短名（用于把日支翻成“今日冲X”的生肖说法）。 */
export declare function zodiacOfBranch(branch: string): string;
/** 用与 buildBazi 一致的八字口径计算本人四柱摘要（yearBranch 与 dayMaster 不受缺时辰影响）。 */
export declare function computePersonChart(self: MySelfInput): PersonChartBrief;
/**
 * 校验并归一化档案输入（客户端整体保存、服务端 RPC 与 my_almanac 工具共用）。
 *
 * @param input 外部输入（要求对象）
 * @param makeId 可选的新亲友 id 生成器（缺省用随机后缀；测试可注入固定函数）
 */
export declare function normalizeProfile(input: unknown, makeId?: () => string): NormalizeProfileResult;
/** 一条地支关系说明（tone 只供 UI 配色分组，不代表吉凶判断）。 */
export interface RelationItem {
    /** 关系对象，如「本人年支（午/马）」「妈妈（卯/兔）」 */
    subject: string;
    /** 对方地支 */
    branch: string;
    /** 与今日日支的关系（无冲无合为 undefined） */
    relation?: BranchRelation;
    tone: 'harmony' | 'clash' | 'neutral';
    text: string;
}
export interface PersonalDayInsight {
    date: string;
    dayGanZhi: string;
    /** 今日天干、地支各自的五行，如 { gan: '水', zhi: '金' } */
    dayWuXing: {
        gan: string;
        zhi: string;
    };
    self?: {
        zodiac: string;
        dayMaster: string;
        dayMasterWuXing: string;
        tenGod: string;
        tenGodNote: string;
        yearRelation: RelationItem;
        dayBranchRelation: RelationItem;
        xiYongNote?: string;
        /** 犯太岁（0.38.0）：range 查询不带，避免 31 天 × 12 亲友的重复输出 */
        taiSui?: TaiSuiInfo;
    };
    relatives: {
        id: string;
        label: string;
        zodiac: string;
        branch: string;
        relation?: BranchRelation;
        /** 今日日支是否与 TA 生肖六冲 */
        isChong: boolean;
        note: string;
        taiSui?: TaiSuiInfo;
    }[];
    /** 日卡精简摘要（2-4 行短句） */
    summaryLines: string[];
    notes: string[];
}
/**
 * 犯太岁（0.38.0）：本命年支与「该日所在流年」地支（太岁）的关系。
 * 流年干支取 lunar-javascript 的年柱口径（立春换年），与本人生肖口径同源。
 * 只列传统说法（值/冲/刑/害/破），不判断吉凶；「安太岁」是民俗，不是建议。
 */
export interface TaiSuiInfo {
    /** 该日所在流年干支，如 "丙午" */
    yearGanZhi: string;
    /** 流年地支（太岁所在支） */
    yearBranch: string;
    /** 太岁生肖，如 "马" */
    taiSuiZodiac: string;
    /** 本命年支（本人年柱地支 / 亲友生肖） */
    branch: string;
    /** 命中的犯太岁类型；空数组 = 不犯 */
    relations: TaiSuiRelation[];
    isFan: boolean;
    note: string;
}
/** 算某个年支在某流年的犯太岁关系。 */
export declare function taiSuiOf(branch: string, yearGanZhi: string): TaiSuiInfo;
/** personalDayInsight 的可选行为开关。 */
export interface PersonalDayInsightOptions {
    /**
     * 是否附带犯太岁信息（默认 true）。range 查询传 false：
     * 太岁是整年不变的事实，逐日 × 逐亲友重复会让输出膨胀。
     */
    taiSui?: boolean;
}
/** 日干支字符串（如 "癸酉"）→ { gan, zhi } 五行。 */
export declare function dayWuXingPair(dayGanZhi: string): {
    gan: string;
    zhi: string;
};
/**
 * 计算某日对「我的档案」的个人解读。
 *
 * 性能说明：本人四柱只用缓存的 chart 参数（WeakMap 按 profile 对象引用缓存），
 * 切日期时不会重复排八字，只取当日干支做一次十神与地支关系查表，毫秒级完成。
 */
export declare function personalDayInsight(profile: MyProfile, date: string, options?: PersonalDayInsightOptions): PersonalDayInsight;
/**
 * 月历格子用的轻量标记：只看本人是否逢六冲/六合/三合（避免月历格塞长文字）。
 * 返回 '冲我' | '合我' | null；未填本人出生日期返回 null。
 */
export declare function monthPersonalMark(profile: MyProfile, date: string, cachedDayBranch?: string): '冲我' | '合我' | null;
/**
 * 给定一组候选日期与参与者（含本人与指定亲友/生肖），找出某日冲哪些参与者。
 * 供 0.33.0 大事择日工作台直接复用；本版本先在 range 查询与测试中可用。
 */
export declare function clashTargetsForDay(dayGanZhi: string, participants: readonly {
    label: string;
    branch: string;
}[]): string[];
