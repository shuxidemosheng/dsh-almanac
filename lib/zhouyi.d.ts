export interface ZhouyiLine {
    label: string;
    text: string;
}
export interface ZhouyiEntry {
    judgment: string;
    lines: ZhouyiLine[];
    extra?: ZhouyiLine;
}
export declare function zhouyiSource(): string;
/**
 * 通行卦名（如 "雷火丰" / "乾为天"）→ 经文短卦名（"丰" / "乾"）。
 * 纯卦为 "X为Y" 取 X；其余去前缀两字（上卦+下卦的自然象）。
 */
export declare function shortHexagramName(fullName: string): string;
export declare function zhouyiEntry(hexagramName: string): {
    name: string;
    entry: ZhouyiEntry;
} | null;
export interface ZhouyiReading {
    /** 短卦名，如 丰 */
    name: string;
    judgment: string;
    /** 动爻爻辞（按所给爻位自下而上取；六爻皆变且乾坤时为空，改给 yong） */
    moving: ZhouyiLine[];
    /** 用九 / 用六（仅乾坤六爻皆变） */
    yong?: ZhouyiLine;
    /** 是否六爻皆变 */
    allMoving: boolean;
    /** 底本出处说明 */
    source: string;
}
/**
 * 按卦名与动爻位取经文。
 * @param hexagramName 通行卦名（如 "雷火丰"）
 * @param movingLines 动爻位（1–6，自下而上；空数组 = 静卦）
 */
export declare function zhouyiReading(hexagramName: string, movingLines?: readonly number[]): ZhouyiReading | null;
/** 纯文本摘要（供模型提问 / 复制用）：卦辞 + 动爻爻辞或静卦说明。 */
export declare function zhouyiReadingText(hexagramName: string, movingLines?: readonly number[]): string;
