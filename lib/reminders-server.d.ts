export interface ReminderSchedulerDeps {
    calendarFile?: string;
    stateFile?: string;
    now?: () => number;
    notify?: (title: string, body: string) => void | Promise<unknown>;
    logger?: {
        warn(...args: unknown[]): void;
    };
}
export interface ReminderTickResult {
    fired: number;
    pending: number;
}
/** 执行一轮检查（纯文件 I/O + 注入时钟/通知，便于单测）。 */
export declare function runReminderTick(deps?: ReminderSchedulerDeps): ReminderTickResult;
/** 启动后台调度器：立即检查一次，之后每 intervalMs（默认 20s）检查；返回停止函数。 */
export declare function startReminderScheduler(deps?: ReminderSchedulerDeps & {
    intervalMs?: number;
}): () => void;
