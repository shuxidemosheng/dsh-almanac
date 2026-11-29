/**
 * 共享类型：插件配置 + 四个工具的输出形状。
 *
 * 纪律：输出接口必须与 index.ts 里 output.schema 一一对应（宿主对工具返回值做
 * 强制校验，多余/缺失字段直接 INVALID_TOOL_OUTPUT），改一边务必同步另一边。
 */
export {};
