import { type FutureLetter, type JournalEntry } from './journal-core.js';
export type JournalRpcResult = {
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
export type JournalOpResult<T> = ({
    ok: true;
} & T) | {
    ok: false;
    code: string;
    message: string;
};
export interface JournalData {
    entries: JournalEntry[];
    letters: FutureLetter[];
}
/** 手账文件路径：优先 $DSH_HOME，否则 ~/.dsh。 */
export declare function journalFilePath(): string;
/** 读取文件为 JournalData：文件不存在/损坏/结构不符返回空，不抛错。 */
export declare function loadStoredJournal(file?: string): JournalData;
/** 原子写回整个手账文件（entries + letters 一起写，避免分开写两份文件一半成功一半失败）。 */
export declare function saveStoredJournal(file: string, data: JournalData): void;
/** 保存/覆盖某一天的手账；若字段清洗后为空则等价于删除该天记录。 */
export declare function upsertStoredJournalEntry(raw: unknown, file?: string): JournalOpResult<JournalData>;
/** 删除某一天的手账记录。 */
export declare function deleteStoredJournalEntry(dateRaw: unknown, file?: string): JournalOpResult<JournalData>;
/** 写入一封未来信（按 id 覆盖同 id 记录）。 */
export declare function saveStoredLetter(raw: unknown, file?: string): JournalOpResult<JournalData>;
/** 标记某封信已拆开：只在首次拆信时写入 openedAt，重复拆看保留首次拆开时间。 */
export declare function markStoredLetterOpened(idRaw: unknown, file?: string): JournalOpResult<JournalData>;
/** 删除一封未来信。 */
export declare function deleteStoredLetter(idRaw: unknown, file?: string): JournalOpResult<JournalData>;
/**
 * 客户端 localStorage 缓存与服务端文件双向合并：
 * - entries 按 date 合并，`updatedAt` 新者胜（离线修改也能同步）；
 * - letters 按 id 合并，保留非空 `openedAt`（已拆状态不丢）。
 */
export declare function mergeStoredJournal(entriesRaw: unknown, lettersRaw: unknown, file?: string): JournalOpResult<JournalData>;
/**
 * RPC 处理函数（通道 `/almanac-journal`）。file 参数仅供测试注入临时路径。
 * 只处理本机客户端发起的调用，不挂到任何模型工具上。
 */
export declare function createJournalRpcHandler(file?: string): (endpoint: string, payload: unknown) => Promise<JournalRpcResult>;
