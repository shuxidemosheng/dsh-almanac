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
/** 存储层操作结果：成功带事件/列表，失败带稳定错误码与中文原因。 */
export type CalendarOpResult<T> = ({
    ok: true;
} & T) | {
    ok: false;
    code: string;
    message: string;
};
/** 日程文件路径：优先 $DSH_HOME，否则 ~/.dsh。每次调用时读取环境变量（测试可注入）。 */
export declare function calendarFilePath(): string;
/** 读取事件列表：文件不存在/损坏/字段非法都安全降级为空列表或跳过坏记录，绝不抛错。 */
export declare function loadCalendarEvents(file: string): CalendarEvent[];
/** 列出全部事件（可选注入文件路径；缺省用 $DSH_HOME/almanac-calendar.json）。 */
export declare function listCalendarEvents(file?: string): CalendarEvent[];
/** 新增一条事件：校验输入、检查上限、生成 id 并原子落盘。 */
export declare function addCalendarEvent(input: unknown, file?: string): CalendarOpResult<{
    event: CalendarEvent;
}>;
/** 按 id 修改事件的部分字段；保留 id 与 createdAt。 */
export declare function updateCalendarEvent(id: unknown, patch: unknown, file?: string): CalendarOpResult<{
    event: CalendarEvent;
}>;
/** 按 id 删除事件；不存在时返回 not-found。 */
export declare function removeCalendarEvent(id: unknown, file?: string): CalendarOpResult<{
    removed: string;
}>;
/**
 * 生成 RPC 处理函数。file 参数仅供测试注入临时路径。
 * 宿主 ConnectionRpcHandler 的签名是 (endpoint, payload, signal, peer)，
 * 这里只消费前两个参数，其余忽略。
 */
export declare function createCalendarRpcHandler(file?: string, reminderStateFile?: string): (endpoint: string, payload: unknown) => Promise<CalendarRpcResult>;
