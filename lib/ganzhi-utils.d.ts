/**
 * 干支/地支的共享小工具（0.6.0）。
 *
 * 三处用到同一套东西：时辰换算（小六壬、称骨）、地支关系（合婚）。
 * 集中在这里，避免每个模块各写一份导致口径分叉。
 */
/** 十二地支（下标 0 = 子）。 */
export declare const EARTH_BRANCHES: readonly ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
/** 十二时辰地支（下标 0 = 子时），与小六壬共用。 */
export declare const HOUR_BRANCHES: readonly ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
/**
 * 小时 → 时辰序号（子=1 … 亥=12）。
 *
 * 23 点与 0 点同属子时：`(hour + 1) % 24` 把 23 点折回 0，再按每两小时一个时辰取整。
 * 称骨算命与六爻一类"按时辰计"的算法都依赖这个口径。
 */
export declare function hourBranchOrdinal(hour: number): number;
/** 时辰地支名，如 "午时"。 */
export declare function hourBranchName(hour: number): string;
/** 从干支（如 "癸亥"）取地支（"亥"）。 */
export declare function branchOfGanZhi(ganZhi: string): string;
/** 从干支（如 "癸亥"）取天干（"癸"）。 */
export declare function stemOfGanZhi(ganZhi: string): string;
/** 一对地支的关系类型（六合/三合/六冲/六害/相刑/自刑）。 */
export type BranchRelation = '六合' | '三合' | '六冲' | '六害' | '相刑' | '自刑';
/**
 * 判定两支关系；无特殊关系返回 undefined。
 *
 * 同一对地支可能同时满足多种关系（如辰辰既是自刑又无其他），这里按传统重视程度
 * 取一个主关系：六合 > 三合 > 六冲 > 六害 > 相刑 > 自刑。只给一个结论，
 * 不堆叠多种说法——合婚里堆关系最容易变成"既合又冲"的自相矛盾。
 */
export declare function branchRelation(a: string, b: string): BranchRelation | undefined;
/** 关系的中性释义（只描述传统说法，不评价好坏）。 */
export declare const RELATION_NOTES: Readonly<Record<BranchRelation, string>>;
/** 犯太岁的五类传统说法（按惯用顺序）。 */
export type TaiSuiRelation = '值太岁' | '冲太岁' | '刑太岁' | '害太岁' | '破太岁';
export declare const TAI_SUI_RELATIONS: readonly TaiSuiRelation[];
/**
 * 本命年支对流年地支（太岁）的"犯太岁"关系（0.38.0）。
 *
 * 与 branchRelation 的取舍不同：这里不挑主关系，命中的全部列出——
 * 寅遇申年既是冲太岁也是刑太岁，民间黄历两种都写，取一个会丢信息。
 * 同支只记「值太岁」（本命年），不再另记自刑；自刑按经典定义只认同支，
 * 辰午酉亥四支互见不计刑——部分历书把互见也记作刑太岁，口径不同，这里从严。
 */
export declare function taiSuiRelations(personBranch: string, yearBranch: string): TaiSuiRelation[];
/** 犯太岁各类型的中性释义（只描述地支关系，不评价好坏）。 */
export declare const TAI_SUI_NOTES: Readonly<Record<TaiSuiRelation, string>>;
