/**
 * 干支/地支的共享小工具（0.6.0）。
 *
 * 三处用到同一套东西：时辰换算（小六壬、称骨）、地支关系（合婚）。
 * 集中在这里，避免每个模块各写一份导致口径分叉。
 */

/** 十二地支（下标 0 = 子）。 */
export const EARTH_BRANCHES = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'] as const

/** 十二时辰地支（下标 0 = 子时），与小六壬共用。 */
export const HOUR_BRANCHES = EARTH_BRANCHES

/**
 * 小时 → 时辰序号（子=1 … 亥=12）。
 *
 * 23 点与 0 点同属子时：`(hour + 1) % 24` 把 23 点折回 0，再按每两小时一个时辰取整。
 * 称骨算命与六爻一类"按时辰计"的算法都依赖这个口径。
 */
export function hourBranchOrdinal(hour: number): number {
  return Math.floor(((hour + 1) % 24) / 2) + 1
}

/** 时辰地支名，如 "午时"。 */
export function hourBranchName(hour: number): string {
  return `${HOUR_BRANCHES[hourBranchOrdinal(hour) - 1]}时`
}

/** 从干支（如 "癸亥"）取地支（"亥"）。 */
export function branchOfGanZhi(ganZhi: string): string {
  return ganZhi.slice(-1)
}

/** 从干支（如 "癸亥"）取天干（"癸"）。 */
export function stemOfGanZhi(ganZhi: string): string {
  return ganZhi.slice(0, 1)
}

// —— 地支关系表 ——

/** 六合：子丑、寅亥、卯戌、辰酉、巳申、午未。 */
const LIU_HE: readonly (readonly [string, string])[] = [
  ['子', '丑'], ['寅', '亥'], ['卯', '戌'], ['辰', '酉'], ['巳', '申'], ['午', '未'],
]

/** 三合局：申子辰（水）、亥卯未（木）、寅午戌（火）、巳酉丑（金）。 */
const SAN_HE: readonly (readonly string[])[] = [
  ['申', '子', '辰'], ['亥', '卯', '未'], ['寅', '午', '戌'], ['巳', '酉', '丑'],
]

/** 六冲：子午、丑未、寅申、卯酉、辰戌、巳亥。 */
const LIU_CHONG: readonly (readonly [string, string])[] = [
  ['子', '午'], ['丑', '未'], ['寅', '申'], ['卯', '酉'], ['辰', '戌'], ['巳', '亥'],
]

/** 六害：子未、丑午、寅巳、卯辰、申亥、酉戌。 */
const LIU_HAI: readonly (readonly [string, string])[] = [
  ['子', '未'], ['丑', '午'], ['寅', '巳'], ['卯', '辰'], ['申', '亥'], ['酉', '戌'],
]

/** 相刑：子卯、寅巳申、丑戌未，以及辰午酉亥自刑。 */
const XIANG_XING: readonly (readonly string[])[] = [
  ['子', '卯'], ['寅', '巳', '申'], ['丑', '戌', '未'],
]
const SELF_XING: readonly string[] = ['辰', '午', '酉', '亥']

/** 六破：子酉、午卯、寅亥、巳申、辰丑、戌未（犯太岁用到）。 */
const LIU_PO: readonly (readonly [string, string])[] = [
  ['子', '酉'], ['午', '卯'], ['寅', '亥'], ['巳', '申'], ['辰', '丑'], ['戌', '未'],
]

/** 无序对是否命中某张成对表。 */
function hitsPair(a: string, b: string, pairs: readonly (readonly [string, string])[]): boolean {
  return pairs.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
}

/** 一对地支的关系类型（六合/三合/六冲/六害/相刑/自刑）。 */
export type BranchRelation = '六合' | '三合' | '六冲' | '六害' | '相刑' | '自刑'

/**
 * 判定两支关系；无特殊关系返回 undefined。
 *
 * 同一对地支可能同时满足多种关系（如辰辰既是自刑又无其他），这里按传统重视程度
 * 取一个主关系：六合 > 三合 > 六冲 > 六害 > 相刑 > 自刑。只给一个结论，
 * 不堆叠多种说法——合婚里堆关系最容易变成"既合又冲"的自相矛盾。
 */
export function branchRelation(a: string, b: string): BranchRelation | undefined {
  if (hitsPair(a, b, LIU_HE)) return '六合'
  if (a !== b && SAN_HE.some(group => group.includes(a) && group.includes(b))) return '三合'
  if (hitsPair(a, b, LIU_CHONG)) return '六冲'
  if (hitsPair(a, b, LIU_HAI)) return '六害'
  if (a !== b && XIANG_XING.some(group => group.includes(a) && group.includes(b))) return '相刑'
  if (a === b && SELF_XING.includes(a)) return '自刑'
  return undefined
}

/** 关系的中性释义（只描述传统说法，不评价好坏）。 */
export const RELATION_NOTES: Readonly<Record<BranchRelation, string>> = {
  六合: '六合，传统视为相处融洽、彼此补位',
  三合: '三合，传统视为志趣相近、易成合力',
  六冲: '六冲，传统视为节奏相反、需多让一步',
  六害: '六害，传统视为易生细碎摩擦',
  相刑: '相刑，传统视为易起口角争执',
  自刑: '自刑（同支），传统视为自我消耗，与对方无直接冲合',
}

/** 犯太岁的五类传统说法（按惯用顺序）。 */
export type TaiSuiRelation = '值太岁' | '冲太岁' | '刑太岁' | '害太岁' | '破太岁'
export const TAI_SUI_RELATIONS: readonly TaiSuiRelation[] = ['值太岁', '冲太岁', '刑太岁', '害太岁', '破太岁']

/**
 * 本命年支对流年地支（太岁）的"犯太岁"关系（0.38.0）。
 *
 * 与 branchRelation 的取舍不同：这里不挑主关系，命中的全部列出——
 * 寅遇申年既是冲太岁也是刑太岁，民间黄历两种都写，取一个会丢信息。
 * 同支只记「值太岁」（本命年），不再另记自刑；自刑按经典定义只认同支，
 * 辰午酉亥四支互见不计刑——部分历书把互见也记作刑太岁，口径不同，这里从严。
 */
export function taiSuiRelations(personBranch: string, yearBranch: string): TaiSuiRelation[] {
  if (personBranch === yearBranch) return ['值太岁']
  const out: TaiSuiRelation[] = []
  if (hitsPair(personBranch, yearBranch, LIU_CHONG)) out.push('冲太岁')
  if (XIANG_XING.some(group => group.includes(personBranch) && group.includes(yearBranch))) out.push('刑太岁')
  if (hitsPair(personBranch, yearBranch, LIU_HAI)) out.push('害太岁')
  if (hitsPair(personBranch, yearBranch, LIU_PO)) out.push('破太岁')
  return out
}

/** 犯太岁各类型的中性释义（只描述地支关系，不评价好坏）。 */
export const TAI_SUI_NOTES: Readonly<Record<TaiSuiRelation, string>> = {
  值太岁: '值太岁（本命年）：年支与流年地支相同',
  冲太岁: '冲太岁：年支与流年地支六冲',
  刑太岁: '刑太岁：年支与流年地支相刑',
  害太岁: '害太岁：年支与流年地支六害',
  破太岁: '破太岁：年支与流年地支六破',
}
