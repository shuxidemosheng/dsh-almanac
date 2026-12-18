import { type CalendarEvent } from './calendar-core.js';
/** RPC 结果形状：与宿主 ConnectionRpcHandlerResult 的结构兼容（ok/value 或 ok/error）。 */
export type CalendarRpcResult = {
    ok: true;
    value: unknown;
} | {
    ok: false;
    error: {
        code: string;
        message: string;
        details: Record<string, unknown>;
    };
};
/** 日程文件路径：优先 $DSH_HOME，否则 ~/.dsh。 */
export declare function calendarFilePath(): string;
/** 读取事件列表：文件不存在/损坏/字段非法都安全降级为空列表或跳过坏记录，绝不抛错。 */
export declare function loadCalendarEvents(file: string): CalendarEvent[];
/**
 * 生成 RPC 处理函数。file 参数仅供测试注入临时路径。
 * 宿主 ConnectionRpcHandler 的签名是 (endpoint, payload, signal, peer)，
 * 这里只消费前两个参数，其余忽略。
 */
export declare function createCalendarRpcHandler(file?: string): (endpoint: string, payload: unknown) => Promise<CalendarRpcResult>;
