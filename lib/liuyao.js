/**
 * 六爻·摇卦与装卦（0.7.0）。
 *
 * 三枚铜钱掷六次，自初爻至上爻。数值约定（通行记法）：
 *   9 老阳（三背）、8 少阴（二背一字）、7 少阳（一背二字）、6 老阴（三字）。
 * 老阳老阴为动爻，动则变。
 *
 * 0.7.0 起为完整装卦：八宫归属、纳甲、六亲、世应、六神，均由 `najia.ts` 计算。
 * 变卦同样装卦，六亲以变卦自身的卦宫为准（这是六爻通例，不是本卦宫）。
 *
 * **仍不做的**：断卦（用神、旺衰、应期）。那属于解读，没有唯一答案，
 * 本工具只把盘面摊开，不下结论。
 *
 * 0.14.0 起附 `trace` 推导链：八宫 → 世应 → 纳甲 → 六亲 → 六神（→ 变卦），
 * 与小六壬的 steps 同构，每一步都能手算复核。
 */
import { applyMovingLines, makeHexagram, toBrief, trigramByLines } from './gua.js';
import { LINE_ORDINALS, palaceOf, sixGods, zhuangGua, zhuangGuaTrace } from './najia.js';
/** 数值 → 传统名称。 */
const LINE_NAMES = {
    9: '老阳（三背）',
    8: '少阴（二背一字）',
    7: '少阳（一背二字）',
    6: '老阴（三字）',
};
const LIUYAO_NOTE = '六爻按通行本装卦：八宫、纳甲、六亲、世应、六神俱备；六亲以本卦宫为准，变卦以其自身宫为准。断卦层面（用神、旺衰、应期）不做，只给盘面。程序摇卦的随机性弱于亲手摇卦，仅供娱乐与推演练习。';
/**
 * 掷一爻：三枚铜钱，背面数决定老/少。
 * 三背 = 9（老阳），二背 = 8（少阴），一背 = 7（少阳），零背 = 6（老阴）。
 */
function tossLine() {
    let backs = 0;
    for (let coin = 0; coin < 3; coin += 1) {
        if (Math.random() < 0.5)
            backs += 1;
    }
    if (backs === 3)
        return 9;
    if (backs === 2)
        return 8;
    if (backs === 1)
        return 7;
    return 6;
}
/**
 * 起卦并装卦。
 *
 * @param values 六爻数值（6-9），自初爻至上爻；省略则由程序摇卦
 * @param dayGan 日干，用于起六神（甲乙青龙、丙丁朱雀、戊勾陈、己螣蛇、庚辛白虎、壬癸玄武）
 * @param solarTime 真太阳时/夏令时校正摘要（0.14.0）：调用方按校正后的日辰取 dayGan 时一并传入，仅用于展示
 */
export function buildLiuyao(values, dayGan = '甲', solarTime) {
    const random = values === undefined;
    const raw = random ? Array.from({ length: 6 }, () => tossLine()) : [...values];
    if (raw.length !== 6) {
        throw new Error(`liuyao needs exactly 6 line values, got ${raw.length}`);
    }
    for (const value of raw) {
        if (![6, 7, 8, 9].includes(value)) {
            throw new Error(`each line value must be 6/7/8/9, got ${String(value)}`);
        }
    }
    // 卦码：老阳(9)/少阳(7) 为阳(1)，老阴(6)/少阴(8) 为阴(0)，自下而上。
    const yinYangLines = raw.map(value => (value === 7 || value === 9 ? 1 : 0));
    const mark = yinYangLines.join('');
    const info = palaceOf(mark);
    const details = zhuangGua(mark);
    const gods = sixGods(dayGan);
    const lines = raw.map((value, index) => {
        const position = index + 1;
        const detail = details[index];
        const shiYing = position === info.shi ? '世' : position === info.ying ? '应' : undefined;
        return {
            position,
            value,
            yinYang: value === 7 || value === 9 ? '阳' : '阴',
            moving: value === 6 || value === 9,
            description: LINE_NAMES[value],
            ganZhi: detail.ganZhi,
            wuXing: detail.wuXing,
            liuQin: detail.liuQin,
            liuShen: gods[index],
            ...(shiYing === undefined ? {} : { shiYing }),
        };
    });
    const original = makeHexagram(trigramByLines(yinYangLines.slice(3, 6)), trigramByLines(yinYangLines.slice(0, 3)), yinYangLines);
    const movingLines = lines.filter(line => line.moving).map(line => line.position);
    const trace = zhuangGuaTrace(mark, dayGan);
    // 变卦：动爻取反后重新装卦，六亲按变卦自身的宫算。
    let changedPart = {};
    if (movingLines.length > 0) {
        const changedHex = applyMovingLines(original, movingLines);
        const changedMark = changedHex.lines.join('');
        const changedInfo = palaceOf(changedMark);
        changedPart = {
            changed: toBrief(changedHex),
            changedPalace: changedInfo.palace,
            changedLines: zhuangGua(changedMark).map(detail => ({
                ganZhi: detail.ganZhi,
                wuXing: detail.wuXing,
                liuQin: detail.liuQin,
            })),
        };
        const movingNames = movingLines.map(position => LINE_ORDINALS[position - 1]).join('、');
        trace.push({
            label: '变卦',
            detail: `动爻 ${movingNames} 阴阳取反 → 变卦「${changedHex.name}」，属${changedInfo.palace}宫（${changedInfo.palaceWuXing}）；变卦六亲改以变卦自身宫「${changedInfo.palaceWuXing}」为我重排。`,
        });
    }
    return {
        lines,
        original: toBrief(original),
        ...changedPart,
        movingLines,
        random,
        palace: info.palace,
        palaceWuXing: info.palaceWuXing,
        positionName: info.positionName,
        shi: info.shi,
        ying: info.ying,
        dayGan,
        trace,
        ...(solarTime === undefined ? {} : { solarTime }),
        note: LIUYAO_NOTE,
    };
}
