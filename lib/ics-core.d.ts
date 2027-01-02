/**
 * .ics（iCalendar，RFC 5545）生成（0.46.0 P0-2）。
 *
 * 目的：让「农历生日 / 节气 / 择好的吉日 / 未来信开启日」能进用户手机与电脑的系统日历。
 * 刻意做成**纯本地文件导出**（下载一个 .ics，用户自己导入），不发任何网络请求、不做日历订阅地址，
 * 所以「零网络」承诺不变。
 *
 * 实现要点（都按 RFC 5545 的硬要求，不是可选项）：
 * 1. 行尾 CRLF；每行不超过 75 个**八位组**（UTF-8 字节），超长按码点切分并折行（续行以单个空格开头）。
 *    中文一个字 3 字节，按字符数切会在字节数上超标，所以按字节累加。
 * 2. TEXT 类型转义：反斜杠、分号、逗号、换行。
 * 3. 全天事件用 `DTSTART;VALUE=DATE:YYYYMMDD`，DTEND 为次日（RFC 要求 DATE 类型 DTEND 不含当天）。
 * 4. 带时刻的事件用**浮动时间**（不带 Z、不带 TZID）：按导入设备本地时区解释，正好符合「本地日历」的预期。
 * 5. 提醒用 VALARM（TRIGGER 为相对 DTSTART 的负偏移），用户导入后在系统日历里照常响。
 * 6. 公历周年用 `RRULE:FREQ=YEARLY` 一条搞定；**农历周年 RRULE 表达不了**，所以展开成未来 N 年的单次条目。
 */
import { type CalendarEvent } from './calendar-core.js';
import type { FutureLetter } from './journal-core.js';
import type { MyProfile } from './my-almanac-core.js';
export interface IcsItem {
    /** 稳定唯一标识（同一事件每次导出不变，便于日历客户端去重/更新） */
    uid: string;
    /** YYYY-MM-DD */
    date: string;
    /** HH:mm；缺省 = 全天事件 */
    time?: string;
    summary: string;
    description?: string;
    /** 每年重复（公历）用 FREQ=YEARLY；农历周年已展开成多条单次条目，不设此字段 */
    rrule?: 'FREQ=YEARLY';
    /** 提前提醒分钟数（0 = 开始时）；缺省 = 不设 VALARM */
    remindBefore?: number;
}
export interface IcsBuildOptions {
    now?: Date;
    prodId?: string;
    calName?: string;
}
/**
 * 按 RFC 5545 折行：每行 ≤ 75 字节（不含 CRLF），续行以一个空格开头（空格计入 75 字节）。
 * 只在码点边界切分，不会把代理对或 UTF-8 多字节字符劈开。
 */
export declare function foldIcsLine(line: string): string;
/** TEXT 值转义（RFC 5545 §3.3.11）。 */
export declare function escapeIcsText(text: string): string;
/** 把条目渲染成 iCalendar 文本（含 VCALENDAR 外壳）。非法日期的条目会被跳过，不会产出坏文件。 */
export declare function buildIcs(items: readonly IcsItem[], options?: IcsBuildOptions): string;
export interface IcsInput {
    events: readonly CalendarEvent[];
    profile: MyProfile;
    letters: readonly FutureLetter[];
    jieQi: readonly {
        date: string;
        name: string;
    }[];
    /** 导出起点 YYYY-MM-DD（含）；早于起点的一次性日程不导出 */
    from: string;
    /** 农历周年与节气展开的年数，1..5，默认 2 */
    years?: number;
    includeJieQi?: boolean;
    includeBirthdays?: boolean;
    includeLetters?: boolean;
}
/**
 * 由本机数据组装 iCalendar 条目：
 * - 日程：一次性 → 单条；每年公历 → 单条 + RRULE；每年农历 → 展开未来 N 年（RRULE 表达不了农历）；
 * - 生日：本人 + 亲友（档案里只存公历生日，按每年公历展开）；
 * - 未来信：只导未拆的信，标题泛化为「拆一封信」，**不带正文**（避免私密文本外泄到日历）；
 * - 节气：按 jieQi 表逐条导出。
 */
export declare function icsItemsOf(input: IcsInput): IcsItem[];
