/**
 * 陪伴相关的**纯展示组件**（0.46.0 从 client.tsx 抽出的第一块）。
 *
 * 为什么抽出来：client.tsx 是 1.4 万行的宿主耦合壳（模块级 store、RPC、浮窗几何都在里面），
 * 整块渲染需要宿主上下文，没法单测。把「不依赖宿主、只靠 props 驱动」的展示组件放到这里，
 * 就能用 react-dom/server 的 renderToStaticMarkup 做渲染冒烟断言（见 tests 里的 UI 冒烟用例）。
 *
 * 纪律：本模块**不 import client.tsx**、不碰 window/document、不读 localStorage，
 * 只接收 props 回调，所以既能被 client 复用，也能在 Node 里直接渲染。
 */
import type { CSSProperties, ReactElement } from 'react'

/** 打卡页要定位到的区块：心情手账 / 「此刻需要一点安慰」。 */
export type CheckinFocusKind = 'comfort' | 'journal'

/**
 * 占卜面板空状态的陪伴入口（0.45.0，0.46.0 抽出）：
 * 还没起卦时也给一个「不想起卦也可以」的出口——「写一句」去心情手账，「缓一缓」去安慰区块。
 * 点击行为由调用方通过 `onPick` 注入（client 里传 `openCheckinAt`）。
 */
export function CompanionEmptyHint({ onPick }: { onPick: (kind: CheckinFocusKind) => void }): ReactElement {
  const chip: CSSProperties = {
    padding: '2px 9px', fontSize: 11, lineHeight: 1.6, borderRadius: 12, cursor: 'pointer',
    border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
    background: 'transparent', color: 'var(--dsw-alias-label-secondary, #6b7280)',
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap', fontSize: 11 }}>
      <span style={{ color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>不想起卦也没关系：</span>
      <button type="button" onClick={() => { onPick('journal') }} style={chip} title="打开黄历浮窗的心情手账，写一句今天">写一句</button>
      <button type="button" onClick={() => { onPick('comfort') }} style={chip} title="打开黄历浮窗的「此刻需要一点安慰」">缓一缓</button>
    </div>
  )
}
