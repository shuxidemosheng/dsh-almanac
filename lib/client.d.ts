/**
 * dsh-almanac 客户端半：会话输入区的"今日宜忌"小卡片。
 *
 * 架构（比 todo-plus 的浮窗简单一档——宜忌数据只依赖日期、不依赖会话，
 * 所以完全不需要投影/独立 React 根）：
 *
 *   conversation.input.dock 槽位
 *     └─ AlmanacDockCard：直接渲染在输入区上方
 *        ├─ 收起态：一行胶囊（农历 + 干支日 + 宜/忌前几项 + 展开箭头）
 *        └─ 展开态：完整卡片（宜/忌全量、冲煞、吉时/凶时、节日）
 *
 *   conversation.session.header.actions 槽位
 *     └─ AlmanacHeaderAction：显示/隐藏卡片的开关（关掉后的手动入口）
 *
 * 数据在渲染进程本地计算：lunar-javascript（纯 JS 零依赖）直接打进 client
 * bundle，复用宿主半的 buildAlmanac 封装——客户端与工具输出永远一致，且零
 * 网络请求、零宿主往返。跨天由 60s 轮询检测日期串变化触发重算。
 *
 * 纪律（沿用 todo-plus 的教训）：
 * - 产物是懒 CJS 工厂（平台模块表解析 react/react-dom），两者必须 external；
 * - 其余一律 inline styles，避免平台模块表之外的模块请求；
 * - 两个跨组件共享的值（偏好开关、当日黄历快照）都是"模块级 store +
 *   useSyncExternalStore"成对订阅（官方 postmortem：漏订阅 = 界面冻结）。
 *
 * @module dsh-almanac/client
 */
interface ClientCtx {
    slots: {
        inject(slot: string, register: () => void): void;
        register(def: {
            name: string;
            id?: string;
            key?: string;
            order?: number;
        }, component: unknown): () => void;
    };
    logger: {
        warn(...args: unknown[]): void;
    };
}
/** 客户端入口（平台经 dsh.client 声明加载本 bundle）。 */
export declare function apply(ctx: ClientCtx): void;
export declare const inject: string[];
export {};
