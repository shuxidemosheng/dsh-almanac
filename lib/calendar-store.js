/**
 * 日历事件的服务端持久化与 RPC 处理（0.18.0，0.19.0 补 update 与导出函数）。
 *
 * 只被服务端入口（index.ts）引入：用 node:fs 读写插件自有 JSON 文件
 * （`$DSH_HOME/almanac-calendar.json`，缺省 `~/.dsh/almanac-calendar.json`），
 * 临时文件 + rename 原子替换。不依赖宿主内部存储包，旧宿主也能用。
 *
 * 两套消费方共用同一组函数：
 * - RPC 通道 `/almanac-calendar`（客户端 ctx.connection.rpc.call）：list / add / update / remove
 * - 模型工具 calendar_event（index.ts）：add / list / update / remove
 */
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { MAX_EVENTS, applyEventPatch, normalizeEventInput, normalizeStoredEvent, } from './calendar-core.js';
import { ackPending, loadReminderState, prunePending, reminderStatePath, saveReminderState } from './reminder-store.js';
function fail(code, message) {
    return { ok: false, code, message };
}
/** 日程文件路径：优先 $DSH_HOME，否则 ~/.dsh。每次调用时读取环境变量（测试可注入）。 */
export function calendarFilePath() {
    const env = process.env.DSH_HOME;
    const home = typeof env === 'string' && env.trim() !== '' ? env.trim() : join(homedir(), '.dsh');
    return join(home, 'almanac-calendar.json');
}
/** 读取事件列表：文件不存在/损坏/字段非法都安全降级为空列表或跳过坏记录，绝不抛错。 */
export function loadCalendarEvents(file) {
    let raw;
    try {
        raw = readFileSync(file, 'utf8');
    }
    catch {
        return [];
    }
    try {
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed)
            ? parsed
            : (typeof parsed === 'object' && parsed !== null && Array.isArray(parsed.events)
                ? parsed.events
                : []);
        return list.map(normalizeStoredEvent).filter((event) => event !== null);
    }
    catch {
        return [];
    }
}
/** 原子写回（临时文件 + rename）。目录不存在时先创建。 */
function saveCalendarEvents(file, events) {
    mkdirSync(dirname(file), { recursive: true });
    const tmp = `${file}.tmp`;
    writeFileSync(tmp, `${JSON.stringify({ version: 1, events }, null, 2)}\n`, 'utf8');
    renameSync(tmp, file);
}
/** 列出全部事件（可选注入文件路径；缺省用 $DSH_HOME/almanac-calendar.json）。 */
export function listCalendarEvents(file) {
    return loadCalendarEvents(file ?? calendarFilePath());
}
/** 新增一条事件：校验输入、检查上限、生成 id 并原子落盘。 */
export function addCalendarEvent(input, file) {
    const target = file ?? calendarFilePath();
    const parsed = normalizeEventInput(input);
    if (!parsed.ok)
        return fail('calendar/invalid', parsed.message);
    const events = loadCalendarEvents(target);
    if (events.length >= MAX_EVENTS)
        return fail('calendar/full', `最多保存 ${MAX_EVENTS} 条日程`);
    const event = {
        id: `ev-${randomUUID().slice(0, 8)}`,
        ...parsed.value,
        createdAt: new Date().toISOString(),
    };
    saveCalendarEvents(target, [...events, event]);
    return { ok: true, event };
}
/** 按 id 修改事件的部分字段；保留 id 与 createdAt。 */
export function updateCalendarEvent(id, patch, file) {
    if (typeof id !== 'string' || id.trim() === '')
        return fail('calendar/invalid', '缺少日程 id');
    const target = file ?? calendarFilePath();
    const events = loadCalendarEvents(target);
    const index = events.findIndex(event => event.id === id);
    if (index === -1)
        return fail('calendar/not-found', '日程不存在');
    const existing = events[index];
    const merged = applyEventPatch(existing, patch);
    if (!merged.ok)
        return fail('calendar/invalid', merged.message);
    const updated = {
        id: existing.id,
        ...merged.value,
        createdAt: existing.createdAt,
    };
    const next = events.slice();
    next[index] = updated;
    saveCalendarEvents(target, next);
    return { ok: true, event: updated };
}
/** 按 id 删除事件；不存在时返回 not-found。 */
export function removeCalendarEvent(id, file) {
    if (typeof id !== 'string' || id.trim() === '')
        return fail('calendar/invalid', '缺少日程 id');
    const target = file ?? calendarFilePath();
    const events = loadCalendarEvents(target);
    const next = events.filter(event => event.id !== id);
    if (next.length === events.length)
        return fail('calendar/not-found', '日程不存在');
    saveCalendarEvents(target, next);
    return { ok: true, removed: id };
}
function toRpc(result) {
    if (result.ok) {
        const { ok: _ok, ...value } = result;
        return { ok: true, value };
    }
    return { ok: false, error: { code: result.code, message: result.message, details: {} } };
}
/**
 * 生成 RPC 处理函数。file 参数仅供测试注入临时路径。
 * 宿主 ConnectionRpcHandler 的签名是 (endpoint, payload, signal, peer)，
 * 这里只消费前两个参数，其余忽略。
 */
export function createCalendarRpcHandler(file, reminderStateFile) {
    return async (endpoint, payload) => {
        try {
            const target = file ?? calendarFilePath();
            if (endpoint === 'list') {
                return { ok: true, value: { events: loadCalendarEvents(target) } };
            }
            if (endpoint === 'reminders-pending') {
                // 0.30.0：后台调度器弹过的提醒（客户端开窗后取走显示卡片横幅并确认）
                const stateTarget = reminderStateFile ?? reminderStatePath();
                const state = loadReminderState(stateTarget);
                const pruned = prunePending(state, Date.now());
                if (pruned.pending.length !== state.pending.length)
                    saveReminderState(pruned, stateTarget);
                return { ok: true, value: { reminders: pruned.pending } };
            }
            if (endpoint === 'reminders-ack') {
                const record = typeof payload === 'object' && payload !== null ? payload : {};
                const ids = Array.isArray(record.ids) ? record.ids.filter((item) => typeof item === 'string') : [];
                const stateTarget = reminderStateFile ?? reminderStatePath();
                saveReminderState(ackPending(loadReminderState(stateTarget), ids), stateTarget);
                return { ok: true, value: { ok: true } };
            }
            if (endpoint === 'add') {
                return toRpc(addCalendarEvent(payload, target));
            }
            if (endpoint === 'update') {
                const record = typeof payload === 'object' && payload !== null ? payload : {};
                return toRpc(updateCalendarEvent(record.id, record.patch, target));
            }
            if (endpoint === 'remove') {
                const id = typeof payload === 'object' && payload !== null
                    ? payload.id
                    : undefined;
                return toRpc(removeCalendarEvent(id, target));
            }
            return { ok: false, error: { code: 'calendar/unknown-endpoint', message: `未知操作：${endpoint}`, details: {} } };
        }
        catch (error) {
            return {
                ok: false,
                error: {
                    code: 'calendar/internal',
                    message: error instanceof Error ? error.message : String(error),
                    details: {},
                },
            };
        }
    };
}
