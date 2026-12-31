import { type DivinationCase } from './case-core.js';
/** RPC 结果形状：与宿主 ConnectionRpcHandlerResult 结构兼容（ok/value 或 ok/error）。 */
export type CaseRpcResult = {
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
export type CaseOpResult<T> = ({
    ok: true;
} & T) | {
    ok: false;
    code: string;
    message: string;
};
/** 卦例文件路径：优先 $DSH_HOME，否则 ~/.dsh。每次调用读取环境变量（测试可注入 file 或改环境变量）。 */
export declare function casesFilePath(): string;
/**
 * 读取服务端卦例列表：文件不存在/损坏/条目非法时安全降级为空数组或跳过坏条目，不抛错。
 * 注意：损坏文件本身不会被自动删除或覆盖，直到发生一次用户写入操作。
 */
export declare function loadStoredCases(file: string): DivinationCase[];
/** 列出全部卦例（缺省读 $DSH_HOME/almanac-cases.json）。 */
export declare function listStoredCases(file?: string): DivinationCase[];
/** 原子写回（临时文件 + rename）；目录不存在先创建。 */
export declare function saveStoredCases(file: string, cases: readonly DivinationCase[]): void;
/** 新增或按 id 覆盖一条卦例（用户手动「存入卦例库」时调用）。 */
export declare function upsertStoredCase(entry: unknown, file?: string): CaseOpResult<{
    cases: DivinationCase[];
}>;
/** 按 id 局部更新应验状态 / 备注 / 标签。 */
export declare function patchStoredCase(id: unknown, patch: unknown, file?: string): CaseOpResult<{
    cases: DivinationCase[];
}>;
/** 按 id 删除一条卦例；不存在返回 not-found。 */
export declare function removeStoredCase(id: unknown, file?: string): CaseOpResult<{
    cases: DivinationCase[];
}>;
/**
 * 合并导入（客户端首次同步把 localStorage 历史卦例搬入服务端文件时调用）。
 * 规则：按 id 去重——服务端已有的同 id 条目**保留服务端版本**（不覆盖服务端较新的备注/状态修改），
 * 服务端没有的 id 才补入；过滤非法条目，按时间倒序、最多 480 条。重复调用幂等。
 */
export declare function mergeStoredCases(incoming: unknown, file?: string): CaseOpResult<{
    cases: DivinationCase[];
    added: number;
}>;
/**
 * 生成 RPC 处理函数（通道 `/almanac-cases`）。file 参数仅供测试注入临时路径。
 * 宿主 ConnectionRpcHandler 签名是 (endpoint, payload, signal, peer)，这里只消费前两个。
 */
export declare function createCaseRpcHandler(file?: string): (endpoint: string, payload: unknown) => Promise<CaseRpcResult>;
