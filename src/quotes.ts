/**
 * 每日一句古语池（0.4.0 打卡面用）。
 *
 * 全部为真实公版古籍短句（作者卒年远超保护期，无版权风险），不杜撰；
 * 按日期确定性取一条（hash(YYYY-MM-DD) → 下标），同日同句、跨端一致。
 */

export interface DailyQuote {
  text: string
  source: string
}

const QUOTES: readonly DailyQuote[] = [
  { text: '静坐常思己过，闲谈莫论人非', source: '增广贤文' },
  { text: '良药苦口利于病，忠言逆耳利于行', source: '增广贤文' },
  { text: '责人之心责己，恕己之心恕人', source: '增广贤文' },
  { text: '一年之计在于春，一日之计在于晨', source: '增广贤文' },
  { text: '逢人且说三分话，未可全抛一片心', source: '增广贤文' },
  { text: '人无远虑，必有近忧', source: '论语·卫灵公' },
  { text: '己所不欲，勿施于人', source: '论语·卫灵公' },
  { text: '见贤思齐焉，见不贤而内自省也', source: '论语·里仁' },
  { text: '工欲善其事，必先利其器', source: '论语·卫灵公' },
  { text: '欲速则不达，见小利则大事不成', source: '论语·子路' },
  { text: '三人行，必有我师焉', source: '论语·述而' },
  { text: '不迁怒，不贰过', source: '论语·雍也' },
  { text: '千里之行，始于足下', source: '道德经' },
  { text: '合抱之木，生于毫末', source: '道德经' },
  { text: '天下难事，必作于易；天下大事，必作于细', source: '道德经' },
  { text: '知人者智，自知者明', source: '道德经' },
  { text: '上善若水，水善利万物而不争', source: '道德经' },
  { text: '祸兮福之所倚，福兮祸之所伏', source: '道德经' },
  { text: '天行健，君子以自强不息', source: '周易·乾' },
  { text: '地势坤，君子以厚德载物', source: '周易·坤' },
  { text: '君子藏器于身，待时而动', source: '周易·系辞' },
  { text: '积善之家，必有余庆', source: '周易·坤·文言' },
  { text: '穷则变，变则通，通则久', source: '周易·系辞' },
  { text: '满招损，谦受益', source: '尚书·大禹谟' },
  { text: '居安思危，思则有备', source: '左传' },
  { text: '前事不忘，后事之师', source: '战国策' },
  { text: '亡羊而补牢，未为迟也', source: '战国策' },
  { text: '行百里者半九十', source: '战国策' },
  { text: '锲而不舍，金石可镂', source: '荀子·劝学' },
  { text: '不积跬步，无以至千里', source: '荀子·劝学' },
  { text: '静以修身，俭以养德', source: '诫子书' },
  { text: '非淡泊无以明志，非宁静无以致远', source: '诫子书' },
  { text: '宠辱不惊，闲看庭前花开花落', source: '小窗幽记' },
  { text: '处世让一步为高，待人宽一分是福', source: '菜根谭' },
  { text: '径路窄处，留一步与人行', source: '菜根谭' },
  { text: '闲时吃紧，忙里悠闲', source: '菜根谭' },
  { text: '心不可不虚，虚则义理来居', source: '菜根谭' },
  { text: '知足不辱，知止不殆', source: '道德经' },
]

/** FNV-1a 与 fortune-daily 同款散列（本地小实现，避免客户端引入 fortune-daily 全量）。 */
function hashDate(text: string): number {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

/** 按日期确定性取一条古语：同日同句。 */
export function dailyQuote(date: string): DailyQuote {
  return QUOTES[hashDate(date) % QUOTES.length]
}

/** 古语池大小（测试与调试用）。 */
export const QUOTE_COUNT = QUOTES.length
