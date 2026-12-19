export interface PendingReminder {
    id: string;
    /** 入队时间（ISO 8601） */
    at: string;
    text: string;
}
export interface ReminderState {
    version: 1;
    /** 上次检查时间（毫秒时间戳）；null 表示从未检查过 */
    lastCheck: number | null;
    /** 已提醒去重键：eventId|ymd|time */
    notified: Record<string, boolean>;
    /** 待客户端展示的提醒（最多 20 条，24 小时过期） */
    pending: PendingReminder[];
}
export declare const PENDING_LIMIT = 20;
export declare const PENDING_TTL_MS: number;
/** 状态文件路径：优先 $DSH_HOME，否则 ~/.dsh。每次调用时读取环境变量（测试可注入）。 */
export declare function reminderStatePath(): string;
export declare function emptyReminderState(): ReminderState;
/** 读取状态；文件缺失/损坏/字段非法都降级为空状态。 */
export declare function loadReminderState(file?: string): ReminderState;
/** 原子写回（临时文件 + rename）；失败不抛错（返回 false，由调用方记日志）。 */
export declare function saveReminderState(state: ReminderState, file?: string): boolean;
/** 清掉超过 24 小时的 pending（按 at 判断）；不修改原对象。 */
export declare function prunePending(state: ReminderState, nowMs: number): ReminderState;
/** 入队一批提醒（先清过期，再追加，保留最新 PENDING_LIMIT 条）。 */
export declare function addPending(state: ReminderState, items: readonly {
    id?: string;
    at: string;
    text: string;
}[], nowMs: number): ReminderState;
/** 客户端确认已展示后移除对应 pending。 */
export declare function ackPending(state: ReminderState, ids: readonly string[]): ReminderState;
