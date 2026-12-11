/**
 * dsh-almanac 客户端半：可拖动、可改大小的"今日宜忌"浮动卡片。
 *
 * 架构（照 todo-plus 的浮层配方——dock 槽位只放零尺寸锚点，卡片本体挂在
 * 独立 React 根上，position:fixed 浮层）：
 *
 *   conversation.input.dock 槽位
 *     └─ DockMarker：零尺寸锚点（初始定位参照）+ 会话界面活跃标记
 *
 *   conversation.session.header.actions 槽位
 *     └─ HeaderAction：卡片隐藏后的 🧧 再入口
 *
 *   独立 React 根（body 下 fixed 全幅容器，pointer-events 只落在面板上）
 *     └─ AlmanacOverlay：可拖动（标题栏按住拖）、可改大小（右下角握把）、
 *        可最小化（只留标题条）、可关闭（× / 标题栏按钮再开）
 *
 * 数据在渲染进程本地计算：lunar-javascript（纯 JS 零依赖）打进 client bundle，
 * 复用宿主半的 buildAlmanac——卡片与工具输出永远一致，零网络、零宿主往返。
 * 跨天由 60s 轮询检测日期串变化触发重算。
 *
 * 纪律（沿用 todo-plus 的教训）：
 * - 产物是懒 CJS 工厂（平台模块表解析 react/react-dom），两者必须 external；
 * - 其余一律 inline styles，材质走宿主 token（--dsw-*），亮暗主题自动跟随；
 * - 所有跨组件共享值（几何/开关/当日快照）都是"模块级 store +
 *   useSyncExternalStore"成对订阅——漏订阅 = 拖动了也不重渲染（0.5.3 同类事故）；
 * - apply 有重入守卫：宿主重复调用 apply 不翻倍 interval/不重复挂根。
 *
 * @module dsh-almanac/client
 */
import type { ReactNode } from 'react';
declare module 'react-dom' {
    function createRoot(container: Element | DocumentFragment): {
        render(node: ReactNode): void;
        unmount(): void;
    };
}
interface ClientCtx {
    slots: {
        inject(slot: string, register: () => void): void;
        register(def: {
            name: string;
            id?: string;
            key?: string;
            order?: number;
            /** 视图类插槽（conversation.view）的标签页文字，宿主按无参函数调用 */
            label?: () => string;
            /** 视图类插槽的 i18n 命名空间，宿主自带视图会传 */
            locale?: string;
        }, component: unknown): () => void;
    };
    logger: {
        warn(...args: unknown[]): void;
    };
}
export declare function apply(ctx: ClientCtx): void;
export declare const inject: string[];
export {};
