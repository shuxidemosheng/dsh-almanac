/**
 * 提醒状态文件（0.30.0，服务端）：`$DSH_HOME/almanac-reminders.json`。
 *
 * 为什么需要它：
 * - 应用关闭窗口后只是隐藏到托盘，宿主 Node 进程仍在跑；提醒由宿主进程的后台调度器
 *   统一判定并弹系统通知，不再依赖页面 localStorage（页面被挂起/刷新会丢状态）。
 * - 同时保留 pending 队列：提醒弹出时入队，客户端轮询取走并显示卡片横幅后确认；
 *   窗口关着时弹的提醒，重新打开窗口还能看到「补看」横幅。
 *
 * 存储层按外部输入对待：文件损坏/字段非法安全降级为空状态，绝不抛错。
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
export const PENDING_LIMIT = 20;
export const PENDING_TTL_MS = 24 * 60 * 60 * 1000;
/** 状态文件路径：优先 $DSH_HOME，否则 ~/.dsh。每次调用时读取环境变量（测试可注入）。 */
export function reminderStatePath() {
    const env = process.env.DSH_HOME;
    const home = typeof env === 'string' && env.trim() !== '' ? env.trim() : join(homedir(), '.dsh');
    return join(home, 'almanac-reminders.json');
}
export function emptyReminderState() {
    return { version: 1, lastCheck: null, notified: {}, pending: [] };
}
/** 读取状态；文件缺失/损坏/字段非法都降级为空状态。 */
export function loadReminderState(file) {
    const target = file ?? reminderStatePath();
    let raw;
    try {
        raw = readFileSync(target, 'utf8');
    }
    catch {
        return emptyReminderState();
    }
    try {
        const parsed = JSON.parse(raw);
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed))
            return emptyReminderState();
        const record = parsed;
        const lastCheck = typeof record.lastCheck === 'number' && Number.isFinite(record.lastCheck) && record.lastCheck > 0
            ? record.lastCheck
            : null;
        const notified = {};
        if (record.notified !== null && typeof record.notified === 'object' && !Array.isArray(record.notified)) {
            for (const [key, value] of Object.entries(record.notified)) {
                if (value === true)
                    notified[key] = true;
            }
        }
        const pending = [];
        if (Array.isArray(record.pending)) {
            for (const item of record.pending) {
                if (item === null || typeof item !== 'object')
                    continue;
                const entry = item;
                if (typeof entry.id !== 'string' || typeof entry.at !== 'string' || typeof entry.text !== 'string')
                    continue;
                if (Number.isNaN(Date.parse(entry.at)))
                    continue;
                pending.push({ id: entry.id, at: entry.at, text: entry.text });
            }
        }
        return { version: 1, lastCheck, notified, pending: pending.slice(-PENDING_LIMIT) };
    }
    catch {
        return emptyReminderState();
    }
}
/** 原子写回（临时文件 + rename）；失败不抛错（返回 false，由调用方记日志）。 */
export function saveReminderState(state, file) {
    const target = file ?? reminderStatePath();
    try {
        mkdirSync(dirname(target), { recursive: true });
        const tmp = `${target}.tmp`;
        writeFileSync(tmp, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
        renameSync(tmp, target);
        return true;
    }
    catch {
        return false;
    }
}
/** 清掉超过 24 小时的 pending（按 at 判断）；不修改原对象。 */
export function prunePending(state, nowMs) {
    const pending = state.pending.filter(item => {
        const at = Date.parse(item.at);
        return Number.isFinite(at) && nowMs - at <= PENDING_TTL_MS;
    });
    return { ...state, pending };
}
/** 入队一批提醒（先清过期，再追加，保留最新 PENDING_LIMIT 条）。 */
export function addPending(state, items, nowMs) {
    const pruned = prunePending(state, nowMs);
    const next = items.map(item => ({
        id: item.id ?? randomUUID(),
        at: item.at,
        text: item.text,
    }));
    return { ...pruned, pending: [...pruned.pending, ...next].slice(-PENDING_LIMIT) };
}
/** 客户端确认已展示后移除对应 pending。 */
export function ackPending(state, ids) {
    const remove = new Set(ids);
    return { ...state, pending: state.pending.filter(item => !remove.has(item.id)) };
}
