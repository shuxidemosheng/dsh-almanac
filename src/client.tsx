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

import { useSyncExternalStore } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { buildAlmanac } from './lunar-core.js'
import type { AlmanacDay } from './types.js'

// —— 客户端 ctx 的最小本地类型 ——
interface ClientCtx {
  slots: {
    inject(slot: string, register: () => void): void
    register(def: { name: string; id?: string; key?: string; order?: number }, component: unknown): () => void
  }
  logger: { warn(...args: unknown[]): void }
}

// —— 槽位注册条目 id ——
const CARD_ID = 'almanac-dock-card'
const HEADER_ACTION_ID = 'almanac-header-action'
// —— localStorage 键（记住收起/隐藏/展开偏好） ——
const PREF_KEY = 'dsh-almanac-card-prefs'

interface CardPrefs {
  /** 用户点了 × 隐藏卡片（header action 可再打开）。 */
  hidden: boolean
  /** 卡片展开（false = 一行胶囊）。 */
  expanded: boolean
}

function loadPrefs(): CardPrefs {
  try {
    const raw = window.localStorage.getItem(PREF_KEY)
    if (raw !== null) {
      const parsed = JSON.parse(raw) as Partial<CardPrefs>
      return { hidden: parsed.hidden === true, expanded: parsed.expanded === true }
    }
  } catch { /* localStorage 不可用或损坏：用默认值 */ }
  return { hidden: false, expanded: false }
}

/**
 * 偏好 store：hidden/expanded 两个渲染值共用一个快照源。
 * useSyncExternalStore 纪律：getSnapshot 返回稳定引用，变化才 emit。
 */
const prefsStore = (() => {
  let prefs = loadPrefs()
  const listeners = new Set<() => void>()
  return {
    getSnapshot(): CardPrefs {
      return prefs
    },
    setPrefs(next: Partial<CardPrefs>): void {
      prefs = { ...prefs, ...next }
      try {
        window.localStorage.setItem(PREF_KEY, JSON.stringify(prefs))
      } catch { /* 持久化失败不影响当次渲染 */ }
      listeners.forEach(listener => listener())
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
})()

/**
 * 当日黄历快照 store：按日期串缓存 buildAlmanac 结果，跨天重算。
 * 快照是 { dateText, data } 对象或 { dateText, error }——引用稳定直到变化。
 */
const almanacStore = (() => {
  interface Snapshot {
    dateText: string
    data: AlmanacDay | null
    error: string | null
  }
  let snapshot: Snapshot | null = null
  const listeners = new Set<() => void>()

  function todayText(): string {
    const now = new Date()
    const pad = (n: number): string => String(n).padStart(2, '0')
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  }

  function recompute(): Snapshot {
    const dateText = todayText()
    try {
      return { dateText, data: buildAlmanac(undefined), error: null }
    } catch (error) {
      return { dateText, data: null, error: error instanceof Error ? error.message : String(error) }
    }
  }

  return {
    getSnapshot(): Snapshot {
      // getSnapshot 要求纯函数语义：只在日期变化时重算并 emit（在 tick 里做）。
      return snapshot ?? (snapshot = recompute())
    },
    /** 60s 轮询入口：跨天时重算并通知订阅者。 */
    tick(): void {
      const current = snapshot ?? recompute()
      if (snapshot === null || current.dateText !== snapshot.dateText) {
        snapshot = recompute()
        listeners.forEach(listener => listener())
      } else if (snapshot === null) {
        snapshot = current
      }
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
})()

// —— inline styles（避免平台模块表之外的模块请求）——

const cardStyle: CSSProperties = {
  margin: '0 12px 8px',
  padding: '8px 12px',
  borderRadius: 10,
  background: 'rgba(30, 32, 36, 0.92)',
  border: '1px solid rgba(255,255,255,0.09)',
  color: '#e6e4e0',
  fontSize: 12,
  lineHeight: 1.6,
  userSelect: 'none',
}

const pillStyle: CSSProperties = {
  ...cardStyle,
  padding: '5px 12px',
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  cursor: 'pointer',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
}

const rowLabelStyle: CSSProperties = { flexShrink: 0, color: '#9a9a92', marginRight: 6 }
const yiColor = '#8fbf8f'
const jiColor = '#df8f8f'
const closeBtnStyle: CSSProperties = {
  marginLeft: 'auto',
  flexShrink: 0,
  border: 'none',
  background: 'transparent',
  color: '#8a8a84',
  cursor: 'pointer',
  fontSize: 12,
  padding: '0 2px',
}

/** 宜/忌列表压缩成前 n 项 + "等"。 */
function shortList(items: readonly string[], max: number): string {
  const valid = items.filter(item => item !== '无' && item !== '馀事勿取' && item !== '诸事不宜' && item !== '无')
  if (valid.length === 0 || valid[0] === '诸事不宜') return valid.length > 0 ? valid[0] : '无'
  const head = valid.slice(0, max).join(' ')
  return valid.length > max ? `${head} 等` : head
}

/** 吉时串：黄道且吉的时辰，如 "辰(07:00) 巳(09:00)"。 */
function luckyHoursText(almanac: AlmanacDay): string {
  const lucky = almanac.times.filter(slot => slot.tianShenLuck === '吉')
  return lucky.map(slot => `${slot.name}(${slot.start})`).join(' ') || '无'
}

// —— 组件 ——

/** 展开态卡片。 */
function AlmanacCardBody({ almanac }: { almanac: AlmanacDay }): ReactNode {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <strong style={{ fontSize: 13 }}>{almanac.date} {almanac.weekday}</strong>
        <span style={{ color: '#c9c5bd' }}>{almanac.lunarText}</span>
      </div>
      <div style={{ color: '#b5b1a9' }}>
        {almanac.ganzhi.year}年 {almanac.ganzhi.month}月 {almanac.ganzhi.day}日 · {almanac.tianShenType}（{almanac.tianShen}，{almanac.tianShenLuck}）· 值{almanac.zhiXing}日
        {almanac.jieQi !== '' ? ` · ${almanac.jieQi}` : ''}
      </div>
      <div><span style={rowLabelStyle}>宜</span><span style={{ color: yiColor }}>{almanac.yi.join('、')}</span></div>
      <div><span style={rowLabelStyle}>忌</span><span style={{ color: jiColor }}>{almanac.ji.join('、')}</span></div>
      <div style={{ color: '#b5b1a9' }}>
        冲{almanac.chongSha.zodiac}煞{almanac.chongSha.sha} · 吉时 {luckyHoursText(almanac)}
        {almanac.festivals.length > 0 || almanac.otherFestivals.length > 0
          ? ` · ${[...almanac.festivals, ...almanac.otherFestivals].join('、')}`
          : ''}
      </div>
      <div style={{ color: '#7a7a74', fontSize: 11 }}>{almanac.disclaimer}</div>
    </div>
  )
}

/** dock 槽位组件：收起态一行胶囊 / 展开态完整卡片，× 隐藏。 */
function AlmanacDockCard(): ReactNode {
  const prefs = useSyncExternalStore(prefsStore.subscribe, prefsStore.getSnapshot)
  const almanac = useSyncExternalStore(almanacStore.subscribe, almanacStore.getSnapshot)

  if (prefs.hidden) return null
  if (almanac.data === null) {
    // 当日计算失败：给一行静默的占位（不抛错、不撑破布局）。
    return (
      <div style={pillStyle} title={almanac.error ?? ''}>
        <span style={{ color: '#9a9a92' }}>🧧 黄历暂不可用</span>
      </div>
    )
  }

  // 只用 stopPropagation 一个能力：结构化参数与 React 的 MouseEventHandler 天然兼容。
  const toggleExpand = (event: { stopPropagation(): void }): void => {
    event.stopPropagation()
    prefsStore.setPrefs({ expanded: !prefs.expanded })
  }
  const hide = (event: { stopPropagation(): void }): void => {
    event.stopPropagation()
    prefsStore.setPrefs({ hidden: true })
  }

  if (!prefs.expanded) {
    return (
      <div style={pillStyle} onClick={toggleExpand} title="点击展开今日黄历">
        <span>🧧 {almanac.data.lunarText.replace(/^[^(]*\(/, '').replace(/\)/, '')} {almanac.data.ganzhi.day}日</span>
        <span style={{ color: yiColor }}>宜 {shortList(almanac.data.yi, 3)}</span>
        <span style={{ color: jiColor }}>忌 {shortList(almanac.data.ji, 3)}</span>
        <button style={closeBtnStyle} onClick={hide} title="隐藏（会话标题栏 🧧 可再打开）">×</button>
      </div>
    )
  }

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <AlmanacCardBody almanac={almanac.data} />
        </div>
        <button style={{ ...closeBtnStyle, marginLeft: 8 }} onClick={toggleExpand} title="收起">▾</button>
        <button style={closeBtnStyle} onClick={hide} title="隐藏（会话标题栏 🧧 可再打开）">×</button>
      </div>
    </div>
  )
}

/** 会话标题栏按钮：卡片隐藏后的再入口。 */
function AlmanacHeaderAction(): ReactNode {
  const prefs = useSyncExternalStore(prefsStore.subscribe, prefsStore.getSnapshot)
  if (!prefs.hidden) return null
  return (
    <button
      style={{
        border: 'none', background: 'transparent', cursor: 'pointer',
        fontSize: 13, color: '#c9c5bd', padding: '0 6px',
      }}
      onClick={() => prefsStore.setPrefs({ hidden: false })}
      title="显示今日黄历卡片"
    >🧧</button>
  )
}

/** 浮窗 React 根其实不需要——卡片直接渲染在槽位里；只挂标题栏按钮吗？也不必：
 * 两个槽位组件都在宿主的槽位渲染树里活，直接注册即可。 */
function registerSlots(ctx: ClientCtx): void {
  ctx.slots.inject('conversation.input.dock', () => {
    ctx.slots.register({ name: 'conversation.input.dock', id: CARD_ID, order: 45 }, AlmanacDockCard)
  })
  ctx.slots.inject('conversation.session.header.actions', () => {
    ctx.slots.register({ name: 'conversation.session.header.actions', id: HEADER_ACTION_ID, order: 45 }, AlmanacHeaderAction)
  })
}

let slotsRegistered = false

/** 客户端入口（平台经 dsh.client 声明加载本 bundle）。 */
export function apply(ctx: ClientCtx): void {
  if (slotsRegistered) return
  slotsRegistered = true
  registerSlots(ctx)
  // 跨天检测：60s 轮询一次日期串，变了就重算当日黄历并广播。
  window.setInterval(() => { almanacStore.tick() }, 60_000)
}

export const inject = ['slots']
