import { type MyProfile } from './my-almanac-core.js';
export type ProfileRpcResult = {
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
export type ProfileOpResult = {
    ok: true;
    profile: MyProfile;
} | {
    ok: false;
    code: string;
    message: string;
};
/** 档案文件路径：优先 $DSH_HOME，否则 ~/.dsh。每次调用现读环境变量（测试可改 env）。 */
export declare function profileFilePath(): string;
/** 空档案常量函数（每次新建，避免调用方改动共享引用）。 */
export declare function emptyProfile(): MyProfile;
/** 读取档案：文件不存在/JSON 损坏/结构非法时返回空档案（不抛错）；坏条目由 normalizeProfile 拦截。 */
export declare function loadProfile(file?: string): MyProfile;
/** 原子写回档案（先写 .tmp 再 rename，避免中途断电/强杀留下半截 JSON）。 */
export declare function saveProfile(profile: MyProfile, file?: string): void;
/** 校验并保存档案输入（供 RPC 与 my_almanac 工具复用）。 */
export declare function updateProfile(input: unknown, file?: string): ProfileOpResult;
/**
 * 生成 RPC 处理函数（通道 `/almanac-profile`）。
 * 端点：
 * - `get`：返回 `{ profile }`
 * - `save`：payload 为完整档案 `{ self?, relatives }`（整体替换，先读后合并的责任在调用方）
 */
export declare function createProfileRpcHandler(file?: string): (endpoint: string, payload: unknown) => Promise<ProfileRpcResult>;
