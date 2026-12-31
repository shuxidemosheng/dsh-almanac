/**
 * 心情手账（树洞）与「写给未来自己的信」纯函数核心（0.43.0 候选）。
 *
 * 设计原则（与隐私承诺一一对应）：
 * 1. 纯函数、零依赖：不碰 DOM、localStorage、文件或网络，服务端存储、客户端状态与单测共用同一份校验。
 * 2. 每天最多一条手账（以公历日期 `YYYY-MM-DD` 为键），用户改写当天就是覆盖更新；
 *    字段都可留空，但「心情为空 + 正文为空 + 需求未选」视为空条目（不入库，避免残留空壳）。
 * 3. 手账与信件只落盘到本机服务端文件（见 journal-store.ts）与客户端 localStorage 缓存，
 *    **不注册任何模型工具**；模型只有在用户主动点「预览并发给模型」并确认后，才拿到被选中的那几条文本。
 * 4. 鼓励「自我书写与情绪标注」，文案不催促、不惩罚断签、不做心理诊断或疗效承诺。
 */
export declare const MOOD_OPTIONS: readonly ["平静", "开心", "期待", "疲惫", "焦虑", "委屈", "迷茫", "难过"];
export declare const NEED_OPTIONS: readonly ["被听一听", "休息", "一点办法", "只是写下来"];
/** 每天手账正文上限（字符）：够写一段心事，又防止误贴整本书撑爆存储。 */
export declare const JOURNAL_EVENT_MAX = 600;
/** 最多保留的天数记录（约 4 年）。 */
export declare const JOURNAL_ENTRIES_LIMIT = 1500;
/** 未来信正文上限（字符）与最多封数。 */
export declare const LETTER_BODY_MAX = 4000;
export declare const LETTERS_LIMIT = 200;
export interface JournalEntry {
    /** 手账所属日期 YYYY-MM-DD */
    date: string;
    /** 心情标签（去重，最多 4 个，每个 ≤ 8 字） */
    mood: string[];
    /** 今天发生的事 / 想说的话（可空） */
    event: string;
    /** 此刻最需要什么（可空，来自 NEED_OPTIONS 或短自定义串） */
    need?: string;
    /** 最后修改时间 ISO 字符串（多端/离合并时按此取较新者） */
    updatedAt: string;
}
export interface FutureLetter {
    id: string;
    createdAt: string;
    /** 计划拆信日期 YYYY-MM-DD */
    openOn: string;
    body: string;
    /** 首次拆开时间（未拆为 undefined）；用于防止重复提醒 */
    openedAt?: string;
}
/** 严格校验公历日期串 YYYY-MM-DD（拒绝 2026-02-30 等溢出日期）。 */
export declare function isValidJournalDate(value: string): boolean;
/** 校验并清洗一条手账；类型不对或清洗后完全为空时返回 null。 */
export declare function validateJournalEntry(raw: unknown): JournalEntry | null;
/** 按日期降序排列并截断到 JOURNAL_ENTRIES_LIMIT（最新一天在前）。 */
export declare function sortJournalEntries(list: readonly JournalEntry[]): JournalEntry[];
/** 写入或覆盖某天的手账（若传 null 则删除该天）；返回新列表。 */
export declare function upsertJournalEntry(list: readonly JournalEntry[], entry: JournalEntry | null, date: string): JournalEntry[];
/**
 * 双向合并手账列表（弹页打开/同步时用）：按 `date` 取并集，
 * 同一天两边都有时保留 `updatedAt` 较新的那份（支持本机离线改完后回来同步不丢字）。
 */
export declare function mergeJournalEntries(remote: readonly JournalEntry[], local: readonly JournalEntry[]): JournalEntry[];
/** 统计一段时间内的记录天数与高频心情词（用于月度/年度信，只做计数不评价好坏）。 */
export declare function journalMoodStats(entries: readonly JournalEntry[]): {
    totalDays: number;
    writtenDays: number;
    topMoods: {
        mood: string;
        count: number;
    }[];
};
/** 陪伴式手账回应规则（用户主动预览并确认发送的手账片段末尾附上）。 */
export declare const JOURNAL_SHARE_RULES: string;
/**
 * 把用户选中的若干条手账整理成「发给模型」的预览文本（按日期升序，先旧后新像读一段日记）。
 * 调用方必须在界面先展示这段文本全文、由用户点确认后再调用 askModel / 复制——纯函数本身不触发任何发送。
 */
export declare function journalSharePrompt(entries: readonly JournalEntry[]): string;
/** 校验一封未来信；body 非空才允许存在。 */
export declare function validateFutureLetter(raw: unknown): FutureLetter | null;
/** 按开启日期升序（先到期在前）排序并截断到 LETTERS_LIMIT。 */
export declare function sortFutureLetters(list: readonly FutureLetter[]): FutureLetter[];
/** 合并两组未来信：按 id 并集；同 id 若任一方有 openedAt 则保留非空 openedAt（避免已拆信离线同步后重复提醒）。 */
export declare function mergeFutureLetters(remote: readonly FutureLetter[], local: readonly FutureLetter[]): FutureLetter[];
/** 取出所有「已到开启日且尚未拆过」的信。 */
export declare function dueUnopenedLetters(list: readonly FutureLetter[], todayYmd: string): FutureLetter[];
/** 距开启日还剩几天（负数表示已过期 N 天，0 表示今天开启）。 */
export declare function daysUntilLetterOpen(openOn: string, todayYmd: string): number;
