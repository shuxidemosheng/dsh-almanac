export interface NotifyCommand {
    command: string;
    args: string[];
}
export interface NotifyResult {
    ok: boolean;
    channel: string;
    error?: string;
}
/** 构造平台通知命令（纯函数，便于单测；不支持平台返回 null）。 */
export declare function buildNotifyCommand(platform: NodeJS.Platform, title: string, body: string): NotifyCommand | null;
/** 弹系统通知（异步、不抛错；失败返回 ok:false，由调用方记日志/忽略）。 */
export declare function notifyOs(title: string, body: string, platform?: NodeJS.Platform): Promise<NotifyResult>;
