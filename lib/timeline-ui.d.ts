/**
 * 时间线 / 即将到来的**纯展示组件**（0.46.0）。
 *
 * 和 companion-ui.tsx 同一思路：不 import client.tsx、不碰 window/document/localStorage，
 * 数据全部由 props 传入（timeline-core / upcoming-core 的纯函数结果），所以可以用
 * react-dom/server 的 renderToStaticMarkup 在 Node 里直接渲染并断言（UI 冒烟测试）。
 */
import type { ReactElement } from 'react';
import type { TimelineDay } from './timeline-core.js';
import type { UpcomingItem } from './upcoming-core.js';
/** 纸本色板里这些组件真正用到的字段（client 的 Palette 结构兼容，可直接传）。 */
export interface UiPalette {
    yi: string;
    ji: string;
    seal: string;
    revealBg: string;
    revealBorder: string;
    ink: string;
    gold: string;
}
/**
 * 「某一天」的统一视图卡（P0-1）：一屏看完这一天的黄历摘要 + 打卡 + 日程 + 手账 + 卦例 + 未来信 + 生日。
 * 没有任何记录的日子不假装热闹，只给一句「这一天没有留下记录」。
 */
export declare function TimelineDayCard({ palette, day }: {
    palette: UiPalette;
    day: TimelineDay;
}): ReactElement;
/**
 * 「即将到来」清单（P0-2）：未来 N 天的日程 / 生日 / 未来信 / 节气，按日期升序。
 * 空清单返回一行说明（不返回 null，避免调用方还要再判一次）。
 */
export declare function UpcomingList({ palette, items }: {
    palette: UiPalette;
    items: readonly UpcomingItem[];
}): ReactElement;
