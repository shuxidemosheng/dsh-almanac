/**
 * lunar-javascript API 探测脚本（仅开发期使用，不进发布包）。
 * 用法：node scripts/probe-lunar.mjs [YYYY-MM-DD] [HH:mm]
 * 目的：枚举 Lunar/EightChar 各方法在真实日期上的返回值，核对字段名与数据形状，
 *       为 src/lunar-core.ts 的封装提供依据。
 */
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { Solar, Lunar } = require('lunar-javascript')

const dateArg = process.argv[2] ?? '2026-11-29'
const [y, m, d] = dateArg.split('-').map(Number)

// —— Lunar（日级）——
const solar = Solar.fromYmd(y, m, d)
const lunar = solar.getLunar()

const dump = (label, fn) => {
  let out
  try {
    out = fn()
  } catch (e) {
    out = `!! ${e.message}`
  }
  console.log(`${label}: ${JSON.stringify(out)}`)
}

console.log('=== Lunar day-level ===')
dump('toFullString', () => lunar.toFullString().split('\n'))
dump('getYearInGanZhi', () => lunar.getYearInGanZhi())
dump('getMonthInGanZhi', () => lunar.getMonthInGanZhi())
dump('getDayInGanZhi', () => lunar.getDayInGanZhi())
dump('getYearShengXiao', () => lunar.getYearShengXiao())
dump('getDayShengXiao', () => lunar.getDayShengXiao())
dump('getJieQi', () => lunar.getJieQi())
dump('getCurrentJieQi', () => lunar.getCurrentJieQi())
dump('getNextJieQi', () => { const j = lunar.getNextJieQi(); return { name: j.getName(), solar: String(j.getSolar()) } })
dump('getDayYi', () => lunar.getDayYi())
dump('getDayJi', () => lunar.getDayJi())
dump('getDayChong', () => lunar.getDayChong())
dump('getDayChongDesc', () => lunar.getDayChongDesc())
dump('getDayChongShengXiao', () => lunar.getDayChongShengXiao())
dump('getDaySha', () => lunar.getDaySha())
dump('getZhiXing', () => lunar.getZhiXing())
dump('getDayPositionXi', () => lunar.getDayPositionXi())
dump('getDayPositionXiDesc', () => lunar.getDayPositionXiDesc())
dump('getDayPositionCai', () => lunar.getDayPositionCai())
dump('getDayPositionCaiDesc', () => lunar.getDayPositionCaiDesc())
dump('getDayPositionFu', () => lunar.getDayPositionFu())
dump('getDayPositionFuDesc', () => lunar.getDayPositionFuDesc())
dump('getDayNaYin', () => lunar.getDayNaYin())
dump('getYearNaYin', () => lunar.getYearNaYin())
dump('getMonthNaYin', () => lunar.getMonthNaYin())
dump('getPengZuGan', () => lunar.getPengZuGan())
dump('getPengZuZhi', () => lunar.getPengZuZhi())
dump('getXiu', () => lunar.getXiu())
dump('getZheng', () => lunar.getZheng())
dump('getAnimal', () => lunar.getAnimal())
dump('getGong', () => lunar.getGong())
dump('getShou', () => lunar.getShou())
dump('getYue', () => lunar.getYue())
dump('getDayInChinese', () => lunar.getDayInChinese())
dump('getMonthInChinese', () => lunar.getMonthInChinese())
dump('getFestivals', () => [...lunar.getFestivals()])
dump('getOtherFestivals', () => [...lunar.getOtherFestivals()])
dump('getDayLu', () => lunar.getDayLu())
dump('getDayPositionTai', () => lunar.getDayPositionTai())
dump('getDayJianChu', () => lunar.getDayJianChu?.())

console.log('\n=== 十二建除/吉神凶煞 (via LunarUtil?) ===')
dump('getDayXun', () => lunar.getDayXun())
dump('getDayXunKong', () => lunar.getDayXunKong())
dump('getYearXun', () => lunar.getYearXun())
dump('getTaiSui', () => lunar.getTaiSui?.())
dump('getDayTianShen', () => lunar.getDayTianShen())
dump('getDayTianShenLuck', () => lunar.getDayTianShenLuck())
dump('getDayTianShenType', () => lunar.getDayTianShenType())

console.log('\n=== EightChar（无时辰，默认 12:00 探测） ===')
const solarTime = Solar.fromYmdHms(y, m, d, 14, 30, 0)
const lunarTime = solarTime.getLunar()
const bazi = lunarTime.getEightChar()
dump('toFullString', () => bazi.toFullString().split('\n'))
dump('getYear/getGanZhi', () => bazi.getYear().getGanZhi())
dump('getMonth/getGanZhi', () => bazi.getMonth().getGanZhi())
dump('getDay/getGanZhi', () => bazi.getDay().getGanZhi())
dump('getTime/getGanZhi', () => bazi.getTime().getGanZhi())
dump('year NaYin', () => bazi.getYear().getNaYin())
dump('day NaYin', () => bazi.getDay().getNaYin())
dump('getTaiYuan', () => bazi.getTaiYuan())
dump('getMingGong', () => bazi.getMingGong())
dump('getShenGong', () => bazi.getShenGong())
dump('getShiShenGan (day pillar)', () => bazi.getDay().getShiShenGan?.() ?? bazi.getDay().getShiShenGanZhi?.())
dump('DaYun', () => bazi.getDaYun().slice(0, 4).map(dy => ({ gz: dy.getGanZhi(), startAge: dy.getStartAge(), startYear: dy.getStartYear(), startSolar: String(dy.getStartSolar()) })))
dump('sect', () => bazi.getSect?.())
dump('getYearWuXing / day WuXing', () => [bazi.getYear().getWuXing?.(), bazi.getDay().getWuXing?.()])
dump('NaYin all four', () => [bazi.getYear().getNaYin(), bazi.getMonth().getNaYin(), bazi.getDay().getNaYin(), bazi.getTime().getNaYin()])
dump('ShiShenZhi', () => [bazi.getYear().getShiShenZhi?.(), bazi.getMonth().getShiShenZhi?.(), bazi.getDay().getShiShenZhi?.(), bazi.getTime().getShiShenZhi?.()])
dump('getShiShenYearGan etc', () => [bazi.getYear().getShiShenGan?.(), bazi.getMonth().getShiShenGan?.(), bazi.getTime().getShiShenGan?.()])

console.log('\n=== 晚子时 sect 差异（23:30 探测） ===')
const lateZi = Solar.fromYmdHms(y, m, d, 23, 30, 0).getLunar().getEightChar()
dump('sect=1 day pillar', () => { lateZi.setSect(1); return lateZi.getDay().getGanZhi() })
dump('sect=2 day pillar', () => { lateZi.setSect(2); return lateZi.getDay().getGanZhi() })

console.log('\n=== Lunar 输入（农历转公历） ===')
dump('Lunar.fromYmd', () => String(Lunar.fromYmd(2024, 1, 1).getSolar()))
dump('Lunar.fromYmdHms', () => String(Lunar.fromYmdHms(1998, 7, 2, 14, 0, 0).getSolar()))

console.log('\n=== 节气切换月干支（2026-12-07 大雪前后） ===')
for (const dd of ['2026-12-06', '2026-12-07', '2026-12-08']) {
  const [yy, mm, day] = dd.split('-').map(Number)
  const l = Solar.fromYmd(yy, mm, day).getLunar()
  dump(`${dd}`, () => ({ monthGz: l.getMonthInGanZhi(), jieqi: l.getJieQi(), prevJq: l.getPrevJieQi().getName() }))
}
