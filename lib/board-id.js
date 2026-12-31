const BOARD_PREFIX = {
    liuyao: 'yl',
    meihua: 'mh',
    xiaoliuren: 'xl',
    ziwei: 'zw',
    lingqian: 'lq',
};
/** FNV-1a 32 位哈希（对 UTF-16 code unit 逐位混合），返回 8 位 base36。 */
function fnv1a32(text) {
    let hash = 0x811c9dc5;
    for (let index = 0; index < text.length; index += 1) {
        hash ^= text.charCodeAt(index);
        hash = Math.imul(hash, 0x01000193) >>> 0;
    }
    return hash.toString(36).padStart(8, '0');
}
/** 由「类型 + 规范化 key」生成影子盘 ID，如 "zw-0a1b2c3d"。 */
export function boardIdOf(kind, key) {
    return `${BOARD_PREFIX[kind]}-${fnv1a32(`${kind}|${key}`)}`;
}
/** 六爻盘 ID：六爻数值 + 日干 + 起卦方式（手报 / 程序摇卦）。 */
export function liuyaoBoardId(result) {
    const values = result.lines.map(line => line.value).join('');
    return boardIdOf('liuyao', `${values}|${result.dayGan}|${result.random ? 'r' : 'm'}`);
}
/** 梅花盘 ID：起卦方式 + 公历时刻 + 时辰 + 取数（报数模式带所报两数）。 */
export function meihuaBoardId(result) {
    const cast = result.castNumbers === undefined
        ? ''
        : `${result.castNumbers.upper},${result.castNumbers.lower},${result.castNumbers.hourAdded}`;
    return boardIdOf('meihua', `${result.mode}|${result.solarText}|${result.hour}|${result.numbers.upperSum}|${result.numbers.totalSum}|${cast}`);
}
/** 小六壬盘 ID：公历日期 + 时辰。 */
export function xiaoliurenBoardId(result) {
    return boardIdOf('xiaoliuren', `${result.solarText}|${result.hour}`);
}
/** 紫微盘 ID：盘面指纹（十二宫星曜 + 四化）+ 流年干支（有则带）。 */
export function ziweiBoardId(chart) {
    const fingerprint = chart.palaces
        .map(palace => `${palace.branch}:${palace.stars.map(star => `${star.name}${star.hua ?? ''}`).join(',')}`)
        .join('|');
    return boardIdOf('ziwei', `${fingerprint}|${chart.liuNian === undefined ? '' : chart.liuNian.ganZhi}`);
}
/** 灵签盘 ID：签号（同一支签同一 ID；抽签事件本身随机，不参与指纹）。 */
export function lingqianBoardId(sign) {
    return boardIdOf('lingqian', `sign-${sign.number}`);
}
