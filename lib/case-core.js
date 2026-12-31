export const CASE_STATUSES = ['pending', 'hit', 'miss', 'void'];
export const CASE_STATUS_LABELS = {
    pending: '待验',
    hit: '应验',
    miss: '未应',
    void: '作废',
};
export const CASE_KIND_LABELS = {
    liuyao: '六爻',
    meihua: '梅花',
    xiaoliuren: '小六壬',
    lingqian: '灵签',
    ziwei: '紫微',
};
export const CASES_LIMIT = 480;
/** 每条卦例最多标签数（2026-12-31）。 */
export const CASE_TAGS_LIMIT = 8;
/** 每个标签最大字数（2026-12-31）。 */
export const CASE_TAG_MAX_LEN = 20;
const KIND_SET = new Set(Object.keys(CASE_KIND_LABELS));
const STATUS_SET = new Set(CASE_STATUSES);
/**
 * 归一化标签（2026-12-31）：接受字符串（逗号 / 顿号 / 分号 / 空白分隔）或字符串数组，
 * 去空白、去重、每项截断到 CASE_TAG_MAX_LEN 字、最多保留 CASE_TAGS_LIMIT 个（保序）。
 */
export function normalizeTags(input) {
    const raw = typeof input === 'string' ? input.split(/[,，、;；\s]+/) : [...input];
    const out = [];
    for (const item of raw) {
        // 容忍外部数据里混入的非字符串元素：跳过该项，不连坐整条卦例
        if (typeof item !== 'string')
            continue;
        const tag = item.trim().slice(0, CASE_TAG_MAX_LEN);
        if (tag !== '' && !out.includes(tag))
            out.push(tag);
        if (out.length >= CASE_TAGS_LIMIT)
            break;
    }
    return out;
}
/** 逐字段校验一条卦例；核心字段或 tags 结构非法时整条丢弃（返回 null），附加字段（tags 元素 / boardId）宽容处理。 */
export function validateCase(raw) {
    if (raw === null || typeof raw !== 'object' || Array.isArray(raw))
        return null;
    const r = raw;
    if (typeof r.id !== 'string' || r.id.trim() === '')
        return null;
    if (typeof r.at !== 'string' || Number.isNaN(Date.parse(r.at)))
        return null;
    if (typeof r.kind !== 'string' || !KIND_SET.has(r.kind))
        return null;
    if (typeof r.label !== 'string')
        return null;
    if (typeof r.question !== 'string')
        return null;
    if (typeof r.status !== 'string' || !STATUS_SET.has(r.status))
        return null;
    if (r.direction !== undefined && typeof r.direction !== 'string')
        return null;
    if (r.note !== undefined && typeof r.note !== 'string')
        return null;
    if (r.tags !== undefined && !Array.isArray(r.tags))
        return null;
    if (r.params === null || typeof r.params !== 'object' || Array.isArray(r.params))
        return null;
    const params = {};
    for (const [key, value] of Object.entries(r.params)) {
        if (typeof value !== 'string')
            return null;
        params[key] = value;
    }
    const out = {
        id: r.id,
        at: r.at,
        kind: r.kind,
        label: r.label,
        question: r.question,
        status: r.status,
        params,
    };
    if (typeof r.direction === 'string' && r.direction !== '')
        out.direction = r.direction;
    if (typeof r.note === 'string' && r.note !== '')
        out.note = r.note;
    if (r.tags !== undefined) {
        const tags = normalizeTags(r.tags);
        if (tags.length > 0)
            out.tags = tags;
    }
    if (typeof r.boardId === 'string' && r.boardId.trim() !== '')
        out.boardId = r.boardId.trim();
    return out;
}
/** 从 localStorage 原始字符串解析卦例列表；坏条目整条丢弃，非法 JSON 视为空。 */
export function parseCases(raw) {
    if (raw === null || raw.trim() === '')
        return [];
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed))
            return [];
        const out = [];
        for (const item of parsed) {
            const entry = validateCase(item);
            if (entry !== null)
                out.push(entry);
        }
        return out.slice(0, CASES_LIMIT);
    }
    catch {
        return [];
    }
}
export function serializeCases(cases) {
    return JSON.stringify(cases.slice(0, CASES_LIMIT));
}
/** 导出 JSONL：每行一条完整卦例（末尾带换行）；空列表返回空串。 */
export function casesToJsonl(cases) {
    if (cases.length === 0)
        return '';
    return cases.map(entry => JSON.stringify(entry)).join('\n') + '\n';
}
/**
 * 卦例筛选（2026-12-31 扩展）：按应验状态 + 关键词 + 标签。
 * - `query`：大小写不敏感，匹配 label / question / note / direction / tags；
 * - `tags`：多选时要求「同时包含」全部所选标签（AND）；
 * - 旧调用 `filterCases(cases, status)` 行为不变。
 */
export function filterCases(cases, status, options) {
    const query = (options?.query ?? '').trim().toLowerCase();
    const tags = options?.tags ?? [];
    return cases.filter(entry => {
        if (status !== 'all' && entry.status !== status)
            return false;
        if (tags.length > 0) {
            const own = entry.tags ?? [];
            if (!tags.every(tag => own.includes(tag)))
                return false;
        }
        if (query !== '') {
            const haystack = [entry.label, entry.question, entry.note ?? '', entry.direction ?? '', ...(entry.tags ?? [])]
                .join('\n')
                .toLowerCase();
            if (!haystack.includes(query))
                return false;
        }
        return true;
    });
}
/** 改标签（2026-12-31）：先 normalizeTags；归一化后为空则删除 tags 字段。 */
export function setCaseTags(cases, id, tags) {
    const normalized = normalizeTags(tags);
    return cases.map(entry => {
        if (entry.id !== id)
            return entry;
        const next = { ...entry };
        if (normalized.length === 0)
            delete next.tags;
        else
            next.tags = normalized;
        return next;
    });
}
/** 全部标签（2026-12-31）：去重，按出现次数降序、同次数按字典序。 */
export function allTags(cases) {
    const counts = new Map();
    for (const entry of cases) {
        for (const tag of entry.tags ?? [])
            counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
    return [...counts.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hans-CN'))
        .map(([tag]) => tag);
}
/** 多维过滤：在 filterCases（status/query/tags）基础上叠加卦类、方向与日期区间。 */
export function filterCasesDetailed(cases, filter = {}) {
    const base = filterCases(cases, filter.status ?? 'all', { ...(filter.query === undefined ? {} : { query: filter.query }), ...(filter.tags === undefined ? {} : { tags: filter.tags }) });
    const direction = filter.direction?.trim() ?? '';
    return base.filter(entry => {
        if (filter.kind !== undefined && entry.kind !== filter.kind)
            return false;
        if (direction !== '' && entry.direction !== direction)
            return false;
        const day = entry.at.slice(0, 10);
        if (filter.since !== undefined && filter.since !== '' && day < filter.since)
            return false;
        if (filter.until !== undefined && filter.until !== '' && day > filter.until)
            return false;
        return true;
    });
}
/**
 * 对「已过滤出的同一批卦例」做分布统计（口径固定：byStatus 与 byKind 都基于传入的这同一批条目，
 * 不再二次换过滤条件，避免模型把不同分母混在一起算「应验率」）。
 */
export function caseStatsOf(matched) {
    const byStatus = { pending: 0, hit: 0, miss: 0, void: 0 };
    const byKind = { liuyao: 0, meihua: 0, xiaoliuren: 0, ziwei: 0, lingqian: 0 };
    const dirCounts = new Map();
    const tagCounts = new Map();
    for (const entry of matched) {
        byStatus[entry.status] += 1;
        byKind[entry.kind] += 1;
        const dir = entry.direction !== undefined && entry.direction.trim() !== '' ? entry.direction : '未填写';
        dirCounts.set(dir, (dirCounts.get(dir) ?? 0) + 1);
        for (const tag of entry.tags ?? [])
            tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
    const toTop = (map) => [...map.entries()]
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-Hans-CN'))
        .slice(0, 10)
        .map(([name, count]) => ({ name, count }));
    return { total: matched.length, byStatus, byKind, byDirection: toTop(dirCounts), topTags: toTop(tagCounts) };
}
/** 新增（或按 id 覆盖）一条，放最前，超出上限淘汰最旧。 */
export function addCase(cases, entry, limit = CASES_LIMIT) {
    return [entry, ...cases.filter(item => item.id !== entry.id)].slice(0, limit);
}
export function setCaseStatus(cases, id, status) {
    return cases.map(entry => entry.id === id ? { ...entry, status } : entry);
}
/** 改备注：空白备注等价于清空（不写空 note 字段）。 */
export function setCaseNote(cases, id, note) {
    return cases.map(entry => {
        if (entry.id !== id)
            return entry;
        const next = { ...entry };
        if (note.trim() === '')
            delete next.note;
        else
            next.note = note;
        return next;
    });
}
export function removeCase(cases, id) {
    return cases.filter(entry => entry.id !== id);
}
/** 生成短 id：时间戳 base36 + 3 位随机 base36（不用于安全用途，只需本机唯一）。 */
export function makeCaseId(now = Date.now(), rand = Math.random()) {
    return `c${now.toString(36)}${Math.floor(rand * 36 * 36 * 36).toString(36).padStart(3, '0')}`;
}
