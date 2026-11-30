/**
 * 合婚比对（0.6.0）：拿两个人的八字做"关系"层面的对照。
 *
 * 刻意只输出关系类型与五行分布，不打分、不给"合不合"的结论：
 * 合婚在民间流派众多（年命纳音、生肖冲合、日柱配偶宫、五行互补各有轻重），
 * 任何单一评分都会把"某一种说法"包装成"结论"。这里把可核对的部分摊开，
 * 判断留给用户。
 */
import { branchOfGanZhi, branchRelation, RELATION_NOTES } from './ganzhi-utils.js'
import type { CompatibilityResult } from './types.js'

/** 五行固定顺序，输出时保持稳定。 */
const WU_XING = ['木', '火', '土', '金', '水'] as const

/** 一对地支的关系信息；无关系时 note 说明"无冲无合"。 */
function pairInfo(selfGanZhi: string, partnerGanZhi: string) {
  const selfBranch = branchOfGanZhi(selfGanZhi)
  const partnerBranch = branchOfGanZhi(partnerGanZhi)
  const relation = branchRelation(selfBranch, partnerBranch)
  return {
    self: selfBranch,
    partner: partnerBranch,
    ...(relation === undefined ? {} : { relation }),
    note: relation === undefined ? '两支无冲无合' : RELATION_NOTES[relation],
  }
}

/**
 * 五行互补：一方为 0、另一方 >= 2 的五行。
 *
 * 阈值取 2 而不是 1：四柱一共八个字，某五行出现 1 次只是"有"，谈不上"旺"，
 * 拿它当互补项容易把话说满。
 */
function complementOf(
  selfCounts: Record<string, number>,
  partnerCounts: Record<string, number>,
): { items: string[]; details: string[] } {
  const items: string[] = []
  const details: string[] = []
  for (const wx of WU_XING) {
    const mine = selfCounts[wx] ?? 0
    const theirs = partnerCounts[wx] ?? 0
    if (mine === 0 && theirs >= 2) {
      items.push(wx)
      details.push(`本方无${wx}，对方${wx}有 ${theirs} 个`)
    } else if (theirs === 0 && mine >= 2) {
      items.push(wx)
      details.push(`对方无${wx}，本方${wx}有 ${mine} 个`)
    }
  }
  return { items, details }
}

/**
 * 比对双方八字。
 *
 * @param self 本方：年柱、日柱与五行计数
 * @param partner 对方：同上
 */
export function compareCompatibility(
  self: { year: string; day: string; wuXingCounts: Record<string, number> },
  partner: { year: string; day: string; wuXingCounts: Record<string, number> },
): CompatibilityResult {
  const { items, details } = complementOf(self.wuXingCounts, partner.wuXingCounts)

  const notes: string[] = [
    '年支看生肖位（传统上重"合"），日支看配偶宫（传统上重"冲"），两者结论可以不同，不代表矛盾。',
  ]
  if (details.length > 0) notes.push(...details)
  else notes.push('双方五行分布接近，没有"一方缺、另一方旺"的明显互补项。')

  return {
    partnerPillars: { year: partner.year, day: partner.day },
    yearBranches: pairInfo(self.year, partner.year),
    dayBranches: pairInfo(self.day, partner.day),
    wuXingComplement: items,
    wuXingNote: items.length === 0
      ? '无明显五行互补'
      : `互补五行：${items.join('、')}`,
    notes,
  }
}
