/**
 * 共享类型：插件配置 + 各工具的输出形状。
 *
 * 纪律：输出接口必须与 index.ts 里 output.schema 一一对应（宿主对工具返回值做
 * 强制校验，多余/缺失字段直接 INVALID_TOOL_OUTPUT），改一边务必同步另一边。
 */
import type { DailyQuote } from './quotes.js';
import type { DivinationCase } from './case-types.js';
export interface AlmanacConfig {
    /**
     * 各工具的注册名（默认见 resolveConfig）。仅在与其他插件工具重名需要并存时改。
     */
    toolNames?: {
        today?: string;
        pickDay?: string;
        bazi?: string;
        fortune?: string;
        /** 区间黄历工具名（0.6.0） */
        range?: string;
        /** 小六壬工具名（0.6.0） */
        liuRen?: string;
        /** 梅花易数/六爻起卦工具名（0.6.0） */
        gua?: string;
        /** 本地日程工具名（0.19.0） */
        calendarEvent?: string;
        /** 我的黄历工具名（0.32.0） */
        myAlmanac?: string;
        /** 大事择日工作台工具名（0.33.0） */
        pickPlan?: string;
        /** 卦例库只读查询/统计工具名（0.42.0） */
        cases?: string;
    };
    /**
     * 程序员视角（0.5.0）：开启后 almanac_today 的输出多一个 devHints 字段，
     * 把宜忌词条翻译成开发动作。默认 false，不改变既有输出形状。
     */
    developerView?: boolean;
    /**
     * 后台提醒（0.30.0）：宿主进程每 20s 检查日程并弹系统通知（窗口关闭到托盘后仍生效）。
     * 默认 true；设为 false 可关闭后台调度（仅保留页面内提醒）。
     */
    backgroundReminders?: boolean;
}
/** 单日单事项的五档判定。 */
export type EventVerdictLevel = '宜' | '忌' | '不宜' | '未明确' | '未收录';
/** 指定时辰时对同一事项的复核（该时辰的宜忌列表怎么讲）。 */
export interface EventHourCheck {
    /** 时辰起始时刻，如 "13:00" */
    start: string;
    /** 时辰地支名，如 "未" */
    name: string;
    /** 宜 | 忌 | 未明确 */
    verdict: '宜' | '忌' | '未明确';
    /** 判定依据一句话 */
    reason: string;
}
/** almanac_today 带 event 参数时的判定结果。 */
export interface EventVerdict {
    /** 用户原始事项 */
    event: string;
    /** 解析出的黄历词条（空数组 = 未收录） */
    resolvedTerms: string[];
    /** 五档判定 */
    verdict: EventVerdictLevel;
    /** 判定依据一句话（转述给用户可直接引用） */
    reason: string;
    /** hour 参数同时给出时才有：该时辰的复核 */
    hourCheck?: EventHourCheck;
}
/** 十二时辰吉时格的紧凑条目（13 条：子时跨 00:00 与 23:00 各一条）。 */
export interface TimeSlot {
    /** 该时辰起始时刻，如 "00:00" */
    start: string;
    /** 时辰地支名，如 "子" */
    name: string;
    /** 时辰干支，如 "庚子" */
    ganZhi: string;
    /** 黄道 | 黑道 */
    tianShenType: string;
    /** 吉 | 凶 */
    tianShenLuck: string;
    /** 该时辰的紫白九星（0.38.0），如 "二黑" */
    nineStar: string;
}
/** 指定时辰的完整宜忌详情（hour 参数命中时输出）。 */
export interface HourDetail {
    start: string;
    name: string;
    ganZhi: string;
    tianShen: string;
    tianShenType: string;
    tianShenLuck: string;
    /** 该时辰的紫白九星（0.38.0），如 "二黑" */
    nineStar: string;
    yi: string[];
    ji: string[];
}
export interface ChongShaInfo {
    /** 完整冲煞描述，如 "(辛丑)牛" */
    desc: string;
    /** 被冲的生肖，如 "牛" */
    zodiac: string;
    /** 煞方，如 "西" */
    sha: string;
}
/** 程序员视角的一条翻译（0.5.0）：黄历词条 → 开发动作。 */
export interface DevHint {
    /** 黄历原词条，如 "嫁娶" */
    term: string;
    /** 开发语义，如 "合并长分支" */
    hint: string;
}
/** 法定节假日状态（0.5.0）。 */
export interface HolidayInfo {
    /** 休 = 法定放假日（含调休拼假）；班 = 调休上班的周末 */
    status: '休' | '班';
    /** 节日名，如 "春节"；调休上班日归到对应节日名下 */
    label: string;
    /** 假期第几天（仅 status=休 时有） */
    dayIndex?: number;
    /** 假期总天数（仅 status=休 时有） */
    totalDays?: number;
    /** announced = 国务院公告快照；estimated = 公告未发布年份的粗估（UI 标"预计"） */
    source: 'announced' | 'estimated';
}
export interface AlmanacDay {
    /** 公历日期 YYYY-MM-DD */
    date: string;
    /** 星期几（中文，如 "日"） */
    weekday: string;
    /** 农历描述，如 "丙午(马)年十月廿一" */
    lunarText: string;
    /** 年/月/日 干支 */
    ganzhi: {
        year: string;
        month: string;
        day: string;
    };
    /** 年生肖 */
    shengXiao: string;
    /** 当日节气名（无则空串） */
    jieQi: string;
    /** 今日物候（0.16.0）：如 "大雪 三候 · 荔挺出"；取不到时为空串 */
    wuHou: string;
    /** 下一节气 */
    nextJieQi: {
        name: string;
        date: string;
    };
    /** 宜（无内容时为 ["无"]） */
    yi: string[];
    /** 忌（无内容时为 ["无"]） */
    ji: string[];
    /** 吉神宜趋（0.17.0）：来自 lunar-javascript getDayJiShen() */
    jiShen: string[];
    /** 凶神宜忌（0.17.0）：来自 lunar-javascript getDayXiongSha() */
    xiongSha: string[];
    chongSha: ChongShaInfo;
    /** 十二建除值神，如 "成" */
    zhiXing: string;
    /** 天神（黄道/黑道主神），如 "明堂" */
    tianShen: string;
    /** 黄道 | 黑道 */
    tianShenType: string;
    /** 天神吉凶，吉 | 凶 */
    tianShenLuck: string;
    /** 喜神/财神/福神 方位（中文方位描述） */
    positions: {
        xi: string;
        cai: string;
        fu: string;
    };
    /** 年/月/日 纳音 */
    naYin: {
        year: string;
        month: string;
        day: string;
    };
    /** 彭祖百忌两句 */
    pengZu: {
        gan: string;
        zhi: string;
    };
    /** 日禄，如 "午命互禄" */
    dayLu: string;
    /** 胎神占方 */
    positionTai: string;
    /** 二十八宿信息 */
    xiu28: {
        xiu: string;
        zheng: string;
        animal: string;
        gong: string;
        shou: string;
    };
    /** 日旬空亡 */
    xunKong: string;
    /** 六曜：大安 / 赤口 / 先胜 / 友引 / 先负 / 佛灭 */
    liuYao: string;
    /** 月相名，如 "蛾眉新" */
    yueXiang: string;
    /** 三伏：仅在三伏期内出现，如 "初伏第1天"；不在伏期则字段不出现 */
    fu?: string;
    /** 数九：仅在数九期内出现，如 "一九第5天"；不在数九期则字段不出现 */
    shuJiu?: string;
    /** 紫白九星（年 / 月 / 日），如 "一白"；时九星按格放在 times[].nineStar */
    nineStar: {
        year: string;
        month: string;
        day: string;
    };
    /** 太岁方位（年 / 月 / 日），如 "正南" */
    taiSui: {
        year: string;
        month: string;
        day: string;
    };
    /** 贵人方位（按日干）：阳贵 / 阴贵 */
    guiRen: {
        yang: string;
        yin: string;
    };
    /** 传统节日 / 其他节日 */
    festivals: string[];
    otherFestivals: string[];
    /** 民俗节日（0.6.0；0.38.0 起主表节日也带习俗）：节日 + 一句习俗，按主表在前排列；无则字段不出现 */
    folkFestivals?: FolkFestivalInfo[];
    /** 程序员视角的宜忌翻译（0.5.0）：仅 developerView 开启且词条命中映射表时出现 */
    devHints?: {
        yi: DevHint[];
        ji: DevHint[];
    };
    /** 法定节假日/调休（0.5.0）：不是法定假日且非调休上班日时不出现 */
    holiday?: HolidayInfo;
    /** 十二时辰吉时格（13 条，含晚子时） */
    times: TimeSlot[];
    /** hour 参数命中时的该时辰完整宜忌 */
    hourDetail?: HourDetail;
    /** event 参数给出时的单事项判定 */
    eventVerdict?: EventVerdict;
    /** 今日一句古语（0.15.0）：仅 almanac_today 工具附加，供对话引用原文与出处 */
    quote?: DailyQuote;
    /** 免责声明 */
    disclaimer: string;
}
/**
 * 区间黄历的单日精简条目。
 *
 * 刻意不塞完整 AlmanacDay：完整一天约 2KB JSON，7 天就 14KB，token 成本不可接受。
 * 这里只留"横向比较一周"真正需要的字段。
 */
export interface RangeDay {
    /** 公历日期 YYYY-MM-DD */
    date: string;
    /** 星期几（中文，如 "周一"） */
    weekday: string;
    /** 农历描述 */
    lunarText: string;
    /** 日干支，如 "乙亥" */
    dayGanZhi: string;
    /** 宜（最多 6 项，超出截断） */
    yi: string[];
    /** 忌（最多 6 项，超出截断） */
    ji: string[];
    /** 冲煞 */
    chongSha: ChongShaInfo;
    /** 黄道 | 黑道 */
    tianShenType: string;
    /** 天神吉凶，吉 | 凶 */
    tianShenLuck: string;
    /** 法定节假日/调休（无则不出现） */
    holiday?: HolidayInfo;
}
export interface RangeResult {
    /** 首日 YYYY-MM-DD */
    startDate: string;
    /** 末日 YYYY-MM-DD */
    endDate: string;
    /** 实际天数 1-7 */
    days: number;
    /** 每日条目，按日期升序 */
    items: RangeDay[];
    disclaimer: string;
}
/** 称骨分项：年/月/日/时各值几钱。 */
export interface BoneWeightItem {
    /** 年 | 月 | 日 | 时 */
    label: string;
    /** 该项的取值，如 "癸亥"、"7月"、"23日"、"午时" */
    key: string;
    /** 钱数 */
    qian: number;
    /** 人话，如 "1两2钱" */
    text: string;
}
export interface BoneWeightResult {
    items: BoneWeightItem[];
    /** 合计钱数 */
    totalQian: number;
    /** 合计人话，如 "3两3钱" */
    totalText: string;
    note: string;
}
/** 一对地支的关系。 */
export interface BranchPairInfo {
    /** 本方地支 */
    self: string;
    /** 对方地支 */
    partner: string;
    /** 六合/三合/六冲/六害/相刑/自刑；无关系时不出现 */
    relation?: string;
    /** 中性释义 */
    note: string;
}
export interface CompatibilityResult {
    /** 对方年柱与日柱（只取比对要用的两柱） */
    partnerPillars: {
        year: string;
        day: string;
    };
    /** 年支（生肖位）关系 */
    yearBranches: BranchPairInfo;
    /** 日支（配偶宫）关系 */
    dayBranches: BranchPairInfo;
    /** 一方为 0、另一方 >= 2 的五行（互补） */
    wuXingComplement: string[];
    /** 五行互补的一句话说明 */
    wuXingNote: string;
    notes: string[];
}
/** 农历民俗节日（名称来自历法库，"custom" 为本地补的习俗说明）。 */
export interface FolkFestivalInfo {
    name: string;
    /** 一句习俗说明 */
    custom: string;
}
/** 紫微盘上的一颗星。 */
export interface ZiweiStar {
    name: string;
    /** 主星 | 吉星 | 煞星 */
    type: string;
    /** 四化：禄/权/科/忌（无四化时不出现） */
    hua?: string;
    /** 庙旺利陷：庙/旺/得/利/平/不/陷（0.40.0，只标主星） */
    brightness?: string;
}
/** 紫微飞化（0.40.0）：本宫宫干四化落到他宫的某颗星。 */
export interface ZiweiFeiHua {
    /** 禄 | 权 | 科 | 忌 */
    hua: string;
    /** 目标宫名（如 "财帛"） */
    target: string;
    /** 被化的星名 */
    star: string;
}
/** 紫微十二宫之一。 */
export interface ZiweiPalace {
    /** 宫名：命宫/兄弟/夫妻… */
    name: string;
    /** 地支 */
    branch: string;
    /** 宫干支 */
    ganZhi: string;
    /** 宫内星曜（主星在前） */
    stars: ZiweiStar[];
    /** 长生十二神（0.40.0；需性别定顺逆，未提供时不出现） */
    changSheng?: string;
    /** 博士十二神（0.40.0；需性别定顺逆，未提供时不出现） */
    boShi?: string;
    /** 将前十二神（0.40.0，不分顺逆） */
    jiangQian?: string;
    /** 岁前十二神（0.40.0，不分顺逆） */
    suiQian?: string;
    /** 大限起止虚岁，如 "4-13"（0.40.0；顺逆由年干阴阳与性别定，未提供性别时不出现） */
    daxian?: string;
    /** 自化（0.40.0）：宫干四化落到本宫星，元素为 禄/权/科/忌 */
    selfHua?: string[];
    /** 飞化（0.40.0）：宫干四化落到他宫星 */
    feiHua?: ZiweiFeiHua[];
}
/** 紫微流年（0.40.0）：指定公历年的流年干支、虚岁、流年命宫与流年四化。 */
export interface ZiweiLiuNian {
    /** 流年公历年 */
    year: number;
    /** 流年干支，如 "丙午" */
    ganZhi: string;
    /** 虚岁（流年公历年 - 出生农历年 + 1） */
    age: number;
    /** 流年命宫地支（流年地支所在宫） */
    mingGong: string;
    /** 流年四化（按流年干）：禄/权/科/忌 所落星名 */
    siHua: {
        lu: string;
        quan: string;
        ke: string;
        ji: string;
    };
}
/** 紫微小限（0.40.0）：虚岁所在小限宫（男顺女逆，需性别）。 */
export interface ZiweiXiaoXian {
    /** 虚岁 */
    age: number;
    /** 小限宫地支 */
    branch: string;
}
export interface ZiweiChart {
    /** 五行局，如 "水二局" */
    wuXingJu: string;
    /** 局数 2-6 */
    ju: number;
    /** 命宫地支 */
    mingGong: string;
    /** 身宫地支 */
    shenGong: string;
    /** 命宫干支 */
    mingGanZhi: string;
    /** 命主（按命宫地支） */
    mingZhu: string;
    /** 身主（按年支） */
    shenZhu: string;
    /** 十二宫，自命宫起逆排 */
    palaces: ZiweiPalace[];
    /** 流年（0.40.0，可选：调用方指定目标公历年） */
    liuNian?: ZiweiLiuNian;
    /** 小限（0.40.0，可选：需性别） */
    xiaoXian?: ZiweiXiaoXian;
    /** 来因宫（0.40.0）：宫干与生年干相同的宫名（可选） */
    laiYinGong?: string;
    notes: string[];
    disclaimer: string;
}
/**
 * 卦的扁平表示：只留展示与核对需要的字段。
 * 刻意不嵌套 upper/lower 对象——工具 schema 要逐字段声明，嵌套会让 schema 膨胀一倍。
 */
export interface HexagramBrief {
    /** 卦名，如 "雷火丰" */
    name: string;
    /** 卦象符号，如 "䷶" */
    symbol: string;
    /** 上卦名 */
    upper: string;
    /** 下卦名 */
    lower: string;
    /** 六爻，自下而上，如 "101001"（1 阳 0 阴） */
    lines: string;
}
/**
 * 梅花易数起卦的结果（含卦象结构与体用关系，不含断语）。
 * 两种起卦方式共用同一输出形状：mode = time（年月日时起卦）| number（报数起卦，0.38.0）。
 */
export interface MeihuaResult {
    /** 起卦方式；旧回放数据无此字段，按 time 处理 */
    mode: 'time' | 'number';
    solarText: string;
    lunarText: string;
    /** 年支 */
    yearBranch: string;
    lunarMonth: number;
    lunarDay: number;
    shiChen: string;
    hour: number;
    /**
     * 起卦用的四个数及其和。报数模式下 year/month/day/hour 仍是起卦时刻的农历数（只作记录），
     * upperSum / totalSum 则是实际用来取卦的报数之和。
     */
    numbers: {
        year: number;
        month: number;
        day: number;
        hour: number;
        upperSum: number;
        totalSum: number;
    };
    /** 报数起卦（仅 mode = number）：所报两数；hourAdded = 动爻加进的时辰数（不加为 0） */
    castNumbers?: {
        upper: number;
        lower: number;
        hourAdded: number;
    };
    upperNum: number;
    lowerNum: number;
    movingLine: number;
    original: HexagramBrief;
    mutual: HexagramBrief;
    changed: HexagramBrief;
    /** 体卦名 */
    ti: string;
    /** 用卦名 */
    yong: string;
    /** 体卦五行 · 用卦五行 */
    tiWuXing: string;
    yongWuXing: string;
    /** 体用五行关系（体为主体） */
    relation: string;
    /** 真太阳时/夏令时校正摘要（0.14.0）：给了经度或触发夏令时回拨时出现 */
    solarTime?: SolarTimeAdjustment;
    note: string;
}
/** 六爻一爻（0.7.0 起含纳甲六亲六神）。 */
export interface LiuyaoLine {
    /** 1-6，自初爻起 */
    position: number;
    /** 6/7/8/9 */
    value: number;
    yinYang: '阳' | '阴';
    moving: boolean;
    /** 如 "老阳（三背）" */
    description: string;
    /** 纳甲干支，如 "丁巳" */
    ganZhi: string;
    /** 地支五行 */
    wuXing: string;
    /** 六亲：父母/兄弟/子孙/妻财/官鬼 */
    liuQin: string;
    /** 六神：青龙/朱雀/勾陈/螣蛇/白虎/玄武 */
    liuShen: string;
    /** 世爻或应爻标记 */
    shiYing?: '世' | '应';
    /** 月令旺相休囚死（按爻五行的固定季节表：春木旺火相…四季土月土旺；客观查表，非吉凶判断） */
    yueState?: '旺' | '相' | '休' | '囚' | '死';
    /** 月破：爻支与月支六冲（true/false，未提供月支时不挂） */
    yuePo?: boolean;
    /** 逢日冲：爻支与日支六冲（只标事实，不判暗动/日破） */
    riChong?: boolean;
    /** 旬空：爻支落入本日旬空的两个地支 */
    xunKong?: boolean;
}
/** 真太阳时/夏令时校正摘要（0.14.0）：仅在真的发生校正时附带。 */
export interface SolarTimeAdjustment {
    /** 校正说明（逐条中文），如 "东经 87.6°，相对北京时偏西 130 分钟" */
    notes: string[];
    /** 总校正分钟数（负数为往回拨） */
    deltaMinutes: number;
    /** 是否触发夏令时回拨 */
    dstApplied: boolean;
}
/** 装卦推导链的一步（label + 可读说明），与小六壬的 steps 同构。 */
export interface LiuyaoStep {
    /** 步骤名：八宫 / 世应 / 纳甲 / 六亲 / 六神 / 变卦 */
    label: string;
    /** 人话推导，可手算复核 */
    detail: string;
}
/** 六爻摇卦结果（0.7.0 起为完整装卦；0.14.0 起附推导链）。 */
export interface LiuyaoResult {
    lines: LiuyaoLine[];
    original: HexagramBrief;
    changed?: HexagramBrief;
    movingLines: number[];
    /** 是否为程序摇卦（用户未提供六爻数值） */
    random: boolean;
    /** 本卦所属宫 */
    palace: string;
    /** 宫五行 */
    palaceWuXing: string;
    /** 宫位名：本宫卦/一世卦/…/游魂卦/归魂卦 */
    positionName: string;
    /** 世爻位 1-6 */
    shi: number;
    /** 应爻位 1-6 */
    ying: number;
    /** 起六神用的日干 */
    dayGan: string;
    /** 月建干支（按十二节精确到交节时刻换月，提供 pillars 时挂载） */
    monthGanZhi?: string;
    /** 日辰干支（23 点晚子时换日口径，与 dayGan 同属一柱） */
    dayGanZhi?: string;
    /** 日辰旬空的两个地支（如 "戌亥"） */
    xunKong?: string;
    /** 变卦所属宫（无动爻时缺省） */
    changedPalace?: string;
    /** 变卦六爻的纳甲与六亲（无动爻时缺省） */
    changedLines?: {
        ganZhi: string;
        wuXing: string;
        liuQin: string;
    }[];
    /** 装卦推导链（0.14.0）：八宫 → 世应 → 纳甲 → 六亲 → 六神（→ 变卦），可逐步手算复核 */
    trace?: LiuyaoStep[];
    /** 真太阳时/夏令时校正摘要（0.14.0）：日干按校正后的日辰起六神时出现 */
    solarTime?: SolarTimeAdjustment;
    note: string;
}
/** gua_divine 的统一返回：按 method 二选一挂载。 */
/**
 * 流派参考（0.43.0 可选）：按一部明确典籍口径给出的传统解读层（民俗参考、非预测，每条带出处）。
 * 独立于客观排盘字段，只有请求 schoolReading 时才出现。
 */
export interface GuaSchoolReading {
    school: string;
    summary: string[];
    details: string[];
    /** 应期候选（传统规则的候选日期文本；梅花暂无，空数组） */
    candidates: string[];
    basis: string[];
    disclaimer: string;
}
export interface GuaResult {
    method: 'meihua' | 'liuyao';
    meihua?: MeihuaResult;
    liuyao?: LiuyaoResult;
    /** 0.43.0 可选：流派参考（schoolReading: true 时出现） */
    schoolReading?: GuaSchoolReading;
}
/** 六神名（小六壬）。枚举式联合，保证 schema enum 与运行值一致。 */
export type XlrDeityName = '大安' | '留连' | '速喜' | '赤口' | '小吉' | '空亡';
/** 六神之一（大安/留连/速喜/赤口/小吉/空亡）。 */
export interface XlrPosition {
    name: XlrDeityName;
    wuXing: string;
    direction: string;
    color: string;
    /** 一句话主旨，如 "身不动，主平安" */
    summary: string;
    /** 传统断语（民间流传，照通行本收录） */
    verse: string;
}
/** 推演步骤（可手算复核的轨迹）。 */
export interface XlrStep {
    /** 起月 | 起日 | 起时 */
    label: string;
    /** 人话描述，如 "从赤口起初一，顺数至廿二" */
    detail: string;
    /** 本步起点六神 */
    from: XlrDeityName;
    /** 本步落宫六神 */
    to: XlrDeityName;
    /** 落宫序号 1-6 */
    position: number;
}
export interface XiaoLiuRenResult {
    /** 公历日期 YYYY-MM-DD */
    solarText: string;
    /** 农历月日，如 "十月廿二" */
    lunarText: string;
    lunarMonth: number;
    lunarDay: number;
    /** 时辰，如 "午时" */
    shiChen: string;
    /** 起课小时 0-23 */
    hour: number;
    /** 三步推演轨迹（顺序固定：起月 → 起日 → 起时） */
    steps: XlrStep[];
    /** 最终落宫 */
    result: XlrPosition;
    /** 真太阳时/夏令时校正摘要（0.14.0）：给了经度或触发夏令时回拨时出现 */
    solarTime?: SolarTimeAdjustment;
    disclaimer: string;
}
export interface PickedDay {
    date: string;
    /** 星期几（中文，如 "周日"） */
    weekday: string;
    lunarText: string;
    dayGanZhi: string;
    tianShen: string;
    tianShenType: string;
    zhiXing: string;
    /** 该日所冲生肖 */
    chongZodiac: string;
    /** 该日完整宜列表 */
    yi: string[];
}
export interface PickResult {
    /** 用户原始事项 */
    event: string;
    /** 扫描模式：range = 显式日期范围；forward = 从今天向后扫描（0.3.0） */
    mode: 'range' | 'forward';
    /** 事项是否命中黄历词条表（false = 未收录，days 恒为空） */
    matchedEvent: boolean;
    /** 实际用于匹配的黄历标准词条 */
    resolvedTerms: string[];
    rangeStart: string;
    rangeEnd: string;
    /** 实际扫描天数（forward 模式 = 停下前扫过的天数） */
    totalDays: number;
    /** 命中天数（days 可能因截断少于 matched；提供 zodiac 时已剔除冲煞日） */
    matched: number;
    /** 命中日明细（range 模式上限 40 条，截断时 notes 说明） */
    days: PickedDay[];
    /** 仅周末过滤（true 时只保留周六/日命中） */
    weekendOnly?: boolean;
    /** 仅周末过滤时被跳过的非周末命中日数量 */
    excludedByWeekend?: number;
    /** forward 模式的命中上限（1-10，默认 5） */
    limit?: number;
    /** 生肖过滤时传入的生肖 */
    zodiac?: string;
    /** 生肖过滤时被剔除的冲煞日数量 */
    excludedByClash?: number;
    /** 可选提示（截断说明等） */
    notes?: string[];
    /** 未命中时附带可选词条列表，便于模型给用户建议 */
    availableTerms?: string[];
    disclaimer: string;
}
export interface DaYunItem {
    ganZhi: string;
    startAge: number;
    endAge: number;
    startYear: number;
    endYear: number;
}
/** 流年条目（0.6.0）：只给客观数据，不含吉凶判断。 */
export interface LiuNianItem {
    /** 公历年 */
    year: number;
    /** 年龄（库口径，虚岁） */
    age: number;
    /** 流年干支，如 "丙午" */
    ganZhi: string;
    /** 所属大运干支；起运前为空串 */
    daYunGanZhi: string;
}
/** 流月条目（0.42.0）：按十二「节」交节时刻换月，只给客观数据，不含吉凶判断。 */
export interface LiuYueItem {
    /** 本流月起始「节」名（立春 / 惊蛰 / … / 小寒） */
    jie: string;
    /** 流月月支（寅 / 卯 / … / 丑） */
    branch: string;
    /** 流月干支（如 "壬寅"） */
    ganZhi: string;
    /** 干支五行两字（如 "水木"） */
    wuXing: string;
    /** 流月天干相对日主天干的十神（如 "正财"） */
    shiShen: string;
    /** 起始「节」交节时刻 YYYY-MM-DD HH:mm（含该时刻） */
    startSolar: string;
    /** 下一「节」交节时刻 YYYY-MM-DD HH:mm（不含该时刻，流月区间左闭右开） */
    endSolar: string;
    /** 所属流年虚岁（targetYear - 出生公历年 + 1；丑月落在次年 1 月仍属本流年） */
    age: number;
}
export interface BaziChart {
    /** 输入历法 solar | lunar */
    calendar: string;
    /** 输入的公历描述 YYYY-MM-DD HH:mm（lunar 输入时为换算后的公历） */
    solarText: string;
    /** 农历描述，如 "戊寅(虎)年七月廿二" */
    lunarText: string;
    /** 四柱干支 */
    pillars: {
        year: string;
        month: string;
        day: string;
        time: string;
    };
    /** 四柱五行（每柱两字，如 "土木"） */
    wuXing: {
        year: string;
        month: string;
        day: string;
        time: string;
    };
    /** 八字五行计数（按四柱干支 8 字） */
    wuXingCounts: {
        木: number;
        火: number;
        土: number;
        金: number;
        水: number;
    };
    /** 四柱纳音 */
    naYin: {
        year: string;
        month: string;
        day: string;
        time: string;
    };
    /** 四柱旬空（空亡，0.38.0）：每柱干支所在旬的两个空亡地支，如 "申酉" */
    xunKong: {
        year: string;
        month: string;
        day: string;
        time: string;
    };
    /** 天干十神（日柱为日主，不列） */
    shiShenGan: {
        year: string;
        month: string;
        time: string;
    };
    /** 地支十神（含藏干全部） */
    shiShenZhi: {
        year: string[];
        month: string[];
        day: string[];
        time: string[];
    };
    /** 地支藏干 */
    hideGan: {
        year: string[];
        month: string[];
        day: string[];
        time: string[];
    };
    /** 年生肖 */
    shengXiao: string;
    taiYuan: string;
    mingGong: string;
    shenGong: string;
    /** 时柱是否可信（false = 未提供时辰，按午时 12:00 计算） */
    timeKnown: boolean;
    /** 子时流派 1|2（默认 2：晚子时日柱按当天） */
    sect: number;
    /** 提供性别时才有的起运与大运 */
    yun?: {
        /** 起运公历日期 YYYY-MM-DD */
        startSolar: string;
        /** 起运偏移（几年几月几天） */
        startYearOffset: number;
        startMonthOffset: number;
        startDayOffset: number;
        /** 阳男阴女顺排 / 阴男阳女逆排 */
        forward: boolean;
        /** 大运列表（首条为起运前的空运段，ganZhi 为空串） */
        dayun: DaYunItem[];
    };
    /** 流年（0.6.0）：仅提供 gender 且请求 liuNian 时出现，只含客观干支 */
    liuNian?: LiuNianItem[];
    /** 流月（0.42.0）：请求 liuYue 时出现，**不需要 gender**；从 targetYear 立春至次年立春共 12 个流月（按节换月） */
    liuYue?: {
        year: number;
        ganZhi: string;
        items: LiuYueItem[];
    };
    /** 称骨（0.6.0）：请求 boneWeight 时出现，只含分项重量与合计 */
    boneWeight?: BoneWeightResult;
    /** 合婚（0.6.0）：提供 partner 时出现，只含关系与五行分布 */
    compatibility?: CompatibilityResult;
    /** 紫微盘（0.6.0）：请求 ziwei 时出现 */
    ziwei?: ZiweiChart;
    /** 排盘句柄（0.14.0）：进程内短句柄，追问时传回 bazi_chart 的 handle 即可沿用本次生辰 */
    handle?: string;
    notes?: string[];
    disclaimer: string;
}
/** 签文分项断语（键值对数组形式，避免动态 key 的 schema 问题） */
export interface FortuneItem {
    key: string;
    value: string;
}
export interface FortuneSign {
    /** 签号 1-100 */
    number: number;
    /** 签题典故，如 "宋太祖黄袍加身" */
    title: string;
    /** 吉凶等级（原文缺失时为空串） */
    level: string;
    /** 签诗逐句 */
    poem: string[];
    /** 浅释 */
    gloss: string;
    /** 象辞 */
    xiang: string;
    /** 分项断语 */
    items: FortuneItem[];
}
export interface DailyBasis {
    tianShen: string;
    tianShenType: string;
    zhiXing: string;
    chongZodiac: string;
    sha: string;
}
export type FortuneResult = {
    mode: 'daily';
    date: string;
    zodiac?: string;
    /** 1-5 星 */
    score: number;
    /** 星条示意，如 "★★★☆☆" */
    stars: string;
    rating: string;
    summary: string;
    advice: string[];
    basis: DailyBasis;
    seed: number;
    /** 今日一句古语（0.15.0）：与卡片同日同句，供对话引用原文与出处 */
    quote?: DailyQuote;
    disclaimer: string;
} | {
    mode: 'draw';
    sign: FortuneSign;
    question?: string;
    seed: number;
    disclaimer: string;
};
/** daily 分支的精确类型（dailyFortune 恒返回该分支，客户端打卡面直接用）。 */
export type DailyFortuneResult = Extract<FortuneResult, {
    mode: 'daily';
}>;
export interface DivinationCaseStatBucket {
    name: string;
    count: number;
}
/** divination_cases 工具返回值（与 index.ts 的 output.schema 严格一一对应）。 */
export interface DivinationCasesToolResult {
    action: 'list' | 'stats';
    /** 按筛选条件命中的总条数（不受 limit 截断影响） */
    totalMatched: number;
    /** 本次返回明细条数（stats 模式下恒为 0） */
    returned: number;
    /** totalMatched 是否大于 limit（明细被截断） */
    truncated: boolean;
    /** 对「同一批命中条目」的分布统计（total 恒等于 totalMatched） */
    stats: {
        total: number;
        byStatus: {
            pending: number;
            hit: number;
            miss: number;
            void: number;
        };
        byKind: {
            liuyao: number;
            meihua: number;
            xiaoliuren: number;
            ziwei: number;
            lingqian: number;
        };
        byDirection: DivinationCaseStatBucket[];
        topTags: DivinationCaseStatBucket[];
    };
    /** list 模式为过滤后的前 limit 条明细；stats 模式为空数组 */
    cases: DivinationCase[];
    note: string;
}
