/**
 * 影子盘 ID（2026-12-31）：给占卜盘面一个确定性的短 ID（盘面的「影子」/指纹）。
 *
 * 用途：
 * - 证据卡标题旁显示、随「复制速览」与导出 .md/.png 一起带走；
 * - 存入卦例库时记在 `boardId` 字段（列表可见、JSONL 导出自动带上）；
 * - 发给模型解读的提问文本引用同一张盘。
 * 语义：同一组输入 → 同一 ID（重排/复现后可用 ID 核对是不是同一张盘）；不是安全用途，
 * 只是 FNV-1a 32 位哈希转 8 位 base36。前缀区分占卜类型：yl 六爻 / mh 梅花 / xl 小六壬 / zw 紫微 / lq 灵签。
 */
import type { FortuneSign, LiuyaoResult, MeihuaResult, XiaoLiuRenResult, ZiweiChart } from './types.js';
export type BoardKind = 'liuyao' | 'meihua' | 'xiaoliuren' | 'ziwei' | 'lingqian';
/** 由「类型 + 规范化 key」生成影子盘 ID，如 "zw-0a1b2c3d"。 */
export declare function boardIdOf(kind: BoardKind, key: string): string;
/** 六爻盘 ID：六爻数值 + 日干 + 起卦方式（手报 / 程序摇卦）。 */
export declare function liuyaoBoardId(result: Pick<LiuyaoResult, 'lines' | 'dayGan' | 'random'>): string;
/** 梅花盘 ID：起卦方式 + 公历时刻 + 时辰 + 取数（报数模式带所报两数）。 */
export declare function meihuaBoardId(result: Pick<MeihuaResult, 'mode' | 'solarText' | 'hour' | 'numbers' | 'castNumbers'>): string;
/** 小六壬盘 ID：公历日期 + 时辰。 */
export declare function xiaoliurenBoardId(result: Pick<XiaoLiuRenResult, 'solarText' | 'hour'>): string;
/** 紫微盘 ID：盘面指纹（十二宫星曜 + 四化）+ 流年干支（有则带）。 */
export declare function ziweiBoardId(chart: Pick<ZiweiChart, 'palaces' | 'liuNian'>): string;
/** 灵签盘 ID：签号（同一支签同一 ID；抽签事件本身随机，不参与指纹）。 */
export declare function lingqianBoardId(sign: Pick<FortuneSign, 'number'>): string;
