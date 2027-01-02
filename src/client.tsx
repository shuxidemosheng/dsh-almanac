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
 *     └─ HeaderAction：卡片隐藏后的「黄历」再入口（自绘朱印图标）
 *
 *   独立 React 根（body 下 fixed 全幅容器，pointer-events 只落在面板上）
 *     └─ AlmanacOverlay：可拖动（标题栏按住拖）、可改大小（右下角握把）、
 *        可最小化（收成太极球，点球出功能菜单）、可关闭（× / 标题栏按钮再开）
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

import { useLayoutEffect, useSyncExternalStore, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent as ReactKeyboardEvent, ReactElement, ReactNode, PointerEvent as ReactPointerEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { buildAlmanac, dayOccasionOf, daysBetween, ZODIAC_LIST, guaPillarsOf, DISCLAIMER, buildZiweiAtClock, castClockOf, jieQiBetween } from './lunar-core.js'
import { buildLiuyao } from './liuyao.js'
import {
  MOOD_OPTIONS, NEED_OPTIONS, JOURNAL_EVENT_MAX, upsertJournalEntry, mergeJournalEntries,
  mergeFutureLetters, validateJournalEntry, journalSharePrompt, dueUnopenedLetters, daysUntilLetterOpen,
  isValidJournalDate, LETTER_BODY_MAX,
  type JournalEntry, type FutureLetter,
} from './journal-core.js'
import {
  companionGuidance, companionPromptOf, findRepeatInquiry, addRecentInquiry, parseRecentInquiries, INQUIRY_KIND_LABELS,
  type InquiryKind, type RecentInquiry,
} from './companion-core.js'
import { liuyaoSchoolReading, liuyaoReadingLines } from './liuyao-reading.js'
import { COMFORT_SCENES, comfortSceneById } from './comfort-quotes.js'
import {
  GITHUB_REPO_URL, STAR_PROMPT_KEY, parseStarPromptState, serializeStarPromptState,
  shouldShowStarPrompt, snoozeStarPrompt, neverShowStarPrompt, type StarPromptState,
} from './star-prompt.js'
import { meihuaSchoolReading, meihuaReadingLines } from './meihua-reading.js'
import { CompanionEmptyHint, type CheckinFocusKind } from './companion-ui.js'
import { TimelineDayCard, UpcomingList } from './timeline-ui.js'
import { buildTimelineDay } from './timeline-core.js'
import { upcomingOf } from './upcoming-core.js'
import { buildIcs, icsItemsOf } from './ics-core.js'
import { addDaysYmd } from './day-math.js'
import { buildMeihua, MEIHUA_NUMBER_MAX, type MeihuaNumberInput } from './meihua.js'
import { buildXiaoLiuRen } from './xiao-liu-ren.js'
import { pickSign, type SignRecord } from './fortune-core.js'
// 签库：客户端从打包的 JSON 直接内联（服务端仍读 data/ 下的同名文件，两者同源）。
// esbuild 打包时会把 JSON 编译进 bundle，运行时不再读磁盘。
// `with { type: 'json' }` 是 NodeNext 模块解析的硬性要求，缺了 tsc 报 TS1543。
import signData from '../data/guanyin-100.json' with { type: 'json' }
import { buildMonthGrid, monthOfYmd, shiftMonth } from './calendar-month.js'
import { dailyFortune } from './fortune-daily.js'
import { applyCheckIn, checkInsInMonth, effectiveStreak, loadCheckIn, milestoneFor, totalCheckIns, yearSummary } from './checkin-core.js'
import {
  eventsOnDate, lunarMonthDayOf, nextOccurrence, repeatLabel, ymdOfLocalDate, eventOccursOn, isValidYmd, lunarLeapLabel, matchesCalendarFilter,
  CALENDAR_REPEATS, REMIND_PRESETS,
  type CalendarEvent, type CalendarEventInput, type CalendarEventPatch, type CalendarRepeat, type LunarLeapMode,
} from './calendar-core.js'
import { collectDueReminders, computeSinceMs, formatRemindBefore, trimNotified } from './reminder-core.js'
import { greetingCardOf, lingqianShareText, monthSummary, monthSummaryText, yearLetter } from './ritual-core.js'
import { ART_IMAGES } from './art-assets.js'
import { liuyaoGuide, meihuaGuide, xiaoliurenGuide, ziweiGuide, type GuideSection } from './reading-guide.js'
import { liuyaoEvidenceCard, meihuaEvidenceCard, xiaoliurenEvidenceCard, ziweiEvidenceCard, lingqianEvidenceCard, markdownOf, EVIDENCE_DISCLAIMER, type EvidenceCard as EvidenceCardData } from './evidence-card.js'
import { PAPER_LIGHT, PAPER_DARK, HUA_COLOR, CINNABAR, type PaperTheme } from './paper-theme.js'
import { liuyaoBoardId, meihuaBoardId, xiaoliurenBoardId, ziweiBoardId, lingqianBoardId } from './board-id.js'
import { liuyaoAskPrompt, meihuaAskPrompt, xiaoliurenAskPrompt, ziweiAskPrompt, lingqianAskPrompt, myAlmanacPrompt, pickPlanAskPrompt, hourRhythmPrompt, DIVINATION_DIRECTIONS, type DivinationDirection } from './ask-prompt.js'
import { buildHourRhythm, type HourCell, type HourRhythm } from './hour-rhythm-core.js'
import { computePersonChart, monthPersonalMark, personalDayInsight, WU_XING_LIST, type MyProfile, type WuXing } from './my-almanac-core.js'
import { planPickDays, timeWindowLabel, type PickPlanResult, type PlanCandidate, type PlanTimeWindow } from './pick-workbench-core.js'
import { CASE_KIND_LABELS, CASE_STATUSES, CASE_STATUS_LABELS, CASE_TAG_MAX_LEN, CASE_TAGS_LIMIT, addCase, allTags, casesToJsonl, filterCases, makeCaseId, parseCases, removeCase, serializeCases, setCaseNote, setCaseStatus, setCaseTags, type CaseKind, type CaseStatus, type DivinationCase } from './case-core.js'
import { compareZiweiRules, compareZiweiSolarTime, type CompareRow, type ZiweiLeapCompare, type ZiweiSolarCompare } from './ziwei-compare.js'
import { zhouyiReading, type ZhouyiReading } from './zhouyi.js'
import type { CheckInState } from './checkin-core.js'
import { dailyQuote } from './quotes.js'
import { digestOf } from './render.js'
import { announcedYears } from './festival-data.js'
import type { AlmanacDay, FortuneSign, LiuyaoLine, LiuyaoResult, MeihuaResult, XiaoLiuRenResult, ZiweiChart, ZiweiPalace } from './types.js'
import type { ZiweiLeapMonthRule } from './ziwei.js'

// 注：createRoot 必须从 'react-dom/client' 引入。
// 宿主 0.2.2 起升到 React 19，`react-dom` 主入口已不再导出 createRoot
// （旧代码在 React 18 下靠声明合并绕过了类型检查，运行时被主入口"碰巧"支持；
// 升到 19 后直接抛 TypeError，导致整个客户端入口激活失败）。
// 宿主模块表同时提供了 "react-dom/client" 映射（client.react-dom-client.js）。

// —— 客户端 ctx 的最小本地类型 ——
interface ClientCtx {
  /** Cordis 服务读取（0.18.0：读 connection 做日程 RPC；旧宿主可能没有）。 */
  get?(name: string): unknown
  slots: {
    inject(slot: string, register: () => void): void
    register(def: {
      name: string
      id?: string
      key?: string
      order?: number
      /** 视图类插槽（conversation.view）的标签页文字，宿主按无参函数调用 */
      label?: () => string
      /** 视图类插槽的 i18n 命名空间，宿主自带视图会传 */
      locale?: string
    }, component: unknown): () => void
  }
  logger: { warn(...args: unknown[]): void }
}

// —— 槽位注册条目 id ——
const MARKER_ID = 'almanac-dock-marker'
const HEADER_ACTION_ID = 'almanac-header-action'
const OVERLAY_HOST_ID = 'dsh-almanac-overlay'
// —— localStorage 键（几何 + 开关偏好） ——
const PREF_KEY = 'dsh-almanac-card-prefs'

// 尺寸约束
const MIN_W = 280
const MIN_H = 150
const DEF_W = 372
/** 最小化后的太极球边长（px）。0.37.0 起最小化不再留标题条，而是收成这颗球：点球出功能菜单。 */
const BALL_SIZE = 40
/** 锚定模式下的默认顶部（给应用工具栏留空间，todo-plus 实测 100px 不遮挡）。 */
const DEFAULT_TOP = 100
/** 高度自适应时卡片底边距视口底边的最小间距（露出圆角与投影，不贴着窗口边）。 */
const VIEWPORT_GAP = 12

// —— UI 偏好与几何 store（单一快照源，localStorage 持久化） ——

interface Geom {
  /** 自由模式坐标（用户拖过即有值；null = 锚定默认模式）。 */
  x: number | null
  y: number | null
  /** 面板宽度；null = 默认宽。高度仅在用户拖过握把后固定，否则自适应内容。 */
  w: number | null
  h: number | null
}

interface UiState {
  hidden: boolean
  /** false = 展开完整卡片；true = 收成太极球（点球出功能菜单；0.37.0 之前是只留标题条）。 */
  minimized: boolean
  geom: Geom
  /** 翻开面收起日（YYYY-MM-DD，0.4.1）：当天用户手动收起运势面后不再自动展开，跨天重置。 */
  revealCollapsedDate?: string
  /** 开发者视角（0.5.0）：卡片是否展示宜忌的开发语义翻译，默认关，记在本机。 */
  developerView: boolean
  /** 提醒时自动展开卡片（默认开）：到点时自动取消隐藏/最小化；关闭后只记横幅与弹系统通知，不改卡片显隐。 */
  reminderAutoExpand: boolean
  /** 视图（0.5.0 日/月；0.16.0 加年度回顾；0.18.0 加日程；0.20.0 加月度小结/年度信；0.32.0 加「与我」）：日卡 / 月历 / 年度回顾 / 日程 / 月度小结 / 年度信 / 我的黄历。 */
  view: 'day' | 'month' | 'year' | 'events' | 'summary' | 'letter' | 'me' | 'pick' | 'checkin'
}

const DEF_GEOM: Geom = { x: null, y: null, w: null, h: null }

function loadState(): UiState {
  try {
    const raw = window.localStorage.getItem(PREF_KEY)
    if (raw !== null) {
      const parsed = JSON.parse(raw) as Partial<UiState>
      const geom = (parsed.geom ?? {}) as Partial<Geom>
      return {
        hidden: parsed.hidden === true,
        minimized: parsed.minimized === true,
        developerView: parsed.developerView === true,
        // 缺省视为 true（与旧版「提醒强制展开」行为一致），只有明确存 false 才关
        reminderAutoExpand: parsed.reminderAutoExpand !== false,
        view: parsed.view === 'month' ? 'month'
          : parsed.view === 'year' ? 'year'
            : parsed.view === 'events' ? 'events'
              : parsed.view === 'summary' ? 'summary'
                : parsed.view === 'letter' ? 'letter'
                  : parsed.view === 'me' ? 'me'
                    : parsed.view === 'pick' ? 'pick'
                      : parsed.view === 'checkin' ? 'checkin'
                        : 'day',
        revealCollapsedDate: typeof parsed.revealCollapsedDate === 'string' && parsed.revealCollapsedDate !== ''
          ? parsed.revealCollapsedDate
          : undefined,
        geom: {
          x: typeof geom.x === 'number' ? geom.x : null,
          y: typeof geom.y === 'number' ? geom.y : null,
          w: typeof geom.w === 'number' ? geom.w : null,
          h: typeof geom.h === 'number' ? geom.h : null,
        },
      }
    }
  } catch { /* localStorage 不可用或损坏：用默认值 */ }
  return { hidden: false, minimized: false, developerView: false, reminderAutoExpand: true, view: 'day', geom: { ...DEF_GEOM } }
}

const uiStore = (() => {
  let state = loadState()
  const listeners = new Set<() => void>()
  function persist(): void {
    try {
      window.localStorage.setItem(PREF_KEY, JSON.stringify(state))
    } catch { /* 持久化失败不影响当次渲染 */ }
  }
  return {
    getSnapshot(): UiState {
      return state
    },
    set(next: Partial<UiState>, { persist: save = false } = {}): void {
      state = { ...state, ...next }
      if (save) persist()
      listeners.forEach(listener => listener())
    },
    /** 拖动/缩放过程中只更新几何并 emit，不写盘（pointerup 才落盘）。 */
    setGeom(geom: Geom, save = false): void {
      state = { ...state, geom }
      if (save) persist()
      listeners.forEach(listener => listener())
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
})()

// —— 当日黄历快照 store（按日期串缓存，跨天重算） ——

/** 本机时区的今天（YYYY-MM-DD）。 */
function todayYmd(): string {
  const now = new Date()
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

const almanacStore = (() => {
  interface Snapshot {
    /** 当前展示的日期 YYYY-MM-DD */
    dateText: string
    data: AlmanacDay | null
    error: string | null
    /** 是否在看"今天"；非今天时打卡区与运势面隐藏（见 0.6.0 说明） */
    viewingToday: boolean
  }
  /**
   * 按日期缓存（0.6.0）：月视图点选历史日期时不必重复排盘。
   * 上限 120 条——一天一个对象、每条几 KB，翻几十个来回也到不了；真到了就整体清空，
   * 代价只是一次重算，不会泄漏。
   */
  const cache = new Map<string, AlmanacDay>()
  /** 用户选中的日期；null = 跟随今天（跨天自动跟着走）。 */
  let selected: string | null = null
  let snapshot: Snapshot | null = null
  const listeners = new Set<() => void>()

  function compute(dateText: string): Snapshot {
    const viewingToday = dateText === todayYmd()
    const cached = cache.get(dateText)
    if (cached !== undefined) {
      return { dateText, data: cached, error: null, viewingToday }
    }
    try {
      // developerView 恒开：这里只是本地查表（无 token 成本），开关只控制是否渲染，
      // 这样切换"开发者视角"不需要重算整天黄历，也不会造成闪烁。
      const data = buildAlmanac(dateText, undefined, undefined, { developerView: true })
      if (cache.size >= 120) cache.clear()
      cache.set(dateText, data)
      return { dateText, data, error: null, viewingToday }
    } catch (error) {
      return { dateText, data: null, error: error instanceof Error ? error.message : String(error), viewingToday }
    }
  }

  function emit(next: Snapshot): void {
    snapshot = next
    listeners.forEach(listener => listener())
  }

  return {
    getSnapshot(): Snapshot {
      return snapshot ?? (snapshot = compute(selected ?? todayYmd()))
    },
    /** 选中某日（月视图点格子）：选到今天就回到"跟随今天"模式。 */
    select(dateText: string): void {
      selected = dateText === todayYmd() ? null : dateText
      emit(compute(selected ?? todayYmd()))
    },
    /** 回到今天。 */
    reset(): void {
      selected = null
      emit(compute(todayYmd()))
    },
    tick(): void {
      const today = todayYmd()
      if (selected === null) {
        // 跟随今天：跨天则重算并广播
        if (snapshot === null || snapshot.dateText !== today) emit(compute(today))
        return
      }
      // 正在看历史日期：跨天后 viewingToday 语义要重算（通常仍为 false）
      if (snapshot !== null && snapshot.viewingToday !== (snapshot.dateText === today)) {
        emit({ ...snapshot, viewingToday: false })
      }
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
})()

// —— 打卡 store（0.4.0）：状态存 localStorage，纯逻辑在 checkin-core，成对订阅纪律同上 ——

const CHECKIN_KEY = 'dsh-almanac-checkin'

function readLocalRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

const checkinStore = (() => {
  let state: CheckInState = loadCheckIn(readLocalRaw(CHECKIN_KEY))
  const listeners = new Set<() => void>()
  function persist(): void {
    try {
      window.localStorage.setItem(CHECKIN_KEY, JSON.stringify(state))
    } catch { /* 落盘失败不影响当次渲染，同 uiStore 口径 */ }
  }
  return {
    getSnapshot(): CheckInState {
      return state
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    /** 打今天卡：同日幂等（applyCheckIn 返回同一引用时不广播）。 */
    checkIn(today: string): void {
      const next = applyCheckIn(state, today)
      if (next === state) return
      state = next
      persist()
      listeners.forEach(listener => listener())
    },
    /** 设置/清除生肖联动（undefined = 清除）。 */
    setZodiac(zodiac: string | undefined): void {
      state = { ...state, ...(zodiac !== undefined ? { zodiac } : {}) }
      if (zodiac === undefined) delete (state as { zodiac?: string }).zodiac
      persist()
      listeners.forEach(listener => listener())
    },
  }
})()

// —— 日历事件 store（0.18.0）：经宿主 Connection RPC 读写服务端 JSON 文件 ——

/** 最近一次 apply 拿到的客户端 Cordis 上下文（用于读取 connection 服务）。 */
let clientCtx: ClientCtx | null = null

interface CalendarRpcResponse {
  ok: boolean
  value?: unknown
  error?: { code?: string; message?: string }
}
interface CalendarRpcCaller {
  call(channel: string, endpoint: string, payload: unknown, signal?: AbortSignal): Promise<CalendarRpcResponse>
}

/** 取宿主的通用 RPC 调用器；旧宿主/无连接服务时返回 null。 */
function calendarRpc(): CalendarRpcCaller | null {
  const connection = clientCtx?.get?.('connection') as { rpc?: { call?: unknown } } | undefined
  if (typeof connection?.rpc?.call !== 'function') return null
  return connection.rpc as unknown as CalendarRpcCaller
}

interface CalendarSnapshot {
  /** 宿主是否提供 connection.rpc（旧宿主可能没有） */
  available: boolean
  loaded: boolean
  events: CalendarEvent[]
  error: string | null
}

const calendarStore = (() => {
  let state: CalendarSnapshot = { available: false, loaded: false, events: [], error: null }
  const listeners = new Set<() => void>()
  function emit(): void { listeners.forEach(listener => listener()) }
  function update(next: Partial<CalendarSnapshot>): void { state = { ...state, ...next }; emit() }

  async function refresh(): Promise<void> {
    const rpc = calendarRpc()
    if (rpc === null) {
      if (state.available || !state.loaded) update({ available: false, loaded: true })
      return
    }
    try {
      const res = await rpc.call('/almanac-calendar', 'list', {})
      if (res.ok === true) {
        const value = res.value as { events?: unknown } | undefined
        const events = Array.isArray(value?.events) ? value.events as CalendarEvent[] : []
        // 15s 轮询会反复调用：内容没变就不 emit，避免面板每 15s 无意义重渲染
        const unchanged = state.available && state.loaded && state.error === null
          && JSON.stringify(events) === JSON.stringify(state.events)
        if (!unchanged) update({ available: true, loaded: true, events, error: null })
      } else {
        update({ available: true, loaded: true, error: res.error?.message ?? '读取日程失败' })
      }
    } catch (error) {
      update({ available: true, loaded: true, error: error instanceof Error ? error.message : String(error) })
    }
  }

  async function add(input: CalendarEventInput): Promise<string | null> {
    const rpc = calendarRpc()
    if (rpc === null) return '当前宿主版本不支持本地日程'
    try {
      const res = await rpc.call('/almanac-calendar', 'add', input)
      if (res.ok === true) {
        await refresh()
        // 新建后立刻检查一次：若时间就是当前时刻，不必等下一轮 15s 轮询
        pollCalendarReminders()
        return null
      }
      return res.error?.message ?? '保存日程失败'
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  async function updateEvent(id: string, patch: CalendarEventPatch): Promise<string | null> {
    const rpc = calendarRpc()
    if (rpc === null) return '当前宿主版本不支持本地日程'
    try {
      const res = await rpc.call('/almanac-calendar', 'update', { id, patch })
      if (res.ok === true) {
        await refresh()
        pollCalendarReminders()
        return null
      }
      return res.error?.message ?? '保存日程失败'
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  async function remove(id: string): Promise<string | null> {
    const rpc = calendarRpc()
    if (rpc === null) return '当前宿主版本不支持本地日程'
    try {
      const res = await rpc.call('/almanac-calendar', 'remove', { id })
      if (res.ok === true) { await refresh(); return null }
      return res.error?.message ?? '删除日程失败'
    } catch (error) {
      return error instanceof Error ? error.message : String(error)
    }
  }

  return {
    getSnapshot(): CalendarSnapshot { return state },
    subscribe(listener: () => void): () => void { listeners.add(listener); return () => { listeners.delete(listener) } },
    refresh,
    add,
    update: updateEvent,
    remove,
  }
})()

/**
 * 「我的黄历」档案 store（0.32.0）：档案存服务端 `$DSH_HOME/almanac-profile.json`
 * （通过宿主通用 RPC 通道 `/almanac-profile` 读写），与对话里的 my_almanac 工具共用一份；
 * 干支/十神关系计算在客户端本地同步完成（personalDayInsight），切日期零延迟。
 */
interface MyProfileSnapshot {
  available: boolean
  loaded: boolean
  saving: boolean
  profile: MyProfile
  error: string | null
}

const myProfileStore = (() => {
  let state: MyProfileSnapshot = { available: false, loaded: false, saving: false, profile: { relatives: [] }, error: null }
  const listeners = new Set<() => void>()
  function emit(): void { listeners.forEach(listener => listener()) }
  function update(next: Partial<MyProfileSnapshot>): void { state = { ...state, ...next }; emit() }

  /**
   * 把 RPC 传输层报错翻译成可操作的中文提示。
   * 常见场景：桌面端宿主进程仍是旧版服务端（client.js 热更新后新界面已出现，
   * 但 /almanac-profile 路由要服务端重启才注册）→ 宿主返回 HTTP 405 / transport failure。
   */
  function profileRpcError(raw: string): string {
    if (/HTTP\s*405|\b405\b|transport failure/i.test(raw)) {
      return '服务端尚未加载新版接口（HTTP 405）：请完全退出 DeepSeek Harness（含托盘）后重新启动'
    }
    return raw
  }

  async function refresh(): Promise<void> {
    const rpc = calendarRpc()
    if (rpc === null) {
      update({ available: false, loaded: true })
      return
    }
    try {
      const res = await rpc.call('/almanac-profile', 'get', {})
      if (res.ok === true) {
        const value = res.value as { profile?: MyProfile } | undefined
        const profile = value?.profile ?? { relatives: [] }
        if (!state.loaded || state.profile !== profile) {
          update({ available: true, loaded: true, profile, error: null })
        } else {
          update({ available: true, loaded: true, error: null })
        }
      } else {
        update({ available: true, loaded: true, error: profileRpcError(res.error?.message ?? '读取我的档案失败') })
      }
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error)
      const message = profileRpcError(raw)
      // 旧宿主未注册 /almanac-profile：标记为不可用（页面提示不可保存），并给出重启指引
      update({ available: !/HTTP\s*405|\b405\b|transport failure/i.test(raw), loaded: true, error: message })
    }
  }

  /** 保存完整档案；成功返回 null，失败返回中文错误原因。 */
  async function save(input: MyProfile): Promise<string | null> {
    const rpc = calendarRpc()
    if (rpc === null) return '当前宿主版本不支持档案同步（缺少 RPC 服务）'
    update({ saving: true })
    try {
      const res = await rpc.call('/almanac-profile', 'save', input)
      update({ saving: false })
      if (res.ok === true) {
        const value = res.value as { profile?: MyProfile } | undefined
        if (value?.profile !== undefined) update({ profile: value.profile, available: true, loaded: true, error: null })
        return null
      }
      return profileRpcError(res.error?.message ?? '保存档案失败')
    } catch (error) {
      update({ saving: false })
      return profileRpcError(error instanceof Error ? error.message : String(error))
    }
  }

  return {
    getSnapshot(): MyProfileSnapshot { return state },
    subscribe(listener: () => void): () => void { listeners.add(listener); return () => { listeners.delete(listener) } },
    refresh,
    save,
  }
})()

/** 应用内提醒横幅（系统通知不可用/被拒时的兜底，不落盘）。 */
const reminderBannerStore = (() => {
  let message: string | null = null
  const listeners = new Set<() => void>()
  return {
    getSnapshot(): string | null { return message },
    subscribe(listener: () => void): () => void { listeners.add(listener); return () => { listeners.delete(listener) } },
    show(text: string): void { message = text; listeners.forEach(listener => listener()) },
    clear(): void { message = null; listeners.forEach(listener => listener()) },
  }
})()

const NOTIFIED_KEY = 'dsh-almanac-calendar-notified'
const LAST_CHECK_KEY = 'dsh-almanac-calendar-lastcheck'

function readLastCheck(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_CHECK_KEY)
    if (raw === null) return null
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? value : null
  } catch { return null }
}

function writeLastCheck(ms: number): void {
  try { window.localStorage.setItem(LAST_CHECK_KEY, String(ms)) } catch { /* 忽略 */ }
}

function readNotified(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(NOTIFIED_KEY)
    if (raw === null) return {}
    const parsed = JSON.parse(raw) as unknown
    return typeof parsed === 'object' && parsed !== null ? parsed as Record<string, boolean> : {}
  } catch { return {} }
}

function writeNotified(map: Record<string, boolean>): void {
  try { window.localStorage.setItem(NOTIFIED_KEY, JSON.stringify(map)) } catch { /* 忽略 */ }
}

/**
 * 到点提醒：卡片内横幅必定显示；系统通知由 options.system 控制。
 * - 服务端后台调度器可用时（0.30.0）：系统通知由宿主进程弹，页面只显示横幅；
 * - 旧宿主 / RPC 不可用时（本地兜底）：页面同时尝试浏览器 Notification。
 */
function showReminder(text: string, options?: { system?: boolean }): void {
  // 1) 横幅保底：默认在卡片被收起/隐藏时自动展开确保用户看得到；
  //    用户可在日程页关闭「提醒自动展开」偏好（reminderAutoExpand），关闭后只记录横幅不改显隐。
  try {
    if (uiStore.getSnapshot().reminderAutoExpand !== false) {
      uiStore.set({ hidden: false, minimized: false }, { persist: true })
    }
  } catch { /* 忽略 */ }
  reminderBannerStore.show(text)
  if (options?.system === false) return
  // 2) 再尝试系统通知（已授权直接弹；未请求则询问一次）
  try {
    if (typeof Notification === 'undefined') return
    const deliver = (): void => {
      try { new Notification('黄历日程', { body: text }) } catch { /* 系统通知失败不影响横幅 */ }
    }
    if (Notification.permission === 'granted') { deliver(); return }
    if (Notification.permission === 'default') {
      void Notification.requestPermission().then(result => {
        if (result === 'granted') deliver()
      }).catch(() => { /* 忽略：横幅已显示 */ })
    }
  } catch { /* 忽略：横幅已显示 */ }
}

/** 服务端后台调度器可用时置 true：系统通知由宿主进程负责，页面只显示卡片横幅。 */
let serverRemindersAvailable = false

/**
 * 取服务端 pending 提醒并确认（0.30.0）。
 * 返回是否由服务端接管：true = 服务端调度器在跑（跨天/窗口关闭到托盘后仍会提醒）；
 * false = 旧宿主 / RPC 不可用，退回本地检查。
 */
async function pollServerReminders(): Promise<boolean> {
  const rpc = calendarRpc()
  if (rpc === null) return false
  try {
    const res = await rpc.call('/almanac-calendar', 'reminders-pending', {})
    if (!res.ok) return false
    serverRemindersAvailable = true
    const raw = (res.value as { reminders?: unknown } | undefined)?.reminders
    const reminders = (Array.isArray(raw) ? raw : [])
      .filter((item): item is { id: string; at?: string; text: string } =>
        item !== null && typeof item === 'object'
        && typeof (item as { id?: unknown }).id === 'string'
        && typeof (item as { text?: unknown }).text === 'string')
      .map(item => ({ id: item.id, at: typeof item.at === 'string' ? item.at : '', text: item.text }))
    if (reminders.length > 0) {
      for (const item of reminders) {
        const age = item.at === '' ? 0 : Date.now() - Date.parse(item.at)
        const prefix = Number.isFinite(age) && age > 10 * 60 * 1000 ? '补看 · ' : ''
        showReminder(`${prefix}${item.text}`, { system: false })
      }
      await rpc.call('/almanac-calendar', 'reminders-ack', { ids: reminders.map(item => item.id) })
    }
    return true
  } catch {
    return false
  }
}

/** 优先走服务端 pending 队列；服务端不可用时退回本地兜底检查。 */
function pollCalendarReminders(): void {
  void pollServerReminders().then(handled => {
    if (!handled) checkCalendarReminders()
  })
}

/** 本地兜底检查（旧宿主 / 无 RPC 时使用；应用页面运行时生效）。 */
function checkCalendarReminders(): void {
  if (serverRemindersAvailable) return
  const snapshot = calendarStore.getSnapshot()
  const nowMs = Date.now()
  const sinceMs = computeSinceMs(nowMs, readLastCheck())
  if (snapshot.available && snapshot.events.length > 0) {
    const notified = readNotified()
    const { fires, notified: nextNotified } = collectDueReminders(snapshot.events, { sinceMs, nowMs, notified })
    if (fires.length > 0) {
      for (const fire of fires) showReminder(fire.text)
      writeNotified(trimNotified(nextNotified))
    }
  }
  writeLastCheck(nowMs)
}

// —— 会话界面活跃标记（todo-plus 模式：dock 桥卸载 = 离开会话视图，浮窗隐藏） ——

let conversationActive = false

function setConversationActive(active: boolean): void {
  if (conversationActive === active) return
  conversationActive = active
  // 活跃标记不属于任何 store，借 uiStore 的订阅广播一次重渲染。
  uiStore.set({}, { persist: false })
}

// —— inline styles（材质走宿主 token，亮暗主题自动跟随） ——

// Electron 的窗口拖拽区（Windows 标题栏顶部 40px、macOS 拖拽行）按几何叠加，
// 不看 z-index：面板若被拖到窗口顶部，落在拖拽区内的部分会吞掉鼠标事件（按钮和
// 整行点击全失效）。csstype 没有 -webkit-app-region，这里绕过类型声明；只标在
// 面板本体（而非铺满视口的 host）上，避免把整条标题栏的窗口拖动也一起禁掉。
const NO_DRAG = { WebkitAppRegion: 'no-drag' } as unknown as CSSProperties

const panelBaseStyle: CSSProperties = {
  ...NO_DRAG,
  pointerEvents: 'auto',
  background: 'var(--dsw-menu-surface-fill, rgba(67, 69, 74, 0.45))',
  backdropFilter: 'blur(40px) saturate(1.5)',
  WebkitBackdropFilter: 'blur(40px) saturate(1.5)',
  boxShadow: '0 0 0 0.5px var(--dsw-alias-border-l3, rgba(255,255,255,0.16)), 0 3px 8px rgba(0,0,0,0.04), 0 0 20px rgba(0,0,0,0.05)',
  borderRadius: 'var(--dsw-radius-lg, 16px)',
  color: 'var(--dsw-alias-label-primary, #e6e6e6)',
  overflow: 'hidden',
}

const headerBarStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '7px 10px 7px 12px',
  cursor: 'move',
  userSelect: 'none',
  touchAction: 'none',
  // 0.23.0：压在背景装饰层（zIndex 0）之上
  position: 'relative',
  zIndex: 1,
}

const titleStyle: CSSProperties = {
  fontSize: 12,
  fontWeight: 600,
  color: 'var(--dsw-alias-label-primary, #e6e6e6)',
  whiteSpace: 'nowrap',
  overflow: 'hidden',
}

/**
 * 黄历图标（0.35.0 引入，0.36.0 改朱文印，0.36.1 起改为自绘太极阴阳鱼）：
 * 自绘内联 SVG，无第三方素材/许可义务。
 *
 * 造型：24×24 视口，朱红/米白双鱼 + 两个鱼眼（红 = palette.seal / paper.red，
 * 米白 = #f6ecd7），随明暗主题自动换印色。
 * 为何用太极：无字体依赖（不依赖系统安装隶书/楷体/宋体，跨平台字形一致），
 * 是通用的玄学/民俗符号，16px 下外圆与双鱼轮廓仍清晰。
 */
function AlmanacGlyph({ size = 15, color, fill = '#f6ecd7' }: { size?: number; color: string; fill?: string }): ReactElement {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      style={{ display: 'inline-block', verticalAlign: '-2.5px', flexShrink: 0 }}
    >
      {/* 外圆朱红底 */}
      <circle cx="12" cy="12" r="9.4" fill={color} />
      {/* 米白鱼：右半圆 + 上小半圆（S 曲线），形成阴阳双鱼 */}
      <path d="M12 2.6a9.4 9.4 0 0 1 0 18.8a4.7 4.7 0 0 1 0-9.4a4.7 4.7 0 0 0 0-9.4z" fill={fill} />
      {/* 鱼眼与所在鱼身反色：上眼米白（落在朱红鱼身）、下眼朱红（落在米白鱼身） */}
      <circle cx="12" cy="7.3" r="1.5" fill={fill} />
      <circle cx="12" cy="16.7" r="1.5" fill={color} />
    </svg>
  )
}

const iconBtnStyle: CSSProperties = {
  flexShrink: 0,
  border: 'none',
  background: 'transparent',
  color: 'var(--dsw-alias-label-secondary, #9a9a92)',
  cursor: 'pointer',
  fontSize: 12,
  // 视觉大小不变，可点击热区扩到约 28×28（原 12×20 太小、容易点不准）：
  // padding 撑开 border box，负 margin 抵消占位，标题栏布局与高度零变化。
  padding: '8px 8px',
  margin: '-8px -4px',
  lineHeight: 1,
}

const bodyStyle: CSSProperties = {
  padding: '2px 14px 10px',
  fontSize: 12,
  lineHeight: 1.65,
}

const rowLabelStyle: CSSProperties = { flexShrink: 0, color: 'var(--dsw-alias-label-secondary, #9a9a92)', marginRight: 6 }

// —— 主题相关配色（0.4.1） ——

// 宿主没有 success/danger/warning 语义 token（ui-theme 只有 label/border/bg/button
// 等别名），暗色调 fallback 直接怼在浅色底上会发灰。这里按宿主的明暗主题属性
// （body[data-ds-dark-theme]，缺省浅色）取两套色板：浅色走"签文纸面"（米白纸底、
// 朱红印章字、深色宜忌墨），深色维持暗面底、提亮朱红。

/** 宿主是否处于深色主题（缺省浅色）。 */
function isDarkTheme(): boolean {
  try {
    return document.body.hasAttribute('data-ds-dark-theme')
  } catch {
    return false
  }
}

interface Palette {
  /** 宜色 */
  yi: string
  /** 忌色 */
  ji: string
  /** § 印记色（朱红） */
  seal: string
  /** 翻开面底色 */
  revealBg: string
  /** 翻开面描边 */
  revealBorder: string
  /** 翻开面正文墨色 */
  ink: string
  /** 里程碑彩蛋 / 星色 */
  gold: string
}

function paletteFor(dark: boolean): Palette {
  // 0.13.0 纸本主题：色板直接取自 PAPER_LIGHT / PAPER_DARK，和占卜视图的
  // 墨 / 朱红 / 旧金 / 墨绿同一套值，黄历卡片与占卜面板并排时不会两套红。
  return dark
    ? {
        yi: PAPER_DARK.green,
        ji: PAPER_DARK.red,
        seal: PAPER_DARK.red,
        // 翻开面（运势签）比夜纸底再暗一档，形成"压在纸下"的层次
        revealBg: '#191611',
        revealBorder: 'rgba(220, 205, 165, 0.24)',
        ink: PAPER_DARK.ink2,
        gold: PAPER_DARK.gold,
      }
    : {
        yi: PAPER_LIGHT.green,
        ji: PAPER_LIGHT.red,
        seal: PAPER_LIGHT.red,
        // 翻开面比宣纸底再深一档（米黄），与卡片底区分但不抢眼
        revealBg: '#f1e7d0',
        revealBorder: 'rgba(120, 95, 40, 0.30)',
        ink: PAPER_LIGHT.ink2,
        gold: PAPER_LIGHT.gold,
      }
}

const gripStyle: CSSProperties = {
  position: 'absolute',
  right: 0,
  bottom: 0,
  width: 18,
  height: 18,
  cursor: 'nwse-resize',
  touchAction: 'none',
  zIndex: 2,
}

/** 宜/忌列表压缩成前 n 项 + "等"。 */
function shortList(items: readonly string[], max: number): string {
  const valid = items.filter(item => item !== '无' && item !== '馀事勿取' && item !== '诸事不宜')
  if (valid.length === 0) return '无'
  if (valid[0] === '诸事不宜') return valid[0]
  const head = valid.slice(0, max).join(' ')
  return valid.length > max ? `${head} 等` : head
}

/** 吉时串：天神吉的时辰，如 "寅(03:00) 巳(09:00)"。 */
function luckyHoursText(almanac: AlmanacDay): string {
  const lucky = almanac.times.filter(slot => slot.tianShenLuck === '吉')
  return lucky.map(slot => `${slot.name}(${slot.start})`).join(' ') || '无'
}

/** 节假日已收录年份（模块级缓存；数据是构建期常量，不会在运行中变化）。 */
const HOLIDAY_YEARS = announcedYears()

/**
 * 节假日数据覆盖提示（0.5.2）。
 *
 * 只在查看年份超出已收录范围时返回文案，平时返回 null 不占一行——目的是让用户
 * 在春节/国庆查不到法定状态时知道是"数据没收录"，而不是以为插件坏了。
 */
function holidayCoverageHint(date: string): string | null {
  if (HOLIDAY_YEARS.length === 0) return null
  const min = HOLIDAY_YEARS[0]
  const max = HOLIDAY_YEARS[HOLIDAY_YEARS.length - 1]
  const year = Number(date.slice(0, 4))
  if (!Number.isFinite(year) || (year >= min && year <= max)) return null
  return `节假日数据覆盖 ${min}–${max}，${year} 年安排未收录`
}

/**
 * 距下一节气的天数（0.5.0）。
 *
 * nextJieQi 由 lunar-core 在 buildAlmanac 里算好（名称 + 日期），这里只做日期差；
 * 出现异常（理论上不会）时返回 null，让调用方整段不渲染，绝不让卡片抛错。
 * 三天以内视为"临近"，交给 UI 用强调色提示。
 */
function jieQiCountdown(almanac: AlmanacDay): { days: number; text: string; imminent: boolean } | null {
  try {
    const days = daysBetween(almanac.date, almanac.nextJieQi.date)
    if (!Number.isFinite(days) || days < 0) return null
    return {
      days,
      text: days === 0 ? `${almanac.nextJieQi.name}·今日` : `距${almanac.nextJieQi.name} ${days}天`,
      imminent: days <= 3,
    }
  } catch {
    return null
  }
}

/** 开发者视角开关的胶囊样式（与打卡区 chip 同一形制）。 */
const devChipStyle: CSSProperties = {
  border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
  background: 'transparent',
  color: 'var(--dsw-alias-label-secondary, #9a9a92)',
  borderRadius: 'var(--dsw-radius-sm, 8px)',
  padding: '0 8px',
  fontSize: 11,
  cursor: 'pointer',
  lineHeight: 1.7,
}

/** 卡片正文（展开态）。 */
// —— 发给模型解读（0.25.0）：宿主输入框桥 + 最近一次占卜摘要 ——
//
// 宿主在 conversation.input.right 槽位给组件传 inputActions（或 actions.input），
// 带 setDraft / submit；拿到后即可把盘面摘要写进对话输入框并发送。
// 与 dsh-metaphysics 的「命理问」同一套宿主接口，零网络、零额外权限。

interface ComposerActions {
  setDraft(text: string): void
  submit(): void
}

let composerActions: ComposerActions | null = null

// —— 对话座位开关（0.26.0）：on 显示「占卜问」chip；quiet 不显示但仍可直发；off 不占槽位 ——
type SeatsMode = 'on' | 'quiet' | 'off'
const SEATS_KEY = 'dsh-almanac-conversation-seats'

function parseSeatsMode(raw: string | null): SeatsMode {
  const text = (raw ?? '').trim().toLowerCase()
  if (['off', 'false', '0', 'no', 'none', 'hidden'].includes(text)) return 'off'
  if (['quiet', 'silent', 'nobutton', 'no-button', 'buttonless'].includes(text)) return 'quiet'
  return 'on'
}
function readSeatsMode(): SeatsMode {
  try { return parseSeatsMode(window.localStorage.getItem(SEATS_KEY)) } catch { return 'on' }
}
let seatsMode: SeatsMode = readSeatsMode()
const seatsListeners = new Set<() => void>()
const seatsStore = {
  subscribe(listener: () => void): () => void {
    seatsListeners.add(listener)
    return () => { seatsListeners.delete(listener) }
  },
  getSnapshot(): SeatsMode { return seatsMode },
}
let askSlotDispose: (() => void) | null = null

/** 注册输入框右侧槽位（幂等）；宿主无此槽位时静默失败，面板按钮会退化为复制。 */
function ensureAskSlot(): void {
  if (askSlotDispose !== null || clientCtx === null) return
  const ctx = clientCtx
  try {
    ctx.slots.inject('conversation.input.right', () => {
      if (askSlotDispose !== null) return
      try {
        askSlotDispose = ctx.slots.register({ name: 'conversation.input.right', id: 'almanac-ask-chip', order: 42 }, AskChip)
      } catch (error) {
        ctx.logger.warn('[dsh-almanac] conversation.input.right register failed:', error)
      }
    })
  } catch (error) {
    ctx.logger.warn('[dsh-almanac] conversation.input.right slot unavailable:', error)
  }
}

/** 释放输入框槽位（off 档用：不占位置、清掉已捕获的 actions）。 */
function releaseAskSlot(): void {
  if (askSlotDispose !== null) {
    try { askSlotDispose() } catch { /* 释放失败不影响其它功能 */ }
    askSlotDispose = null
  }
  composerActions = null
}

function setSeatsMode(mode: SeatsMode): void {
  if (mode === seatsMode) return
  seatsMode = mode
  try { window.localStorage.setItem(SEATS_KEY, mode) } catch { /* 隐私模式等：仅本次生效 */ }
  for (const listener of seatsListeners) listener()
  if (mode === 'off') releaseAskSlot()
  else ensureAskSlot()
}

/** 从槽位组件 props 里取输入框 actions（兼容 inputActions 与 actions.input 两种形态）。 */
function readComposerActions(props: unknown): ComposerActions | null {
  if (props === null || typeof props !== 'object') return null
  const p = props as { inputActions?: unknown; actions?: { input?: unknown } }
  for (const candidate of [p.inputActions, p.actions?.input]) {
    if (candidate !== null && typeof candidate === 'object') {
      const c = candidate as Partial<ComposerActions>
      if (typeof c.setDraft === 'function' && typeof c.submit === 'function') return c as ComposerActions
    }
  }
  return null
}

/** 把文本写进对话输入框并发送；输入框桥未就绪时返回 false（由调用方兜底复制）。 */
function askModel(prompt: string): boolean {
  if (composerActions === null) return false
  try {
    composerActions.setDraft(prompt)
    composerActions.submit()
    return true
  } catch {
    return false
  }
}

/** 最近一次占卜结果对应的提问文本（供输入框旁的「占卜问」按钮使用）。 */
let lastAskPrompt: string | null = null
const lastAskListeners = new Set<() => void>()
function setLastAskPrompt(prompt: string): void {
  if (lastAskPrompt === prompt) return
  lastAskPrompt = prompt
  for (const listener of lastAskListeners) listener()
}
const lastAskStore = {
  subscribe(listener: () => void): () => void {
    lastAskListeners.add(listener)
    return () => { lastAskListeners.delete(listener) }
  },
  getSnapshot(): string | null { return lastAskPrompt },
}

/** 输入框右侧的「占卜问」chip：把最近一次卦/盘/签的摘要发进对话窗。 */
function AskChip(props: unknown): ReactElement | null {
  const actions = readComposerActions(props)
  useEffect(() => {
    if (actions !== null) composerActions = actions
    return () => { if (composerActions === actions) composerActions = null }
  }, [actions])
  const prompt = useSyncExternalStore(lastAskStore.subscribe, lastAskStore.getSnapshot)
  const mode = useSyncExternalStore(seatsStore.subscribe, seatsStore.getSnapshot)
  const [sent, setSent] = useState(false)
  // quiet / off 档不画按钮（off 时槽位本应已释放，这里再兜一层）
  if (mode !== 'on') return null
  const active = actions ?? composerActions
  const hasPrompt = prompt !== null
  return (
    <button
      type="button"
      title={!hasPrompt
        ? '先在占卜面板起一卦 / 排一盘，再来问模型'
        : active !== null
          ? '把上一张卦/盘/签的摘要发进对话窗'
          : '输入框接口尚未就绪'}
      disabled={!hasPrompt || active === null}
      onClick={() => {
        if (prompt !== null && askModel(prompt)) {
          setSent(true)
          window.setTimeout(() => setSent(false), 1600)
        }
      }}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '4px 9px', fontSize: 12, lineHeight: 1.4, whiteSpace: 'nowrap',
        borderRadius: 'var(--dsw-radius-sm, 8px)',
        border: '1px solid color-mix(in srgb, var(--dsh-almanac-paper-gold, #b08d3f) 55%, transparent)',
        background: 'color-mix(in srgb, var(--dsh-almanac-paper-gold, #b08d3f) 12%, transparent)',
        color: 'var(--dsw-alias-label-primary, #1f2328)',
        cursor: hasPrompt && active !== null ? 'pointer' : 'default',
        opacity: hasPrompt && active !== null ? 1 : 0.55,
      }}
    >{sent ? '已发送 ✓' : '占卜问'}</button>
  )
}

/** 盘面结果区的「发给模型解读」按钮：有输入框桥就直发，否则复制到剪贴板兜底。 */
function AskModelButton({ prompt, label: customLabel }: { prompt: string; label?: string }): ReactElement {
  const [state, setState] = useState<'idle' | 'sent' | 'copied' | 'failed'>('idle')
  const label = state === 'sent'
    ? '已发送 ✓'
    : state === 'copied'
      ? '已复制，粘贴到对话框'
      : state === 'failed'
        ? '发送失败'
        : (customLabel ?? '发给模型解读')
  return (
    <button
      type="button"
      title={customLabel !== undefined ? '把结果摘要连同「陪伴优先」的要求发进对话窗' : '把这份结果摘要发进对话窗，让模型来解读'}
      onClick={() => {
        if (askModel(prompt)) {
          setState('sent')
          window.setTimeout(() => setState('idle'), 1800)
          return
        }
        if (navigator.clipboard !== undefined) {
          navigator.clipboard.writeText(prompt).then(() => {
            setState('copied')
            window.setTimeout(() => setState('idle'), 2200)
          }).catch(() => setState('failed'))
        } else {
          setState('failed')
        }
      }}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '3px 10px', fontSize: 12, lineHeight: 1.5,
        borderRadius: 'var(--dsw-radius-sm, 8px)',
        border: '1px solid color-mix(in srgb, #b08d3f 55%, transparent)',
        background: 'color-mix(in srgb, #b08d3f 10%, transparent)',
        color: 'var(--dsw-alias-label-primary, #1f2328)',
        cursor: 'pointer',
      }}
    >{label}</button>
  )
}

// —— 情感陪伴（0.43.0 候选）：近期问卜记录 + 「一事不三占」温柔回看 + 三层陪伴卡 ——

const RECENT_INQUIRY_KEY = 'dsh-almanac-recent-inquiries-v1'

let recentInquiryList: RecentInquiry[] = (() => {
  try { return parseRecentInquiries(window.localStorage.getItem(RECENT_INQUIRY_KEY)) } catch { return [] }
})()
const recentInquiryListeners = new Set<() => void>()

/** 本机近期问卜摘要 store（含随机摇卦/抽签，补齐「最近排过」只记可回放输入的盲区；只存本机 localStorage）。 */
const recentInquiryStore = {
  subscribe(listener: () => void): () => void {
    recentInquiryListeners.add(listener)
    return () => { recentInquiryListeners.delete(listener) }
  },
  getSnapshot(): RecentInquiry[] { return recentInquiryList },
  record(entry: Omit<RecentInquiry, 'at'>): void {
    recentInquiryList = addRecentInquiry(recentInquiryList, { ...entry, at: new Date().toISOString() })
    try { window.localStorage.setItem(RECENT_INQUIRY_KEY, JSON.stringify(recentInquiryList)) } catch { /* 配额满时仅本次会话 */ }
    for (const listener of recentInquiryListeners) listener()
  },
}

/** 把 Date ISO 串格式成本地 MM-DD HH:mm 供回看卡片展示。 */
function fmtInquiryTime(iso: string): string {
  const d = new Date(iso)
  if (!Number.isFinite(d.getTime())) return iso
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * 「一事不三占」温柔回看 hook：包在四个面板主起卦按钮上（Example / 最近排过 / 卦例库重排不经过它，避免误伤演示与主动复盘）。
 * 返回 guard 函数（命中近 72h 同问时先弹温和卡片，不直接执行 run）与 modal 元素（挂在 Panel 根 div 内末尾即可）。
 */
function useRepeatInquiryGuard(): { guard: (question: string, direction: string, run: () => void) => void; modal: ReactNode } {
  const [pending, setPending] = useState<{
    question: string
    direction: string
    match: { latest: RecentInquiry; countInWindow: number }
    run: () => void
  } | null>(null)

  // Escape 关闭弹层（仅打开时挂监听，关闭即移除）
  useEffect(() => {
    if (pending === null) return
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') setPending(null) }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [pending])

  const guard = (question: string, direction: string, run: () => void): void => {
    const match = findRepeatInquiry(recentInquiryStore.getSnapshot(), question, Date.now())
    if (match === null) {
      run()
      return
    }
    setPending({ question, direction, match, run })
  }

  const modal = pending === null ? null : (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="同一件事最近已经问过一次"
      style={{
        position: 'fixed', inset: 0, zIndex: 200000, padding: 16, boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.32)',
      }}
      onClick={() => setPending(null)}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: 420, maxWidth: '100%', boxSizing: 'border-box', padding: '18px 20px',
          borderRadius: 12, border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.3))',
          background: 'var(--dsw-alias-bg-layer-1, #fff)', color: 'var(--dsw-alias-label-primary, #1f2328)',
          boxShadow: '0 12px 36px rgba(0,0,0,0.18)', fontSize: 12, lineHeight: 1.7,
        }}
      >
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 8 }}>同一件事，不久前刚问过一次</div>
        <div style={{ color: 'var(--dsw-alias-label-secondary, #6b7280)', marginBottom: 10 }}>
          {fmtInquiryTime(pending.match.latest.at)} · 用{INQUIRY_KIND_LABELS[pending.match.latest.kind]}问过「{pending.match.latest.question}」
          {pending.match.countInWindow > 1 ? `（近 72 小时已问过 ${pending.match.countInWindow} 次）` : ''}，当时是：
        </div>
        <div style={{
          padding: '10px 12px', borderRadius: 8, marginBottom: 12,
          background: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 7%, transparent)',
          borderLeft: '3px solid var(--dsw-alias-brand-primary, #4f6ef7)',
        }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>{pending.match.latest.label}</div>
          {pending.match.latest.summary !== '' && (
            <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-secondary, #6b7280)', whiteSpace: 'pre-wrap' }}>{pending.match.latest.summary}</div>
          )}
        </div>
        <div style={{ color: 'var(--dsw-alias-label-secondary, #6b7280)', marginBottom: 16 }}>
          同一件事反复问，常常不是上一次没说清，而是心里那口气还没松下来。《周易·蒙》说「初筮告，再三渎，渎则不告」，也是在提醒人先安顿心神。先不急着再求，也没关系。
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => setPending(null)}
            style={{
              padding: '6px 12px', fontSize: 12, borderRadius: 8, cursor: 'pointer',
              border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))', background: 'transparent', color: 'inherit',
            }}
          >先歇一歇，不再摇了</button>
          <button
            type="button"
            onClick={() => { const run = pending.run; setPending(null); run() }}
            style={{
              padding: '6px 12px', fontSize: 12, borderRadius: 8, cursor: 'pointer',
              border: '1px solid var(--dsw-alias-brand-primary, #4f6ef7)',
              background: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 12%, transparent)', color: 'inherit',
            }}
          >我明白，仍想再求这一次</button>
        </div>
      </div>
    </div>
  )

  return { guard, modal }
}

/** 三层陪伴卡：① 接住心情（可选填一句） → ② 古人原文（不改写） → ③ 自我梳理提问与小行动 + 「陪我聊聊」。 */
function CompanionSection(props: {
  kind: InquiryKind
  question?: string
  direction?: string
  traditionalLines: string[]
  basePrompt: string
}): ReactElement {
  const [feeling, setFeeling] = useState('')
  const g = companionGuidance({
    kind: props.kind,
    ...(props.question !== undefined ? { question: props.question } : {}),
    ...(props.direction !== undefined ? { direction: props.direction } : {}),
    traditionalLines: props.traditionalLines,
  })
  const companionPrompt = companionPromptOf(props.basePrompt, feeling)
  const label: CSSProperties = { fontSize: 11, fontWeight: 600, color: 'var(--dsw-alias-label-secondary, #6b7280)', marginBottom: 4 }
  return (
    <div style={{
      marginTop: 14, padding: '12px 14px', borderRadius: 10,
      border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
      background: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 4%, transparent)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
        <div style={{ fontSize: 12, fontWeight: 600 }}>陪你看看 · 先接住人，再看卦象</div>
        <AskModelButton prompt={companionPrompt} label="陪我聊聊" />
      </div>

      <div style={label}>① 此刻的你</div>
      <div style={{ fontSize: 12, lineHeight: 1.75, marginBottom: 6 }}>{g.opening}</div>
      <input
        value={feeling}
        onChange={e => setFeeling(e.target.value)}
        placeholder="愿意的话写一句此刻的心情（选填；点「陪我聊聊」时才随这段发给模型）"
        aria-label="此刻的心情"
        style={{
          width: '100%', boxSizing: 'border-box', padding: '6px 8px', fontSize: 11, marginBottom: 10,
          borderRadius: 6, border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
          background: 'transparent', color: 'inherit',
        }}
      />

      <div style={label}>② 古人怎么写（原句，不改写）</div>
      <div style={{ padding: '6px 10px', borderLeft: '2px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.35))', marginBottom: 10 }}>
        {g.traditionalLines.map((line, i) => (
          <div key={i} style={{ fontSize: 12, lineHeight: 1.85 }}>{line}</div>
        ))}
      </div>

      <div style={label}>③ 把答案还给你：两个问题和一件小事</div>
      {g.questions.map((q, i) => (
        <div key={i} style={{ fontSize: 12, lineHeight: 1.75, marginBottom: 2 }}>· {q}</div>
      ))}
      <div style={{ fontSize: 12, lineHeight: 1.75, marginTop: 6 }}><strong>今天能做的一件小事：</strong>{g.smallStep}</div>
      <div style={{ fontSize: 10, color: 'var(--dsw-alias-label-tertiary, #9ca3af)', marginTop: 8 }}>{g.note}</div>
    </div>
  )
}

/**
 * 流派参考卡片（0.43.0）：常显传统倾向摘要与应期候选，折叠区放取用明细、逐爻标记与原文依据。
 * 数据来自纯函数模块（六爻：《增删卜易》；梅花：《体用总诀》），卡片只负责展示，不做任何计算。
 */
function SchoolReadingCard(props: {
  school: string
  summary: string[]
  details: string[]
  candidates: string[]
  basis: string[]
  disclaimer: string
}): ReactElement {
  const [open, setOpen] = useState(false)
  return (
    <div style={{
      marginTop: 14, padding: '12px 14px', borderRadius: 10,
      border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
      background: 'color-mix(in srgb, var(--dsw-alias-state-warn-label, #b45309) 4%, transparent)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 600 }}>流派参考 · {props.school}</span>
        <span style={{ fontSize: 10, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>传统读法，民俗参考，非预测</span>
      </div>
      {props.summary.map((line, i) => (
        <div key={i} style={{ fontSize: 12, lineHeight: 1.75 }}>{line}</div>
      ))}
      {props.candidates.length > 0 && (
        <div style={{ fontSize: 11, lineHeight: 1.7, marginTop: 6, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
          应期候选（规则日期，非预测）：{props.candidates.join('；')}
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        style={{
          marginTop: 8, padding: 0, border: 'none', background: 'none', cursor: 'pointer',
          fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)',
        }}
      >{open ? '▾' : '▸'} 取用明细、逐爻标记与原文依据</button>
      {open && (
        <div style={{ marginTop: 6, fontSize: 11, lineHeight: 1.85, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
          {props.details.map((d, i) => <div key={i}>· {d}</div>)}
          <div style={{ marginTop: 6 }}>依据：{props.basis.join(' ')}</div>
        </div>
      )}
      <div style={{ marginTop: 6, fontSize: 10, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>{props.disclaimer}</div>
    </div>
  )
}

// —— 卦例库（0.28.0）：本机手动存的占卜案例（只存输入参数，不存盘面） ——

const CASES_KEY = 'dsh-almanac-cases-v1'

function readCasesFromStorage(): DivinationCase[] {
  try { return parseCases(window.localStorage.getItem(CASES_KEY)) } catch { return [] }
}

let caseList: DivinationCase[] = readCasesFromStorage()
let caseSyncNote = '卦例暂存于本机浏览器缓存；若服务端可用会自动落盘到本机卦例文件供模型查询。'
const caseListeners = new Set<() => void>()
let caseSyncSeq = 0

/** 本地缓存与服务端返回列表按 id 合并（同 id 取服务端版本，本地未上送的新条目保留不丢）。 */
function mergeCaseLists(remote: DivinationCase[], local: DivinationCase[]): DivinationCase[] {
  const map = new Map<string, DivinationCase>()
  for (const entry of remote) map.set(entry.id, entry)
  for (const entry of local) {
    if (!map.has(entry.id)) map.set(entry.id, entry)
  }
  return [...map.values()]
    .sort((a, b) => (Date.parse(b.at) || 0) - (Date.parse(a.at) || 0))
    .slice(0, 480)
}

const caseStore = {
  subscribe(listener: () => void): () => void {
    caseListeners.add(listener)
    return () => { caseListeners.delete(listener) }
  },
  getSnapshot(): DivinationCase[] { return caseList },
  getSyncNote(): string { return caseSyncNote },
  replace(next: DivinationCase[]): void {
    caseList = next
    try { window.localStorage.setItem(CASES_KEY, serializeCases(next)) } catch { /* 配额满/隐私模式：仅本次会话 */ }
    for (const listener of caseListeners) listener()
  },
  setSyncNote(note: string): void {
    if (caseSyncNote === note) return
    caseSyncNote = note
    for (const listener of caseListeners) listener()
  },
  add(entry: DivinationCase): void {
    caseStore.replace(addCase(caseList, entry))
    void pushCaseToServer('upsert', { entry })
  },
  setStatus(id: string, status: CaseStatus): void {
    caseStore.replace(setCaseStatus(caseList, id, status))
    void pushCaseToServer('patch', { id, status })
  },
  setNote(id: string, note: string): void {
    caseStore.replace(setCaseNote(caseList, id, note))
    void pushCaseToServer('patch', { id, note })
  },
  setTags(id: string, tags: string): void {
    caseStore.replace(setCaseTags(caseList, id, tags))
    void pushCaseToServer('patch', { id, tags })
  },
  remove(id: string): void {
    caseStore.replace(removeCase(caseList, id))
    void pushCaseToServer('remove', { id })
  },
}

/**
 * 把单次卦例变更异步同步到服务端卦例文件（/almanac-cases RPC）。
 * 本地 state 与 localStorage 已先行更新（UI 即时响应）；若 RPC 不可用则退回纯 localStorage 模式（与旧版一致）。
 * 序号 caseSyncSeq 防乱序：只应用最新一次请求的响应，避免早发晚到的旧响应覆盖刚做的新操作。
 */
async function pushCaseToServer(endpoint: string, payload: Record<string, unknown>): Promise<void> {
  const rpc = calendarRpc()
  const seq = ++caseSyncSeq
  if (rpc === null) {
    caseStore.setSyncNote('未连接服务端存储：卦例仅保存在本机浏览器 localStorage，对话中的模型暂读不到。')
    return
  }
  try {
    const res = await rpc.call('/almanac-cases', endpoint, payload)
    if (res.ok !== true || seq !== caseSyncSeq) return
    const value = res.value as { cases?: unknown } | undefined
    if (Array.isArray(value?.cases)) {
      caseStore.replace(mergeCaseLists(parseCases(JSON.stringify(value.cases)), caseList))
      caseStore.setSyncNote('已同步到本机卦例文件（almanac-cases.json）：对话中的模型可用 divination_cases 查询与统计。')
    }
  } catch {
    caseStore.setSyncNote('服务端卦例文件同步失败：本次改动已保存在本机浏览器缓存，下次打开弹层会自动重试合并。')
  }
}

/**
 * 弹层打开时与服务端做一次双向合并：首次把 localStorage 历史卦例迁入 $DSH_HOME/almanac-cases.json，
 * 同时把服务端已有条目带回本地。本地与服务端按 id 取并集，两边都不丢数据。
 */
async function syncCasesFromServer(): Promise<void> {
  const rpc = calendarRpc()
  const seq = ++caseSyncSeq
  if (rpc === null) {
    caseStore.setSyncNote('未连接服务端存储：卦例仅保存在本机浏览器 localStorage，对话中的模型暂读不到。')
    return
  }
  try {
    const res = await rpc.call('/almanac-cases', 'merge', { cases: caseList })
    if (res.ok !== true || seq !== caseSyncSeq) return
    const value = res.value as { cases?: unknown } | undefined
    if (Array.isArray(value?.cases)) {
      caseStore.replace(mergeCaseLists(parseCases(JSON.stringify(value.cases)), caseList))
      caseStore.setSyncNote('已同步到本机卦例文件（almanac-cases.json）：对话中的模型可用 divination_cases 查询与统计。')
    }
  } catch {
    caseStore.setSyncNote('服务端卦例文件暂不可达：当前显示本机浏览器缓存，改动会保留在本地。')
  }
}

let caseLibraryOpen = false
const caseLibraryListeners = new Set<() => void>()
const caseLibraryStore = {
  subscribe(listener: () => void): () => void {
    caseLibraryListeners.add(listener)
    return () => { caseLibraryListeners.delete(listener) }
  },
  getSnapshot(): boolean { return caseLibraryOpen },
}
function setCaseLibraryOpen(open: boolean): void {
  if (caseLibraryOpen === open) return
  caseLibraryOpen = open
  for (const listener of caseLibraryListeners) listener()
}

/** 卦例重排请求：卦例库点「重排」时写这里，占卜视图切到对应面板并回填参数。 */
interface ReplayRequest {
  kind: CaseKind
  params: Record<string, string>
  nonce: number
}
let replayRequest: ReplayRequest | null = null
const replayListeners = new Set<() => void>()
const replayStore = {
  subscribe(listener: () => void): () => void {
    replayListeners.add(listener)
    return () => { replayListeners.delete(listener) }
  },
  getSnapshot(): ReplayRequest | null { return replayRequest },
}
function requestReplay(kind: CaseKind, params: Record<string, string>): void {
  replayRequest = { kind, params, nonce: Date.now() + Math.random() }
  for (const listener of replayListeners) listener()
}

/** 下载文本文件（Blob + a.download）；失败返回 false，由调用方兜底复制。 */
function downloadText(filename: string, text: string, mime: string): boolean {
  try {
    const blob = new Blob([text], { type: mime })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    anchor.style.display = 'none'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => { URL.revokeObjectURL(url) }, 1000)
    return true
  } catch {
    return false
  }
}

/** 结果区的「存入卦例库」按钮：手动点才记一条（不自动收），只存输入参数。 */
function SaveCaseButton({ draft }: {
  draft: {
    kind: CaseKind
    label: string
    question: string
    direction?: string
    params: Record<string, string>
    /** 影子盘 ID（2026-12-31）：盘面确定性指纹，随条目保存 */
    boardId?: string
  }
}): ReactElement {
  const [saved, setSaved] = useState(false)
  const draftKey = JSON.stringify(draft)
  useEffect(() => { setSaved(false) }, [draftKey])
  return (
    <button
      type="button"
      title="把这次起卦的输入参数存进本机卦例库（不存盘面，可回看、标应验、导出 JSONL）"
      onClick={() => {
        const entry: DivinationCase = {
          id: makeCaseId(),
          at: new Date().toISOString(),
          kind: draft.kind,
          label: draft.label,
          question: draft.question,
          status: 'pending',
          params: draft.params,
          ...(draft.direction !== undefined && draft.direction !== '' ? { direction: draft.direction } : {}),
          ...(draft.boardId === undefined || draft.boardId === '' ? {} : { boardId: draft.boardId }),
        }
        caseStore.add(entry)
        setSaved(true)
      }}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '3px 10px', fontSize: 12, lineHeight: 1.5,
        borderRadius: 'var(--dsw-radius-sm, 8px)',
        border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
        background: 'transparent',
        color: 'var(--dsw-alias-label-primary, #1f2328)',
        cursor: 'pointer',
      }}
    >{saved ? '已存入 ✓' : '存入卦例库'}</button>
  )
}

/** 卦例库弹层：筛选状态、改应验状态/备注、删除、重排、导出 JSONL。 */
function CaseLibraryModal(): ReactElement | null {
  const open = useSyncExternalStore(caseLibraryStore.subscribe, caseLibraryStore.getSnapshot)
  const cases = useSyncExternalStore(caseStore.subscribe, caseStore.getSnapshot)
  const syncNote = useSyncExternalStore(caseStore.subscribe, caseStore.getSyncNote)
  const [filter, setFilter] = useState<CaseStatus | 'all'>('all')
  const [exported, setExported] = useState<'idle' | 'done' | 'copied' | 'failed'>('idle')
  // 2026-12-31：搜索关键词与标签筛选（标签多选为「同时包含」）
  const [query, setQuery] = useState('')
  const [tagFilter, setTagFilter] = useState<string[]>([])
  // 弹层每次打开与服务端做一次合并迁移（须在 early return 前调用 hooks）
  useEffect(() => { if (open) void syncCasesFromServer() }, [open])
  if (!open) return null

  const counts: Record<CaseStatus | 'all', number> = { all: cases.length, pending: 0, hit: 0, miss: 0, void: 0 }
  for (const entry of cases) counts[entry.status] += 1
  const visible = filterCases(cases, filter, { query, tags: tagFilter })
  const tags = allTags(cases)
  const gold = 'var(--dsh-almanac-paper-gold, #96762e)'
  const ink = 'var(--dsw-alias-label-primary, #1f2328)'
  const ink2 = 'var(--dsw-alias-label-secondary, #6b7280)'
  const ink3 = 'var(--dsw-alias-label-tertiary, #9ca3af)'
  const line = 'var(--dsw-alias-border-l1, rgba(128,128,128,0.22))'

  const exportJsonl = (): void => {
    const jsonl = casesToJsonl(visible)
    if (jsonl === '') {
      setExported('failed')
      window.setTimeout(() => setExported('idle'), 1800)
      return
    }
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    if (downloadText(`dsh-almanac-cases-${stamp}.jsonl`, jsonl, 'application/x-ndjson')) {
      setExported('done')
    } else if (navigator.clipboard !== undefined) {
      navigator.clipboard.writeText(jsonl).then(() => setExported('copied')).catch(() => setExported('failed'))
    } else {
      setExported('failed')
    }
    window.setTimeout(() => setExported('idle'), 2000)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="卦例库"
      onMouseDown={event => { if (event.target === event.currentTarget) setCaseLibraryOpen(false) }}
      style={{
        position: 'fixed', inset: 0, zIndex: 200000, padding: 16, boxSizing: 'border-box',
        background: 'rgba(0, 0, 0, 0.48)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}
    >
      <div style={{
        width: 'min(760px, 100%)', maxHeight: '84vh', display: 'flex', flexDirection: 'column',
        background: 'var(--dsh-almanac-paper-bg, #f8f2e4)',
        color: ink, fontFamily: 'inherit',
        borderRadius: 14, border: `1px solid var(--dsw-alias-border-l2, rgba(120,95,40,0.4))`,
        boxShadow: '0 14px 40px rgba(0, 0, 0, 0.35)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px 8px' }}>
          <span style={{ fontSize: 14, fontWeight: 600 }}>卦例库</span>
          <span style={{ fontSize: 11, color: ink3 }}>共 {cases.length} 条 · 当前显示 {visible.length} 条</span>
          <span style={{ flex: 1 }} />
          <button
            type="button"
            onClick={exportJsonl}
            disabled={visible.length === 0}
            title={visible.length === 0 ? '当前筛选下没有卦例可导出' : '把当前筛选结果导出为 JSONL（每行一条）'}
            style={{
              padding: '3px 10px', fontSize: 11, borderRadius: 8,
              border: `1px solid color-mix(in srgb, ${gold} 55%, transparent)`,
              background: `color-mix(in srgb, ${gold} 10%, transparent)`, color: ink,
              cursor: visible.length === 0 ? 'default' : 'pointer', opacity: visible.length === 0 ? 0.5 : 1,
            }}
          >{exported === 'done' ? '已导出 JSONL ✓' : exported === 'copied' ? '已复制 JSONL ✓' : exported === 'failed' ? '导出失败' : '导出 JSONL'}</button>
          <button
            type="button"
            onClick={() => { setCaseLibraryOpen(false) }}
            title="关闭"
            style={{ border: 'none', background: 'transparent', color: ink2, fontSize: 16, lineHeight: 1, cursor: 'pointer', padding: '2px 6px' }}
          >×</button>
        </div>
        <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', padding: '0 16px 8px' }}>
          {(['all', ...CASE_STATUSES] as const).map(value => {
            const selected = filter === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => { setFilter(value) }}
                style={{
                  padding: '3px 10px', fontSize: 11, borderRadius: 999,
                  border: `1px solid ${selected ? `color-mix(in srgb, ${gold} 55%, transparent)` : line}`,
                  background: selected ? `color-mix(in srgb, ${gold} 14%, transparent)` : 'transparent',
                  color: selected ? gold : ink2, fontWeight: selected ? 600 : 400, cursor: 'pointer',
                }}
              >{value === 'all' ? '全部' : CASE_STATUS_LABELS[value]} {counts[value]}</button>
            )
          })}
        </div>
        {/* 2026-12-31：搜索关键词（卦名 / 所问 / 备注 / 方向 / 标签） */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '0 16px 8px' }}>
          <input
            value={query}
            onChange={event => { setQuery(event.target.value) }}
            placeholder="搜索：卦名 / 所问 / 备注 / 标签"
            style={{
              flex: 1, minWidth: 0, padding: '4px 8px', fontSize: 11, borderRadius: 6, fontFamily: 'inherit',
              border: `1px solid ${line}`, background: 'transparent', color: ink,
            }}
          />
          {query !== '' && (
            <button
              type="button"
              onClick={() => { setQuery('') }}
              style={{ padding: '2px 8px', fontSize: 11, borderRadius: 6, border: `1px solid ${line}`, background: 'transparent', color: ink2, cursor: 'pointer' }}
            >清空</button>
          )}
        </div>
        {tags.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', padding: '0 16px 8px' }}>
            <span style={{ fontSize: 10, color: ink3 }}>标签</span>
            {tags.map(tag => {
              const selected = tagFilter.includes(tag)
              return (
                <button
                  key={tag}
                  type="button"
                  title={selected ? '取消按此标签筛选' : '按此标签筛选（多选为同时包含）'}
                  onClick={() => {
                    setTagFilter(prev => selected ? prev.filter(item => item !== tag) : [...prev, tag])
                  }}
                  style={{
                    padding: '2px 8px', fontSize: 10, borderRadius: 999,
                    border: `1px solid ${selected ? `color-mix(in srgb, ${gold} 55%, transparent)` : line}`,
                    background: selected ? `color-mix(in srgb, ${gold} 14%, transparent)` : 'transparent',
                    color: selected ? gold : ink2, fontWeight: selected ? 600 : 400, cursor: 'pointer',
                  }}
                >{tag}</button>
              )
            })}
            {tagFilter.length > 0 && (
              <button
                type="button"
                onClick={() => { setTagFilter([]) }}
                style={{ padding: '2px 8px', fontSize: 10, borderRadius: 6, border: `1px solid ${line}`, background: 'transparent', color: ink2, cursor: 'pointer' }}
              >清除标签</button>
            )}
          </div>
        )}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0 16px 10px' }}>
          {cases.length === 0 && (
            <div style={{ padding: '24px 8px', textAlign: 'center', fontSize: 12, lineHeight: 1.9, color: ink3 }}>
              还没有卦例。起一卦后在结果下方点「存入卦例库」，这里才会记一条（不会自动收集）。
            </div>
          )}
          {cases.length > 0 && visible.length === 0 && (
            <div style={{ padding: '20px 8px', textAlign: 'center', fontSize: 12, color: ink3 }}>
              {query.trim() !== '' || tagFilter.length > 0 || filter !== 'all' ? '没有匹配的卦例（可清空搜索、标签或状态筛选）。' : '这个状态下还没有卦例。'}
            </div>
          )}
          {visible.map(entry => (
            <div key={entry.id} style={{
              border: `1px solid ${line}`, borderRadius: 10, padding: '9px 11px', marginBottom: 8,
              background: `color-mix(in srgb, ${gold} 4%, transparent)`,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{
                  fontSize: 10, padding: '1px 6px', borderRadius: 999, color: gold,
                  border: `1px solid color-mix(in srgb, ${gold} 45%, transparent)`,
                }}>{CASE_KIND_LABELS[entry.kind]}</span>
                <span style={{ fontSize: 12, fontWeight: 600 }}>{entry.label}</span>
                {entry.boardId !== undefined && (
                  <span
                    title="影子盘 ID：盘面确定性指纹（同一组输入得到同一个 ID）"
                    style={{ fontSize: 10, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', color: ink3 }}
                  >{entry.boardId}</span>
                )}
                {entry.tags?.map(tag => (
                  <span key={tag} style={{ fontSize: 10, padding: '0 6px', borderRadius: 999, color: ink2, border: `1px solid ${line}` }}>{tag}</span>
                ))}
                <span style={{ fontSize: 10, color: ink3 }}>{entry.at.slice(0, 16).replace('T', ' ')}</span>
                <span style={{ flex: 1 }} />
                <PaperSelect
                  value={entry.status}
                  options={CASE_STATUSES.map(status => ({ value: status, label: CASE_STATUS_LABELS[status] }))}
                  onChange={value => { caseStore.setStatus(entry.id, value as CaseStatus) }}
                  ariaLabel="应验状态"
                  style={{ width: 86, padding: '2px 6px', fontSize: 11, borderRadius: 6, background: 'transparent' }}
                />
                <button
                  type="button"
                  onClick={() => {
                    requestReplay(entry.kind, entry.params)
                    setCaseLibraryOpen(false)
                  }}
                  title={entry.kind === 'lingqian' ? '用同一所问重摇一支签（签号随机，不能复现原签）' : '用同一组参数重新排一次（不重新摇卦/起课）'}
                  style={{ padding: '2px 8px', fontSize: 11, borderRadius: 6, border: `1px solid color-mix(in srgb, ${gold} 50%, transparent)`, background: 'transparent', color: gold, cursor: 'pointer' }}
                >{entry.kind === 'lingqian' ? '重摇' : '重排'}</button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('删除这条卦例？删除后不可恢复。')) caseStore.remove(entry.id)
                  }}
                  title="删除这条卦例"
                  style={{ padding: '2px 8px', fontSize: 11, borderRadius: 6, border: `1px solid ${line}`, background: 'transparent', color: ink2, cursor: 'pointer' }}
                >删除</button>
              </div>
              {(entry.question !== '' || entry.direction !== undefined) && (
                <div style={{ marginTop: 4, fontSize: 11, lineHeight: 1.7, color: ink2 }}>
                  {entry.question !== '' ? `所问：${entry.question}` : '所问：（未填写）'}
                  {entry.direction !== undefined ? `　方向：${entry.direction}` : ''}
                </div>
              )}
              <input
                defaultValue={entry.note ?? ''}
                placeholder="备注（可选，如应验经过；失焦保存）"
                maxLength={200}
                onBlur={event => { caseStore.setNote(entry.id, event.target.value) }}
                style={{
                  marginTop: 6, width: '100%', boxSizing: 'border-box',
                  padding: '4px 8px', fontSize: 11, borderRadius: 6, fontFamily: 'inherit',
                  border: `1px solid ${line}`, background: 'transparent', color: ink,
                }}
              />
              <input
                key={`${entry.id}-tags-${(entry.tags ?? []).join(',')}`}
                defaultValue={(entry.tags ?? []).join(', ')}
                placeholder={`标签（逗号分隔，最多 ${CASE_TAGS_LIMIT} 个、每个 ≤ ${CASE_TAG_MAX_LEN} 字；失焦保存）`}
                onBlur={event => { caseStore.setTags(entry.id, event.target.value) }}
                style={{
                  marginTop: 4, width: '100%', boxSizing: 'border-box',
                  padding: '4px 8px', fontSize: 11, borderRadius: 6, fontFamily: 'inherit',
                  border: `1px solid ${line}`, background: 'transparent', color: ink,
                }}
              />
            </div>
          ))}
        </div>
        <div style={{ padding: '8px 16px 12px', borderTop: `1px dashed ${line}`, fontSize: 10, lineHeight: 1.7, color: ink3 }}>
          只存本机、只存输入参数不存盘面；重排时用同一组参数重算。最多 480 条，超出淘汰最旧。灵签签号随机，只能重摇。标签按逗号分隔、每条最多 8 个；搜索匹配卦名/所问/备注/方向/标签，多选标签为同时包含。
          <br />{syncNote}
        </div>
      </div>
    </div>
  )
}

// —— 紫微口径对照（0.28.0） ——

function CompareTable({ columnLabels, rows, currentIndex }: {
  columnLabels: string[]
  rows: readonly CompareRow[]
  currentIndex?: number
}): ReactElement {
  const gold = 'var(--dsh-almanac-paper-gold, #96762e)'
  const line = 'var(--dsw-alias-border-l1, rgba(128,128,128,0.22))'
  const th: CSSProperties = { padding: '4px 6px', borderBottom: `1px solid ${line}`, fontWeight: 600, textAlign: 'left', fontSize: 11, whiteSpace: 'nowrap' }
  const td: CSSProperties = { padding: '4px 6px', borderBottom: `1px solid ${line}`, fontSize: 11, verticalAlign: 'top' }
  return (
    <table style={{ borderCollapse: 'collapse', width: '100%', marginTop: 4, fontSize: 11 }}>
      <thead>
        <tr>
          <th style={{ ...th, width: 84 }}>字段</th>
          {columnLabels.map((label, index) => (
            <th key={label} style={{ ...th, ...(index === currentIndex ? { color: gold } : {}) }}>
              {label}{index === currentIndex ? '（当前）' : ''}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map(row => (
          <tr key={row.label}>
            <td style={{ ...td, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>{row.label}</td>
            {row.values.map((value, index) => (
              <td key={index} style={{ ...td, ...(index === currentIndex ? { background: `color-mix(in srgb, ${gold} 10%, transparent)` } : {}) }}>{value}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** 紫微盘下方「口径对照」折叠区：闰月三口径 + 真太阳时，只列差异。 */
function ZiweiComparePanel({ leap, solar }: { leap: ZiweiLeapCompare | null; solar: ZiweiSolarCompare | null }): ReactElement | null {
  const [open, setOpen] = useState(false)
  if (leap === null && solar === null) return null
  const gold = 'var(--dsh-almanac-paper-gold, #96762e)'
  return (
    <div style={{ marginTop: 10, maxWidth: 660 }}>
      <button
        type="button"
        onClick={() => { setOpen(value => !value) }}
        aria-expanded={open}
        title="同一个盘只换一个开关，只列差异，不判哪套更准；盘面本身不改"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '3px 10px', fontSize: 12, lineHeight: 1.5,
          borderRadius: 'var(--dsw-radius-sm, 8px)',
          border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
          background: open ? `color-mix(in srgb, ${gold} 10%, transparent)` : 'transparent',
          color: 'var(--dsw-alias-label-primary, #1f2328)', cursor: 'pointer',
        }}
      >{open ? '▾' : '▸'} 口径对照（只列差异，不判哪套更准）</button>
      {open && (
        <div style={{
          marginTop: 8, padding: '10px 12px', borderRadius: 'var(--dsw-radius-sm, 8px)',
          border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
          borderLeft: `3px solid ${gold}`,
          background: `color-mix(in srgb, ${gold} 5%, transparent)`,
          fontSize: 11, lineHeight: 1.8, color: 'var(--dsw-alias-label-secondary, #6b7280)',
        }}>
          {leap !== null && (
            <div>
              <div style={{ fontWeight: 600, color: 'var(--dsw-alias-label-primary, #1f2328)' }}>闰月口径对照</div>
              {leap.identical
                ? <div>三种闰月口径结果一致（本盘不受闰月口径影响）。</div>
                : (
                  <>
                    <CompareTable columnLabels={leap.columnLabels} rows={leap.rows} currentIndex={leap.currentIndex} />
                    {leap.palaceRows.length > 0 && (
                      <>
                        <div style={{ marginTop: 8, fontWeight: 600, color: 'var(--dsw-alias-label-primary, #1f2328)' }}>十二宫星曜差异</div>
                        <CompareTable columnLabels={leap.columnLabels} rows={leap.palaceRows} currentIndex={leap.currentIndex} />
                      </>
                    )}
                  </>
                )}
              <div style={{ marginTop: 4, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>只列变化项；不判哪套更准，盘面本身不改。</div>
            </div>
          )}
          {solar !== null && (
            <div style={{
              marginTop: leap !== null ? 10 : 0, paddingTop: leap !== null ? 10 : 0,
              borderTop: leap !== null ? '1px dashed var(--dsw-alias-border-l1, rgba(128,128,128,0.24))' : 'none',
            }}>
              <div style={{ fontWeight: 600, color: 'var(--dsw-alias-label-primary, #1f2328)' }}>真太阳时对照</div>
              {solar.identical
                ? <div>经度校正前后盘面一致（本时刻未跨时辰）。</div>
                : <CompareTable columnLabels={solar.columnLabels} rows={solar.rows} />}
              <div style={{ marginTop: 4, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>只列关键字段差异；盘面本身不改。</div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** 六爻/梅花盘面的「周易经文」折叠区（0.29.0）：卦辞 + 动爻爻辞（乾坤六爻皆变给用九/用六）。 */
function ZhouyiPanel({ reading }: { reading: ZhouyiReading | null }): ReactElement | null {
  const [open, setOpen] = useState(false)
  if (reading === null) return null
  const gold = 'var(--dsh-almanac-paper-gold, #96762e)'
  const tag = { color: 'var(--dsw-alias-label-tertiary, #9ca3af)' } as CSSProperties
  const lineLabel = reading.yong !== undefined
    ? reading.yong.label
    : reading.moving.length > 0
      ? '动爻爻辞'
      : '静卦只录卦辞'
  return (
    <div style={{ marginTop: 8, maxWidth: 660 }}>
      <button
        type="button"
        onClick={() => { setOpen(value => !value) }}
        aria-expanded={open}
        title="《周易》卦辞与动爻爻辞原文（公版底本，只作阅读参考）"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 4,
          padding: '3px 10px', fontSize: 12, lineHeight: 1.5,
          borderRadius: 'var(--dsw-radius-sm, 8px)',
          border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
          background: open ? `color-mix(in srgb, ${gold} 10%, transparent)` : 'transparent',
          color: 'var(--dsw-alias-label-primary, #1f2328)', cursor: 'pointer',
        }}
      >{open ? '▾' : '▸'} 周易经文（卦辞 · {lineLabel}）</button>
      {open && (
        <div style={{
          marginTop: 8, padding: '10px 12px', borderRadius: 'var(--dsw-radius-sm, 8px)',
          border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
          borderLeft: `3px solid ${gold}`,
          background: `color-mix(in srgb, ${gold} 5%, transparent)`,
          fontSize: 12, lineHeight: 1.9,
          color: 'var(--dsw-alias-label-primary, #1f2328)',
        }}>
          <div style={{ marginBottom: 2 }}><span style={tag}>本卦　</span><span style={{ fontWeight: 600 }}>{reading.name}</span></div>
          <div><span style={tag}>卦辞　</span>{reading.judgment}</div>
          {reading.yong !== undefined && (
            <div style={{ marginTop: 2 }}><span style={tag}>{reading.yong.label}　</span>{reading.yong.text}</div>
          )}
          {reading.moving.map(line => (
            <div key={line.label} style={{ marginTop: 2 }}><span style={tag}>{line.label}　</span>{line.text}</div>
          ))}
          {reading.yong === undefined && reading.moving.length === 0 && (
            <div style={{ marginTop: 2, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>六爻皆静，依传统只录卦辞。</div>
          )}
          <div style={{ marginTop: 6, fontSize: 10, lineHeight: 1.7, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
            经文依公版《周易》底本简体转写（维基文库，2026-12-19 取）；异文与标点各本略异，只作阅读参考，不代替解读。
          </div>
        </div>
      )}
    </div>
  )
}

// —— 问事类面板的「所问之事 + 询问方向」（0.26.0） ——

const askFieldStyle: CSSProperties = {
  padding: '7px 9px', fontSize: 12, boxSizing: 'border-box', width: '100%',
  borderRadius: 'var(--dsw-radius-sm, 8px)',
  border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
  background: 'transparent',
  color: 'var(--dsw-alias-label-primary, #1f2328)',
  fontFamily: 'inherit',
}

/** 把持久化/参数里的方向字符串归一到合法枚举（非法值回退「综合」）。 */
function normalizeDirection(raw: string | undefined): DivinationDirection {
  return (DIVINATION_DIRECTIONS as readonly string[]).includes(raw ?? '') ? (raw as DivinationDirection) : '综合'
}

interface PaperSelectOption {
  value: string
  label: string
}

/**
 * 纸本风格下拉（0.27.0）：替代原生 <select>。
 * 原生 option 弹层由系统绘制，深色下是白底浅字，与纸本主题割裂；这里自绘
 * 按钮 + fixed 定位的列表（避免被滚动容器裁剪），配色全部走纸本 CSS 变量。
 */
function PaperSelect({ value, options, onChange, ariaLabel, style, disabled }: {
  value: string
  options: readonly PaperSelectOption[]
  onChange: (value: string) => void
  ariaLabel?: string
  style?: CSSProperties
  disabled?: boolean
}): ReactElement {
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState<{ left: number; top: number; width: number } | null>(null)
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const current = options.find(option => option.value === value)?.label ?? value

  const toggle = (): void => {
    if (disabled === true) return
    if (open) {
      setOpen(false)
      return
    }
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect === undefined) return
    const width = Math.max(rect.width, 112)
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8))
    const estimated = Math.min(options.length * 32 + 10, 240)
    const spaceBelow = window.innerHeight - rect.bottom
    const top = spaceBelow >= estimated + 8
      ? rect.bottom + 4
      : Math.max(8, rect.top - 4 - estimated)
    setMenu({ left, top, width })
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target) === true || menuRef.current?.contains(target) === true) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    // 0.30.2：只关「页面/容器滚动」，菜单自身滚动（滚轮/拖滚动条）不能关菜单
    const onScroll = (event: Event): void => {
      const target = event.target
      if (target instanceof Node && menuRef.current?.contains(target) === true) return
      setOpen(false)
    }
    const onResize = (): void => { setOpen(false) }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open])

  const baseButton: CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6,
    width: '100%', boxSizing: 'border-box', textAlign: 'left',
    padding: '7px 9px', fontSize: 12, lineHeight: 1.5, fontFamily: 'inherit',
    borderRadius: 'var(--dsw-radius-sm, 8px)',
    border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
    background: 'color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 5%, transparent)',
    color: 'var(--dsw-alias-label-primary, #1f2328)',
    cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none',
  }

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        disabled={disabled === true}
        onClick={toggle}
        style={{ ...baseButton, ...style, cursor: disabled === true ? 'default' : 'pointer' }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{current}</span>
        <span aria-hidden="true" style={{ fontSize: 9, opacity: 0.65, flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }}>▾</span>
      </button>
      {open && menu !== null && (
        <div
          ref={menuRef}
          role="listbox"
          aria-label={ariaLabel}
          style={{
            position: 'fixed', left: menu.left, top: menu.top, width: menu.width, zIndex: 100000,
            maxHeight: 240, overflowY: 'auto', overscrollBehavior: 'contain', padding: 4, boxSizing: 'border-box',
            borderRadius: 10,
            border: '1px solid var(--dsw-alias-border-l2, rgba(120,95,40,0.4))',
            background: 'var(--dsh-almanac-paper-bg, #f8f2e4)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.22), 0 0 0 1px color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 14%, transparent)',
            fontFamily: 'inherit',
          }}
        >
          {options.map(option => {
            const selected = option.value === value
            return (
              <div
                key={option.value}
                role="option"
                aria-selected={selected}
                onClick={() => {
                  onChange(option.value)
                  setOpen(false)
                  buttonRef.current?.focus()
                }}
                onMouseEnter={event => {
                  event.currentTarget.style.background = 'color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 12%, transparent)'
                }}
                onMouseLeave={event => {
                  event.currentTarget.style.background = selected
                    ? 'color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 16%, transparent)'
                    : 'transparent'
                }}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8,
                  padding: '6px 8px', borderRadius: 6, cursor: 'pointer', fontSize: 12, lineHeight: 1.6,
                  color: selected ? 'var(--dsh-almanac-paper-gold, #96762e)' : 'var(--dsw-alias-label-primary, #1f2328)',
                  background: selected ? 'color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 16%, transparent)' : 'transparent',
                  fontWeight: selected ? 600 : 400,
                }}
              >
                <span>{option.label}</span>
                {selected && <span aria-hidden="true" style={{ fontSize: 10 }}>✓</span>}
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

const TIME_HOURS: readonly string[] = Array.from({ length: 24 }, (_, index) => String(index).padStart(2, '0'))
const TIME_MINUTES: readonly string[] = Array.from({ length: 60 }, (_, index) => String(index).padStart(2, '0'))

/**
 * 纸本时间选择器（0.30.1）：时 / 分两个纸本下拉，替代原生 input[type=time]
 * （原生时间弹层由系统绘制，浅蓝高亮与黄历纸本风格割裂）。
 * 时选「全天」= 留空（按 09:00 提醒）；选了时之后才启用分。
 */
function PaperTimePicker({ value, onChange, ariaLabel }: {
  value: string
  onChange: (value: string) => void
  ariaLabel?: string
}): ReactElement {
  const [rawHour, rawMinute] = value === '' ? ['', ''] : value.split(':')
  const hourValue = rawHour === undefined || rawHour === '' ? '' : rawHour.padStart(2, '0')
  const minuteValue = rawMinute === undefined || rawMinute === '' ? '00' : rawMinute.padStart(2, '0')
  const hourOptions: PaperSelectOption[] = [
    { value: '', label: '全天' },
    ...TIME_HOURS.map(hour => ({ value: hour, label: `${hour} 时` })),
  ]
  const minuteOptions: PaperSelectOption[] = TIME_MINUTES.map(minute => ({ value: minute, label: `${minute} 分` }))
  const cellStyle: CSSProperties = { flex: 1, minWidth: 0, width: 'auto', padding: '3px 6px', fontSize: 11, borderRadius: 6, background: 'transparent' }
  return (
    <div style={{ display: 'flex', gap: 4, width: '100%', minWidth: 0 }}>
      <PaperSelect
        value={hourValue}
        options={hourOptions}
        onChange={next => { onChange(next === '' ? '' : `${next}:${minuteValue}`) }}
        ariaLabel={ariaLabel !== undefined ? `${ariaLabel}（时）` : '时'}
        style={cellStyle}
      />
      <PaperSelect
        value={hourValue === '' ? '--' : minuteValue}
        options={hourValue === '' ? [{ value: '--', label: '--' }] : minuteOptions}
        onChange={next => { onChange(`${hourValue === '' ? '09' : hourValue}:${next}`) }}
        ariaLabel={ariaLabel !== undefined ? `${ariaLabel}（分）` : '分'}
        disabled={hourValue === ''}
        style={{ ...cellStyle, opacity: hourValue === '' ? 0.45 : 1 }}
      />
    </div>
  )
}

/** 日期选择器弹层宽度（7 列 × 约 32px + 内边距）。 */
const DATE_PANEL_WIDTH = 252
/** 日期选择器弹层估算高度（用于判断向下展开还是向上展开）。 */
const DATE_PANEL_HEIGHT = 304

/**
 * 纸本日期选择器（2026-12-31，路线图第六项）：替代原生 input[type=date]。
 * 原生日期弹层由系统绘制（浅色高亮 + 系统字体），与黄历纸本主题割裂；这里自绘：
 * 按钮 + fixed 定位的月历弹层（复用 buildMonthGrid 的 6×7 网格、农历日与节气小字），
 * 可翻月、点日选中、「今天」一键回今天；配色走纸本 CSS 变量，与 PaperSelect 一致。
 * 打开时视图定位到当前值所在月（无值/非法则今天所在月）。
 */
function PaperDatePicker({ value, onChange, ariaLabel, style, disabled }: {
  value: string
  onChange: (value: string) => void
  ariaLabel?: string
  style?: CSSProperties
  disabled?: boolean
}): ReactElement {
  const [open, setOpen] = useState(false)
  const [panel, setPanel] = useState<{ left: number; top: number } | null>(null)
  const [view, setView] = useState<{ year: number; month: number }>(() => monthOfYmd(value) ?? monthOfYmd(todayYmd()) ?? { year: 2026, month: 1 })
  const buttonRef = useRef<HTMLButtonElement | null>(null)
  const panelRef = useRef<HTMLDivElement | null>(null)
  const today = todayYmd()
  // 只在月份 / 今天变化时重算 42 格（农历与节气）
  const grid = useMemo(() => buildMonthGrid(view.year, view.month, today), [view.year, view.month, today])

  const toggle = (): void => {
    if (disabled === true) return
    if (open) {
      setOpen(false)
      return
    }
    // 每次打开都把视图对到当前值所在月，避免停留在上次翻到的月份
    setView(monthOfYmd(value) ?? monthOfYmd(today) ?? view)
    const rect = buttonRef.current?.getBoundingClientRect()
    if (rect === undefined) return
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - DATE_PANEL_WIDTH - 8))
    const spaceBelow = window.innerHeight - rect.bottom
    const top = spaceBelow >= DATE_PANEL_HEIGHT + 8
      ? rect.bottom + 4
      : Math.max(8, rect.top - 4 - DATE_PANEL_HEIGHT)
    setPanel({ left, top })
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent): void => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target) === true || panelRef.current?.contains(target) === true) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    const onScroll = (event: Event): void => {
      const target = event.target
      if (target instanceof Node && panelRef.current?.contains(target) === true) return
      setOpen(false)
    }
    const onResize = (): void => { setOpen(false) }
    document.addEventListener('pointerdown', onPointerDown, true)
    document.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', onResize)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown, true)
      document.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [open])

  const pick = (next: string): void => {
    onChange(next)
    setOpen(false)
    buttonRef.current?.focus()
  }

  const baseButton: CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6,
    width: '100%', boxSizing: 'border-box', textAlign: 'left',
    padding: '7px 9px', fontSize: 12, lineHeight: 1.5, fontFamily: 'inherit',
    borderRadius: 'var(--dsw-radius-sm, 8px)',
    border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
    background: 'color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 5%, transparent)',
    color: 'var(--dsw-alias-label-primary, #1f2328)',
    cursor: 'pointer', appearance: 'none', WebkitAppearance: 'none',
  }
  const gold = 'var(--dsh-almanac-paper-gold, #96762e)'
  const secondary = 'var(--dsw-alias-label-tertiary, #9ca3af)'

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={ariaLabel ?? '选择日期'}
        disabled={disabled === true}
        onClick={toggle}
        style={{ ...baseButton, ...style, cursor: disabled === true ? 'default' : 'pointer' }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{value === '' ? '选择日期' : value}</span>
        <span aria-hidden="true" style={{ fontSize: 9, opacity: 0.65, flexShrink: 0, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s ease' }}>▾</span>
      </button>
      {open && panel !== null && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={ariaLabel !== undefined ? `${ariaLabel}（月历）` : '选择日期'}
          style={{
            position: 'fixed', left: panel.left, top: panel.top, width: DATE_PANEL_WIDTH, zIndex: 100000,
            padding: 8, boxSizing: 'border-box', borderRadius: 10,
            border: '1px solid var(--dsw-alias-border-l2, rgba(120,95,40,0.4))',
            background: 'var(--dsh-almanac-paper-bg, #f8f2e4)',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.22), 0 0 0 1px color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 14%, transparent)',
            fontFamily: 'inherit',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 4 }}>
            <button
              type="button"
              title="上个月"
              aria-label="上个月"
              onClick={() => setView(prev => shiftMonth(prev.year, prev.month, -1))}
              style={{ border: 'none', background: 'transparent', color: secondary, cursor: 'pointer', fontSize: 14, lineHeight: 1, padding: '0 6px' }}
            >‹</button>
            <span style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: 600 }}>{view.year}年{view.month}月</span>
            <button
              type="button"
              title="下个月"
              aria-label="下个月"
              onClick={() => setView(prev => shiftMonth(prev.year, prev.month, 1))}
              style={{ border: 'none', background: 'transparent', color: secondary, cursor: 'pointer', fontSize: 14, lineHeight: 1, padding: '0 6px' }}
            >›</button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1 }}>
            {WEEK_HEADS.map(head => (
              <div key={head} style={{ textAlign: 'center', fontSize: 10, paddingBottom: 2, color: secondary }}>{head}</div>
            ))}
            {grid.cells.map(cell => {
              const selected = cell.date === value
              return (
                <button
                  key={cell.date}
                  type="button"
                  title={`${cell.date} ${cell.lunarLabel}`}
                  aria-label={cell.date}
                  aria-pressed={selected}
                  onClick={() => pick(cell.date)}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                    padding: '2px 0', minHeight: 32, borderRadius: 6, cursor: 'pointer', fontFamily: 'inherit',
                    border: selected
                      ? `1px solid ${gold}`
                      : cell.isToday
                        ? `1px solid color-mix(in srgb, ${gold} 55%, transparent)`
                        : '1px solid transparent',
                    background: selected ? `color-mix(in srgb, ${gold} 20%, transparent)` : 'transparent',
                    color: 'var(--dsw-alias-label-primary, #1f2328)',
                    // 上下月补白弱化，避免误认成本月日期
                    opacity: cell.inMonth ? 1 : 0.35,
                  }}
                >
                  <span style={{ fontSize: 11, lineHeight: 1.2, fontWeight: selected || cell.isToday ? 700 : 400 }}>{cell.day}</span>
                  <span style={{
                    fontSize: 8, lineHeight: 1.2, whiteSpace: 'nowrap',
                    color: cell.isJieQi ? gold : secondary,
                  }}>{cell.lunarLabel}</span>
                </button>
              )
            })}
          </div>
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 4, paddingTop: 4,
            borderTop: `1px solid color-mix(in srgb, ${gold} 18%, transparent)`,
          }}>
            <span style={{ fontSize: 10, color: secondary }}>{value === '' ? '未选日期' : value}</span>
            <button
              type="button"
              onClick={() => pick(today)}
              style={{
                border: `1px solid ${gold}`, background: 'transparent', color: gold,
                borderRadius: 6, padding: '2px 8px', fontSize: 11, cursor: 'pointer', fontFamily: 'inherit',
              }}
            >今天</button>
          </div>
        </div>
      )}
    </>
  )
}

/** 所问之事（可空）+ 询问方向下拉：六爻/梅花/小六壬/灵签左栏共用。 */
function AskContextFields({ question, onQuestion, direction, onDirection, placeholder = '如：今年是否适合换工作？' }: {
  question: string
  onQuestion: (value: string) => void
  direction: DivinationDirection
  onDirection: (value: DivinationDirection) => void
  placeholder?: string
}): ReactElement {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)', textAlign: 'center' }}>
        所问之事（可不填）
      </div>
      <textarea
        value={question}
        onChange={event => { onQuestion(event.target.value) }}
        placeholder={placeholder}
        rows={2}
        style={{
          ...askFieldStyle,
          resize: 'none', lineHeight: 1.6,
          background: 'color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 4%, transparent)',
        }}
      />
      <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)', textAlign: 'center' }}>
        询问方向
      </div>
      <PaperSelect
        value={direction}
        options={DIVINATION_DIRECTIONS.map(item => ({ value: item, label: item }))}
        onChange={value => { onDirection(normalizeDirection(value)) }}
        ariaLabel="询问方向"
      />
    </div>
  )
}

/**
 * 占卜盘面的「怎么读」折叠区（0.24.0）：默认收起，点击展开传统读法说明。
 * 只讲传统怎么看（体用生克/世应/六亲/十二宫/四化象意），不判吉凶。
 * `extra` 用于在按钮同一行放「发给模型解读」按钮（0.25.0）。
 */
function ReadingGuide({ sections, extra }: { sections: readonly GuideSection[]; extra?: ReactNode }): ReactElement {
  const [open, setOpen] = useState(false)
  return (
    <div style={{ marginTop: 14, maxWidth: 660 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
        <button
          type="button"
          onClick={() => setOpen(value => !value)}
          aria-expanded={open}
          title={open ? '收起读法说明' : '展开传统读法说明（不判吉凶）'}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 4,
            padding: '3px 10px', fontSize: 12, lineHeight: 1.5,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
            background: open ? 'color-mix(in srgb, #b08d3f 10%, transparent)' : 'transparent',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
            cursor: 'pointer',
          }}
        >{open ? '▾' : '▸'} 怎么读（传统读法，不判吉凶）</button>
        {extra}
      </div>
      {open && (
        <div style={{
          marginTop: 8, padding: '10px 14px', borderRadius: 'var(--dsw-radius-sm, 8px)',
          border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
          borderLeft: '3px solid #b08d3f',
          background: 'color-mix(in srgb, #b08d3f 5%, transparent)',
          fontSize: 12, lineHeight: 1.9,
          color: 'var(--dsw-alias-label-secondary, #4b5563)',
        }}>
          {sections.map((section, index) => (
            <div key={section.heading} style={{ marginBottom: index === sections.length - 1 ? 0 : 8 }}>
              <div style={{ fontWeight: 600, color: 'var(--dsw-alias-label-primary, #1f2328)', marginBottom: 2 }}>{section.heading}</div>
              <div>{section.text}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * 盘面速览 / 证据卡（2026-12-31）：把盘面事实与依据列成可核对的卡片——
 * 速览行常显、依据折叠（默认收起）、右上「复制速览」复制整张卡片的纯文本。
 * 只复述事实与规则，不判吉凶（解读交给「怎么读」与「发给模型解读」）。
 */
function EvidenceCard({ card }: { card: EvidenceCardData }): ReactElement {
  const [showBasis, setShowBasis] = useState(false)
  return (
    <div style={{
      marginTop: 14, maxWidth: 660, padding: '10px 14px',
      borderRadius: 'var(--dsw-radius-sm, 8px)',
      border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
      borderLeft: '3px solid #b4291f',
      background: 'color-mix(in srgb, #b4291f 4%, transparent)',
      fontSize: 12, lineHeight: 1.9,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
        <span style={{ fontWeight: 600 }}>{card.title}</span>
        <span
          title="影子盘 ID：盘面确定性指纹，同一组输入得到同一个 ID（可核对是否为同一张盘）"
          style={{ fontSize: 10, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}
        >{card.boardId}</span>
        <CopyTextButton text={card.text} label="复制速览" />
        <MiniButton
          onClick={() => { downloadBlob(`${card.fileBase}.md`, new Blob([markdownOf(card)], { type: 'text/markdown;charset=utf-8' })) }}
          label="导出 .md"
        />
        <MiniButton onClick={() => { downloadPng(card) }} label="导出 PNG" />
      </div>
      {card.rows.map(row => (
        <div key={row.label}>
          <span style={{ color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>{row.label}　</span>
          <span>{row.value}</span>
        </div>
      ))}
      <button
        type="button"
        onClick={() => { setShowBasis(value => !value) }}
        aria-expanded={showBasis}
        title={showBasis ? '收起依据' : '展开依据（规则 / 口径 / 来源）'}
        style={{
          marginTop: 4, padding: 0, border: 'none', background: 'none', cursor: 'pointer', fontSize: 11,
          color: 'var(--dsw-alias-label-tertiary, #9ca3af)',
        }}
      >{showBasis ? '▾' : '▸'} 依据（规则 / 口径 / 来源）</button>
      {showBasis && (
        <div style={{ marginTop: 4, fontSize: 11, lineHeight: 1.8, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
          {card.basis.map(line => <div key={line}>· {line}</div>)}
        </div>
      )}
    </div>
  )
}

/** 通用「复制文本」按钮（0.20.0）：成功显示「已复制 ✓」1.6s；无 clipboard 时静默。 */
function CopyTextButton({ text, label }: { text: string; label: string }): ReactElement {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        if (navigator.clipboard === undefined) return
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1600)
        }).catch(() => { /* 权限被拒/用户拒绝：静默，按钮文案不变 */ })
      }}
      style={{
        border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
        background: 'transparent',
        color: 'var(--dsw-alias-label-primary, #e6e6e6)',
        borderRadius: 6,
        padding: '1px 6px',
        fontSize: 10,
        lineHeight: 1.4,
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >{copied ? '已复制 ✓' : label}</button>
  )
}

/** 窄屏断点（2026-12-31）：占卜面板容器宽度小于此值时，左栏与结果区改为上下堆叠。 */
const NARROW_BREAKPOINT = 560

/**
 * 容器查询（ResizeObserver 版，不注入 <style>）：监听容器自身宽度，返回是否窄屏。
 * 宿主窗口可自由缩放、面板可被拖拽改宽，所以看容器宽度而不是 window.innerWidth；
 * 组件卸载或断点变化时断开监听。
 */
function useNarrow(ref: { current: HTMLElement | null }, threshold: number = NARROW_BREAKPOINT): boolean {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (el === null || typeof ResizeObserver === 'undefined') return
    const update = (): void => { setNarrow(el.clientWidth > 0 && el.clientWidth < threshold) }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => { observer.disconnect() }
  }, [ref, threshold])
  return narrow
}

/** 小按钮（导出等，样式与复制按钮一致）。 */
function MiniButton({ onClick, label }: { onClick: () => void; label: string }): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
        background: 'transparent',
        color: 'var(--dsw-alias-label-primary, #e6e6e6)',
        borderRadius: 6,
        padding: '1px 6px',
        fontSize: 10,
        lineHeight: 1.4,
        cursor: 'pointer',
        flexShrink: 0,
      }}
    >{label}</button>
  )
}

/** 触发浏览器下载（Blob → a[download]）。 */
function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => { URL.revokeObjectURL(url) }, 1000)
}

/**
 * 导出 PNG 长图（2026-12-31）：用 Canvas 2D 自绘纸色长图，不引第三方截图库。
 * 版式：宽 720 逻辑像素 × 2 倍缩放；纸色底 + 朱红左竖条；标题 20px、速览行 14px、
 * 详情/依据 12px、免责 11px；中文按字符换行（measureText 逐字累加，长行不溢出）。
 */
function downloadPng(card: EvidenceCardData): void {
  const probe = document.createElement('canvas').getContext('2d')
  if (probe === null) return
  const W = 720
  const PAD = 36
  const SCALE = 2
  const FONT = '"Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", system-ui, sans-serif'
  const content: { text: string; size: number; bold: boolean; color: string; gap: number }[] = []
  const wrap = (text: string, size: number, bold: boolean, color: string, gap: number): void => {
    probe.font = `${bold ? '600 ' : ''}${size}px ${FONT}`
    const maxWidth = W - PAD * 2
    let current = ''
    let first = true
    for (const ch of text) {
      if (current !== '' && probe.measureText(current + ch).width > maxWidth) {
        content.push({ text: current, size, bold, color, gap: first ? gap : 0 })
        first = false
        current = ch
      } else {
        current += ch
      }
    }
    content.push({ text: current, size, bold, color, gap: first ? gap : 0 })
  }
  wrap(card.title, 20, true, '#1e1b16', 0)
  for (const row of card.rows) wrap(`${row.label}：${row.value}`, 14, false, '#1e1b16', 10)
  if (card.details !== undefined && card.details.length > 0) {
    wrap('详情', 14, true, '#96762e', 18)
    for (const detail of card.details) wrap(detail, 12, false, '#4b5563', 8)
  }
  wrap('依据', 14, true, '#96762e', 18)
  for (const line of card.basis) wrap(`· ${line}`, 12, false, '#6b7280', 8)
  wrap(EVIDENCE_DISCLAIMER, 11, false, '#857b66', 18)

  const LINE_FACTOR = 1.55
  const height = PAD * 2 + content.reduce((sum, item) => sum + item.gap + item.size * LINE_FACTOR, 0)
  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = Math.ceil(height) * SCALE
  const ctx = canvas.getContext('2d')
  if (ctx === null) return
  ctx.scale(SCALE, SCALE)
  ctx.fillStyle = '#f8f2e4'
  ctx.fillRect(0, 0, W, height)
  ctx.fillStyle = '#b4291f'
  ctx.fillRect(PAD - 14, PAD, 3, height - PAD * 2)
  ctx.textBaseline = 'top'
  let y = PAD
  for (const item of content) {
    y += item.gap
    ctx.font = `${item.bold ? '600 ' : ''}${item.size}px ${FONT}`
    ctx.fillStyle = item.color
    ctx.fillText(item.text, PAD, y)
    y += item.size * LINE_FACTOR
  }
  canvas.toBlob(blob => {
    if (blob !== null) downloadBlob(`${card.fileBase}.png`, blob)
  }, 'image/png')
}

/**
 * 今日 12 时辰节律带（0.34.0）：
 * - 6×2 格展示子→亥 12 时辰：吉/凶（黄道/黑道天神）、日程圆点、冲合标记、当前时辰朱框；
 * - 顶部汇总合并后的黄道吉时窗口与全天日程；
 * - 点任一格在下方展开该时辰的干支/值神、宜忌明细（子时同时列早子/晚子）、
 *   与本人/亲友生肖冲合说明、落在该时辰的日程；
 * - 「发给模型解读」把整条节律带交给模型做传统口径的日程安排建议。
 */
/** 稳定空数组：避免 events 为空时每次渲染新建引用导致 useMemo 缓存失效。 */
const EMPTY_EVENT_LIST: readonly CalendarEvent[] = []

function HourRhythmStrip({ almanac, palette, events, profile }: {
  almanac: AlmanacDay
  palette: Palette
  events: readonly CalendarEvent[]
  profile?: MyProfile
}): ReactElement | null {
  // 12 时辰 + 宜忌需 13 次 buildAlmanac（子时早晚两条）：按日期/日程/档案缓存，不随无关渲染重算
  const rhythm = useMemo<HourRhythm | null>(() => {
    try {
      return buildHourRhythm(almanac, { events, ...(profile !== undefined ? { profile } : {}) })
    } catch { return null }
  }, [almanac, events, profile])
  // 选中的时辰（branch）；切日期时重置为默认（当前时辰 > 首个吉时 > 子时）
  const [selected, setSelected] = useState<string | null>(null)
  useEffect(() => { setSelected(null) }, [almanac.date])
  if (rhythm === null) return null
  const secondary = 'var(--dsw-alias-label-secondary, #b5b1a9)'
  const currentCell = rhythm.cells.find(cell => cell.isCurrent)
  const active: HourCell = rhythm.cells.find(cell => cell.branch === selected)
    ?? currentCell
    ?? rhythm.cells.find(cell => cell.lucky)
    ?? rhythm.cells[0]

  return (
    <div style={{ marginTop: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 11, color: palette.gold, fontWeight: 600 }}>时辰节律</span>
        <span style={{ flex: 1 }} />
        <AskModelButton prompt={hourRhythmPrompt(rhythm)} />
      </div>
      {/* 汇总：黄道吉时窗口 + 全天日程 */}
      <div style={{ fontSize: 10, color: secondary, lineHeight: 1.55, marginTop: 2 }}>
        {rhythm.luckyWindows.length > 0
          ? <>黄道吉时：{rhythm.luckyWindows.map(w => w.label).join('、')}</>
          : '今日无黄道吉时（按值日天神）'}
        {rhythm.allDayEvents.length > 0 && <> · 全天：{rhythm.allDayEvents.map(e => e.title).join('、')}</>}
      </div>
      {/* 6×2 时辰格 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 3, marginTop: 4 }}>
        {rhythm.cells.map(cell => {
          const isActive = active.branch === cell.branch
          const hasClash = cell.personal !== undefined && (cell.personal.selfClash || cell.personal.clashedRelatives.length > 0)
          const hasHarmony = cell.personal?.selfRelation === '六合' || cell.personal?.selfRelation === '三合'
          const slotLuck = cell.slots[0]?.tianShenLuck ?? ''
          const tipParts: string[] = [`${cell.label} ${cell.range}`, cell.lucky ? '黄道吉时' : `黑道（${slotLuck === '凶' ? '凶' : '平'}）`]
          if (cell.personal !== undefined && cell.personal.notes.length > 0) tipParts.push(cell.personal.notes.join('；'))
          if (cell.events.length > 0) tipParts.push(`日程：${cell.events.map(e => `${e.time} ${e.title}`).join('、')}`)
          return (
            <button
              key={cell.branch}
              type="button"
              data-branch={cell.branch}
              aria-pressed={isActive}
              title={tipParts.join(' · ')}
              onClick={() => setSelected(cell.branch)}
              style={{
                padding: '3px 0 2px', borderRadius: 6, cursor: 'pointer', textAlign: 'center',
                border: `1px solid ${isActive ? palette.gold : cell.isCurrent ? palette.seal : palette.revealBorder}`,
                background: isActive
                  ? `color-mix(in srgb, ${palette.gold} 12%, transparent)`
                  : cell.isCurrent ? `color-mix(in srgb, ${palette.seal} 8%, transparent)` : 'transparent',
                color: palette.ink, lineHeight: 1.25,
              }}
            >
              <div style={{ fontSize: 10, fontWeight: isActive || cell.isCurrent ? 700 : 400 }}>{cell.label}</div>
              <div style={{ fontSize: 8, color: secondary }}>{cell.shortRange}</div>
              <div style={{ fontSize: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, height: 11 }}>
                <span style={{ color: cell.lucky ? palette.gold : secondary }}>{cell.lucky ? '吉' : '凶'}</span>
                {cell.events.length > 0 && <span aria-label="有时段日程" style={{ width: 4, height: 4, borderRadius: '50%', background: palette.gold, display: 'inline-block' }} />}
                {hasClash && <span style={{ color: palette.ji, fontWeight: 700 }}>冲</span>}
                {!hasClash && hasHarmony && <span style={{ color: palette.gold }}>合</span>}
              </div>
            </button>
          )
        })}
      </div>
      {/* 选中时辰明细：干支/值神、宜忌（子时列早子+晚子）、冲合、时段日程 */}
      <div style={{
        marginTop: 4, padding: '4px 7px', borderRadius: 6,
        border: `1px solid ${palette.revealBorder}`,
        background: `color-mix(in srgb, ${palette.gold} 4%, transparent)`,
        fontSize: 10, lineHeight: 1.6,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
          <strong style={{ fontSize: 11 }}>{active.label}</strong>
          <span style={{ color: secondary }}>{active.range}</span>
          {active.isCurrent && <span style={{ padding: '0 4px', borderRadius: 4, fontSize: 9, border: `1px solid ${palette.seal}`, color: palette.seal }}>当前时辰</span>}
          <span style={{ color: active.lucky ? palette.gold : secondary }}>
            {active.slots.map(s => `${s.start} ${s.ganZhi} ${s.tianShen}（${s.tianShenType}·${s.tianShenLuck}）`).join(' ｜ ')}
          </span>
        </div>
        {active.slots.map(slot => (
          <div key={slot.start} style={{ marginTop: 1 }}>
            {active.slots.length > 1 && (
              <span style={{ color: secondary }}>
                {slot.start === '00:00' ? '早子 ' : '晚子 '}{slot.start}：
              </span>
            )}
            <span style={{ color: palette.yi }}>宜 {slot.yi.length > 0 ? slot.yi.join('、') : '无'}</span>
            <span style={{ color: secondary }}> · </span>
            <span style={{ color: palette.ji }}>忌 {slot.ji.length > 0 ? slot.ji.join('、') : '无'}</span>
          </div>
        ))}
        {active.personal !== undefined && active.personal.notes.length > 0 && (
          <div style={{ color: active.personal.selfClash || active.personal.clashedRelatives.length > 0 ? palette.ji : palette.gold }}>
            与你：{active.personal.notes.join('；')}
          </div>
        )}
        <div style={{ color: secondary }}>
          该时段日程：{active.events.length > 0 ? active.events.map(e => `${e.time} ${e.title}`).join('、') : '无'}
        </div>
      </div>
      <div style={{ marginTop: 2, fontSize: 9, color: secondary, lineHeight: 1.5 }}>
        时辰吉凶按黄历值日天神黄道/黑道；冲合按地支六冲/六合/三合（生肖立春口径）；子时含早子 00:00–01:00 与晚子 23:00–24:00 两条明细。
      </div>
    </div>
  )
}

function AlmanacCardBody({ almanac, palette, showDev, events, myProfile }: {
  almanac: AlmanacDay
  palette: Palette
  showDev: boolean
  /** 当日日程（0.18.0）：由 AlmanacPanel 按 almanac.date 过滤后传入 */
  events?: readonly CalendarEvent[]
  /** 我的档案（0.32.0）：有本人或亲友档案时显示「与我」摘要 */
  myProfile?: MyProfile
}): ReactNode {
  // 「与我」摘要（0.32.0）：本地纯函数同步算，切日期不等待 RPC
  const myInsight = useMemo(() => {
    if (myProfile === undefined) return null
    if (myProfile.self === undefined && myProfile.relatives.length === 0) return null
    try {
      return personalDayInsight(myProfile, almanac.date)
    } catch { return null }
  }, [myProfile, almanac.date])
  const countdown = jieQiCountdown(almanac)
  const coverageHint = holidayCoverageHint(almanac.date)
  // 节气/节日问候卡（0.20.0）：普通日子为 null，不硬造仪式感
  const greeting = greetingCardOf(almanac)
  // 复制反馈：1.6s 后自动恢复，避免按钮永久停在"已复制"。
  const [copied, setCopied] = useState(false)
  // 详细黄历折叠区（0.17.0）：默认收起，避免 372px 卡片被撑爆。
  const [showDetail, setShowDetail] = useState(false)
  // 选中的时辰格下标（0..12）；切日期时重置。
  const [hourSlot, setHourSlot] = useState<number | null>(null)
  useEffect(() => { setHourSlot(null) }, [almanac.date])
  // 点选时辰时按需调 buildAlmanac(date, hour) 取该时辰完整宜忌（不额外预计算）。
  const hourDetail = useMemo(() => {
    if (hourSlot === null) return undefined
    const slot = almanac.times[hourSlot]
    if (slot === undefined) return undefined
    const hour = Number(slot.start.slice(0, 2))
    try {
      return buildAlmanac(almanac.date, hour).hourDetail
    } catch { return undefined }
  }, [hourSlot, almanac])
  const handleCopy = (): void => {
    // 非安全上下文（http 非 localhost）没有 clipboard：保持原状，不给假成功提示。
    if (navigator.clipboard === undefined) return
    navigator.clipboard.writeText(digestOf(almanac)).then(() => {
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    }).catch(() => { /* 权限被拒/用户拒绝：静默，按钮文案不变 */ })
  }
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
        <strong style={{ fontSize: 13 }}>{almanac.date} {almanac.weekday}</strong>
        <span style={{ color: 'var(--dsw-alias-label-secondary, #c9c5bd)' }}>{almanac.lunarText}</span>
      </div>
      {/* 节气/节日问候卡（0.20.0）：仅节气、节日、民俗节日当天出现 */}
      {greeting !== null && (
        <div style={{
          marginTop: 4, padding: '5px 8px', borderRadius: 8,
          border: `1px dashed ${palette.revealBorder}`,
          background: `color-mix(in srgb, ${palette.gold} 8%, transparent)`,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
            <span style={{ color: palette.gold, fontWeight: 600 }}>{greeting.heading}</span>
            <span style={{ flex: 1 }} />
            <CopyTextButton text={greeting.shareText} label="复制问候" />
          </div>
          <div style={{ fontSize: 11, lineHeight: 1.65, color: palette.ink, marginTop: 1 }}>{greeting.body}</div>
        </div>
      )}
      <div style={{ color: 'var(--dsw-alias-label-secondary, #b5b1a9)' }}>
        {almanac.ganzhi.year}年 {almanac.ganzhi.month}月 {almanac.ganzhi.day}日 · {almanac.tianShenType}（{almanac.tianShen}，{almanac.tianShenLuck}）· 值{almanac.zhiXing}日
        {almanac.jieQi !== '' ? ` · ${almanac.jieQi}` : ''}
        {/* 三伏 / 数九（0.38.0）：只在期内出现，与节气同属"今天处在什么时段" */}
        {almanac.fu !== undefined ? ` · ${almanac.fu}` : ''}
        {almanac.shuJiu !== undefined ? ` · ${almanac.shuJiu}` : ''}
        {countdown !== null
          ? <span style={countdown.imminent ? { color: palette.gold } : undefined}> · {countdown.text}</span>
          : null}
      </div>
      <div>
        <span style={{
          ...rowLabelStyle, display: 'inline-block', padding: '1px 6px', borderRadius: 4, fontSize: 11,
          background: `color-mix(in srgb, ${palette.yi} 15%, transparent)`, color: palette.yi,
        }}>宜</span>
        <span style={{ color: palette.yi }}>{almanac.yi.join('、')}</span>
      </div>
      <div>
        <span style={{
          ...rowLabelStyle, display: 'inline-block', padding: '1px 6px', borderRadius: 4, fontSize: 11,
          background: `color-mix(in srgb, ${palette.ji} 15%, transparent)`, color: palette.ji,
        }}>忌</span>
        <span style={{ color: palette.ji }}>{almanac.ji.join('、')}</span>
      </div>
      <div style={{ color: 'var(--dsw-alias-label-secondary, #b5b1a9)' }}>
        冲{almanac.chongSha.zodiac}煞{almanac.chongSha.sha} · 吉时 {luckyHoursText(almanac)}
        {almanac.festivals.length > 0 || almanac.otherFestivals.length > 0
          ? ` · ${[...almanac.festivals, ...almanac.otherFestivals].join('、')}`
          : ''}
      </div>
      {almanac.holiday !== undefined && (
        <div style={{ color: almanac.holiday.status === '休' ? palette.seal : 'var(--dsw-alias-label-secondary, #b5b1a9)' }}>
          {almanac.holiday.status === '休'
            ? `法定 ${almanac.holiday.label}假期${almanac.holiday.dayIndex !== undefined && almanac.holiday.totalDays !== undefined ? ` 第${almanac.holiday.dayIndex}/${almanac.holiday.totalDays}天` : ''}`
            : `法定 ${almanac.holiday.label}调休上班`}
          {almanac.holiday.source === 'estimated' ? '（预计）' : ''}
        </div>
      )}
      {/* 与我（0.32.0）：本人十神/生肖冲合 + 亲友逢冲摘要；无档案时不占空间 */}
      {myInsight !== null && (
        <div style={{
          marginTop: 3, padding: '4px 8px', borderRadius: 8,
          border: `1px solid color-mix(in srgb, ${palette.gold} 35%, transparent)`,
          background: `color-mix(in srgb, ${palette.gold} 6%, transparent)`,
          fontSize: 11, lineHeight: 1.55,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{
              ...rowLabelStyle, display: 'inline-block', padding: '0 5px', borderRadius: 4, fontSize: 10,
              background: `color-mix(in srgb, ${palette.gold} 20%, transparent)`, color: palette.gold,
            }}>与我</span>
            {/* 犯太岁（0.38.0）：本人今年犯太岁时挂一个小标签（整年不变，只提醒不断吉凶） */}
            {myInsight.self?.taiSui?.isFan === true && (
              <span
                title={myInsight.self.taiSui.note}
                style={{ fontSize: 10, padding: '0 5px', borderRadius: 4, border: `1px solid ${palette.gold}`, color: palette.gold }}
              >流年 · {myInsight.self.taiSui.relations.join('·')}</span>
            )}
            <span style={{ flex: 1 }} />
            <button
              type="button"
              title="打开我的黄历：编辑本人档案、亲友生肖，查看完整关系与发给模型解读"
              onClick={() => uiStore.set({ view: 'me' }, { persist: false })}
              style={{ border: 'none', background: 'transparent', color: palette.gold, fontSize: 10, cursor: 'pointer', padding: 0 }}
            >档案与亲友 ›</button>
          </div>
          {myInsight.summaryLines.slice(0, 3).map((line, index) => (
            <div key={index} style={{ color: palette.ink }}>{line}</div>
          ))}
        </div>
      )}
      {/* 当日日程（0.18.0）：今天显示「今日日程」，回看其他日期显示「当日日程」 */}
      {events !== undefined && events.length > 0 && (
        <div style={{ marginTop: 3 }}>
          <span style={{
            ...rowLabelStyle, display: 'inline-block', padding: '1px 6px', borderRadius: 4, fontSize: 11,
            background: `color-mix(in srgb, ${palette.gold} 18%, transparent)`, color: palette.gold,
          }}>{almanac.date === todayYmd() ? '今日日程' : '当日日程'}</span>
          {events.map(event => (
            <div key={event.id} style={{ fontSize: 11, color: 'var(--dsw-alias-label-primary, #e6e6e6)' }}>
              <span style={{ color: palette.seal }}>{event.time ?? '全天'}</span> {event.title}
              {event.repeat !== 'none' && (
                <span style={{ color: 'var(--dsw-alias-label-secondary, #b5b1a9)' }}> · {repeatLabel(event.repeat)}</span>
              )}
            </div>
          ))}
        </div>
      )}
      {/* 今日 12 时辰节律带（0.34.0）：黄道吉时、时辰宜忌、冲合与当日日程叠加 */}
      <HourRhythmStrip almanac={almanac} palette={palette} events={events ?? EMPTY_EVENT_LIST} {...(myProfile !== undefined ? { profile: myProfile } : {})} />
      {showDev && almanac.devHints !== undefined && (
        <div style={{ marginTop: 3, fontSize: 11, color: palette.ink, lineHeight: 1.6 }}>
          {almanac.devHints.yi.length > 0 && (
            <div><span style={{ color: palette.yi }}>宜</span> {almanac.devHints.yi.map(item => `${item.term}·${item.hint}`).join('　')}</div>
          )}
          {almanac.devHints.ji.length > 0 && (
            <div><span style={{ color: palette.ji }}>忌</span> {almanac.devHints.ji.map(item => `${item.term}·${item.hint}`).join('　')}</div>
          )}
        </div>
      )}
      <div style={{ marginTop: 3, display: 'flex', gap: 6 }}>
        <button
          style={devChipStyle}
          title="把宜忌翻译成开发动作（娱乐映射，非工程建议）"
          onClick={() => uiStore.set({ developerView: !showDev }, { persist: true })}
        >开发者视角{showDev ? ' ✓' : ''}</button>
        <button
          style={devChipStyle}
          title="复制四行黄历摘要到剪贴板"
          onClick={handleCopy}
        >{copied ? '已复制 ✓' : '复制摘要'}</button>
        <button
          style={devChipStyle}
          title="展开纳音、值神、胎神、六曜月相、九星、太岁贵人方位、吉神凶神与十二时辰吉凶"
          aria-expanded={showDetail}
          onClick={() => setShowDetail(prev => !prev)}
        >{showDetail ? '▾' : '▸'} 详细黄历</button>
      </div>
      {showDetail && (
        <div style={{ marginTop: 5, fontSize: 11, lineHeight: 1.7 }}>
          {/* 两列速查：纳音五行 / 值神 / 冲煞 / 胎神 / 诸神方位 / 建除 / 彭祖 / 星宿 / 吉神 / 凶神 / 六曜月相 / 九星 / 太岁方位 / 贵人方位 */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2px 10px' }}>
            {[
              { label: '纳音五行', value: almanac.naYin.day },
              { label: '值神', value: `${almanac.tianShen}（${almanac.tianShenType}）` },
              { label: '冲煞', value: `冲${almanac.chongSha.zodiac}煞${almanac.chongSha.sha}` },
              { label: '胎神', value: almanac.positionTai },
              { label: '诸神方位', value: `喜${almanac.positions.xi} 财${almanac.positions.cai} 福${almanac.positions.fu}` },
              { label: '建除', value: `值${almanac.zhiXing}日` },
              { label: '彭祖百忌', value: `${almanac.pengZu.gan}；${almanac.pengZu.zhi}` },
              { label: '二十八宿', value: `${almanac.xiu28.gong}方${almanac.xiu28.shou} · ${almanac.xiu28.xiu}${almanac.xiu28.zheng}${almanac.xiu28.animal}` },
              { label: '吉神宜趋', value: almanac.jiShen.length > 0 ? almanac.jiShen.join(' ') : '无' },
              { label: '凶神宜忌', value: almanac.xiongSha.length > 0 ? almanac.xiongSha.join(' ') : '无' },
              // 0.38.0 补全：历法库直出，原文转述
              { label: '六曜', value: `${almanac.liuYao} · 月相${almanac.yueXiang}` },
              { label: '九星', value: `年${almanac.nineStar.year} 月${almanac.nineStar.month} 日${almanac.nineStar.day}` },
              { label: '太岁方位', value: `年${almanac.taiSui.year} 月${almanac.taiSui.month} 日${almanac.taiSui.day}` },
              { label: '贵人方位', value: `阳贵${almanac.guiRen.yang} 阴贵${almanac.guiRen.yin}` },
            ].map(item => (
              <div key={item.label} style={{ display: 'flex', gap: 4, minWidth: 0 }}>
                <span style={{ flexShrink: 0, color: 'var(--dsw-alias-label-secondary, #b5b1a9)' }}>{item.label}</span>
                <span style={{ color: 'var(--dsw-alias-label-primary, #e6e6e6)', wordBreak: 'break-all' }}>{item.value}</span>
              </div>
            ))}
          </div>
          {/* 十二时辰吉凶（13 格含早晚子时）：点选查看该时辰完整宜忌 */}
          <div style={{ marginTop: 6, color: 'var(--dsw-alias-label-secondary, #b5b1a9)' }}>时辰宜忌（点选看宜忌）</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(13, 1fr)', gap: 1, marginTop: 2 }}>
            {almanac.times.map((slot, index) => {
              const active = hourSlot === index
              const luckColor = slot.tianShenLuck === '吉' ? palette.yi : palette.ji
              return (
                <button
                  key={`${slot.start}-${slot.ganZhi}`}
                  title={`${slot.start} ${slot.name}时（${slot.ganZhi}）· ${slot.tianShenType} · ${slot.tianShenLuck}${slot.nineStar !== undefined ? ` · 九星${slot.nineStar}` : ''}`}
                  onClick={() => setHourSlot(active ? null : index)}
                  style={{
                    border: active ? `1px solid ${palette.seal}` : '1px solid transparent',
                    background: active ? `color-mix(in srgb, ${palette.seal} 10%, transparent)` : 'transparent',
                    borderRadius: 4,
                    padding: '1px 0',
                    cursor: 'pointer',
                    fontSize: 9,
                    lineHeight: 1.25,
                    textAlign: 'center',
                    color: 'var(--dsw-alias-label-primary, #e6e6e6)',
                  }}
                >
                  <span style={{ display: 'block' }}>{slot.ganZhi[0]}</span>
                  <span style={{ display: 'block' }}>{slot.ganZhi[1]}</span>
                  <span style={{ display: 'block', color: luckColor }}>{slot.tianShenLuck}</span>
                </button>
              )
            })}
          </div>
          {hourDetail !== undefined && (
            <div style={{ marginTop: 4, fontSize: 11 }}>
              <div style={{ color: palette.gold }}>
                {hourDetail.start} {hourDetail.name}时（{hourDetail.ganZhi}）· {hourDetail.tianShenType}（{hourDetail.tianShen}，{hourDetail.tianShenLuck}）
                {hourDetail.nineStar !== undefined ? ` · 九星${hourDetail.nineStar}` : ''}
              </div>
              <div style={{ color: palette.yi }}>宜：{hourDetail.yi.join('、')}</div>
              <div style={{ color: palette.ji }}>忌：{hourDetail.ji.join('、')}</div>
            </div>
          )}
        </div>
      )}
      {coverageHint !== null && (
        <div style={{ color: 'var(--dsw-alias-label-tertiary, #7a7a74)', fontSize: 10 }}>{coverageHint}</div>
      )}
      <div style={{ color: 'var(--dsw-alias-label-tertiary, #7a7a74)', fontSize: 11 }}>{almanac.disclaimer}</div>
    </div>
  )
}

// —— 拖动 / 缩放状态（模块级，pointer capture 期间跨事件保持上下文） ——

/** 标题栏「点击 vs 拖动」判定阈值（px）：位移不超过它算点击，超过算拖动。 */
const CLICK_SLOP = 4

const dragState: {
  mode: 'idle' | 'drag' | 'resize'
  startX: number
  startY: number
  baseX: number
  baseY: number
  baseW: number
  baseH: number
  /** 本次拖动是否已超过 CLICK_SLOP（超过后不再当点击处理）。 */
  moved: boolean
  /** 上一次标题栏点击的时间戳（ms），用于识别双击的第二下并吞掉，避免来回切换。 */
  lastClickAt: number
} = { mode: 'idle', startX: 0, startY: 0, baseX: 0, baseY: 0, baseW: 0, baseH: 0, moved: false, lastClickAt: 0 }

/** 把坐标钳进视口：至少保留 60px 宽 / 36px 高在可视区内。 */
function clampPos(x: number, y: number, w: number, h: number): { x: number; y: number } {
  const maxX = window.innerWidth - Math.min(w, 60)
  const maxY = window.innerHeight - Math.min(h, 36)
  return {
    x: Math.max(-(w - 60), Math.min(x, maxX)),
    y: Math.max(0, Math.min(y, maxY)),
  }
}

// —— 最小化太极球与它的功能菜单（0.37.0）——

/**
 * 球的菜单一览：view = 点下去卡片切到的视图，与标题栏「卡」「我」「月」按钮走同一条路。
 * 小结 / 年度回顾 / 年度信是从月历、打卡页进入的次级页面，不单列。
 */
const BALL_MENU_ITEMS: readonly { view: UiState['view']; label: string }[] = [
  { view: 'day', label: '今日黄历' },
  { view: 'month', label: '月历' },
  { view: 'pick', label: '择日' },
  { view: 'checkin', label: '打卡' },
  { view: 'me', label: '我的黄历' },
  { view: 'events', label: '日程' },
]

/** 菜单宽度、单行高度、与球的间距（px）。 */
const BALL_MENU_W = 132
const BALL_MENU_ROW_H = 30
const BALL_MENU_GAP = 8
/** 菜单高度估算（功能行 + 分隔线 + 展开 / 隐藏两行 + 内边距与边框），只用来决定菜单往上弹还是往下弹。 */
const BALL_MENU_H = BALL_MENU_ROW_H * (BALL_MENU_ITEMS.length + 2) + 17

/**
 * 球贴在卡片右上角（也就是原来 ▾ / × 按钮所在的那一角）：
 * 球的 x = 卡片 x + 卡片宽 − 球宽。拖动只改卡片的 geom，球的位置永远由 geom 推导，
 * 所以 geom.x 与球的 x 之间要来回减 / 加这个偏移。
 */
function ballOffsetX(cardWidth: number): number {
  return cardWidth - BALL_SIZE
}

/**
 * 把球整颗钳进视口。不用 clampPos：那条规则按「至少露出 60px」设计，允许卡片有一截出屏，
 * 套到 40px 的球上反而会把球从左边缘推开 20px。
 */
function clampBallPos(x: number, y: number): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(x, window.innerWidth - BALL_SIZE)),
    y: Math.max(0, Math.min(y, window.innerHeight - BALL_SIZE)),
  }
}

/**
 * 球被拖动过之后、卡片从球展开时的落点。球可以停在窗口边角，卡片却比球大得多，
 * 直接沿用球的坐标会把卡片挤出屏幕：横向整卡留 12px 边距；纵向给卡片留出「期望可见高度」——
 * 高度自适应的卡片事先不知道自己多高，取 260px 当够用的下限（拖过握把固定了高度的就用固定值）。
 */
function cardPosFromBall(ballX: number, ballY: number, cardWidth: number, fixedHeight: number | null): { x: number; y: number } {
  const margin = 12
  const wantHeight = fixedHeight ?? Math.min(260, window.innerHeight)
  return {
    x: Math.max(margin, Math.min(ballX - ballOffsetX(cardWidth), window.innerWidth - cardWidth - margin)),
    y: Math.max(0, Math.min(ballY, window.innerHeight - wantHeight - margin)),
  }
}

/** 用户在系统里开了「减少动态效果」时为 true：太极旋转、菜单滑入这类动画一律关掉。 */
function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
}

// —— 浮层面板 ——

/** 打开插件 GitHub 仓库（与宿主 openExternalLink 同实现：window.open + noopener,noreferrer）。 */
function openGithubRepo(): void {
  try { window.open(GITHUB_REPO_URL, '_blank', 'noopener,noreferrer') } catch { /* 宿主拦截新窗口时忽略 */ }
}

/**
 * 「去 GitHub 点个 Star」细条（0.44.0）：黄历面板底部，累计使用满 3 次后才出现。
 * 动作：去点 Star（打开仓库后静默 14 天）/ 以后再说（静默 14 天）/ × 不再提示。
 * 注：window.open 带 noopener 时返回值恒为 null，无法据此判断是否被拦截，所以点击后在本条内
 * 显示仓库地址（可手动复制），不弹全屏遮罩、不做倒计时。
 */
function StarPromptBar({ palette, checkinDays, inquiries }: {
  palette: Palette
  checkinDays: number
  inquiries: number
}): ReactElement | null {
  const [state, setState] = useState<StarPromptState | null>(() => {
    try { return parseStarPromptState(window.localStorage.getItem(STAR_PROMPT_KEY)) } catch { return null }
  })
  const [opened, setOpened] = useState(false)
  const visible = opened || shouldShowStarPrompt(state, { now: Date.now(), checkinDays, inquiries })
  if (!visible) return null
  const persist = (next: StarPromptState): void => {
    setState(next)
    try { window.localStorage.setItem(STAR_PROMPT_KEY, serializeStarPromptState(next)) } catch { /* 配额满时仅本次会话生效 */ }
  }
  const secondary = 'var(--dsw-alias-label-secondary, #9a9a92)'
  const barStyle: CSSProperties = {
    flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
    padding: '5px 12px', borderTop: `1px solid ${palette.revealBorder}`,
    background: `color-mix(in srgb, ${palette.gold} 7%, transparent)`,
    fontSize: 11, position: 'relative', zIndex: 1,
  }
  const smallBtn: CSSProperties = {
    padding: '2px 8px', fontSize: 10, borderRadius: 6, cursor: 'pointer',
    border: `1px solid ${palette.revealBorder}`, background: 'transparent', color: palette.ink,
  }
  if (opened) {
    return (
      <div style={barStyle}>
        <span aria-hidden="true" style={{ color: palette.gold }}>☆</span>
        <span style={{ flex: 1, minWidth: 120, color: palette.ink, lineHeight: 1.5 }}>
          已尝试打开 GitHub，没弹出可手动访问：<span style={{ userSelect: 'text', color: palette.gold }}>{GITHUB_REPO_URL}</span>
        </span>
        <button type="button" onClick={() => { openGithubRepo() }} style={smallBtn}>再试一次</button>
        <button type="button" onClick={() => setOpened(false)} style={smallBtn}>知道了</button>
      </div>
    )
  }
  const openGithub = (): void => {
    openGithubRepo()
    setOpened(true)
    persist(snoozeStarPrompt(Date.now()))
  }
  return (
    <div style={barStyle}>
      <span aria-hidden="true" style={{ color: palette.gold }}>☆</span>
      <span style={{ flex: 1, minWidth: 110, color: palette.ink, lineHeight: 1.5 }}>
        觉得这个小插件还不错？去 GitHub 点个 Star 吧
      </span>
      <button type="button" onClick={openGithub} title={GITHUB_REPO_URL}
        style={{ ...smallBtn, color: palette.gold, borderColor: palette.gold, fontWeight: 600 }}>
        去点 Star ↗
      </button>
      <button type="button" onClick={() => persist(snoozeStarPrompt(Date.now()))} style={smallBtn}>以后再说</button>
      <button type="button" aria-label="不再提示" title="不再提示"
        onClick={() => persist(neverShowStarPrompt())}
        style={{ border: 'none', background: 'transparent', color: secondary, cursor: 'pointer', fontSize: 12, lineHeight: 1, padding: '2px 4px' }}>×</button>
    </div>
  )
}

/**
 * 打卡页定位（0.45.0 陪伴入口）：从日卡或占卜空状态点「写一句 / 缓一缓」时，
 * 打开黄历浮窗的独立打卡页并把滚动定位到心情手账 / 「此刻需要一点安慰」区块。
 * 用独立的轻量 store，不把瞬态塞进会写 localStorage 的 uiStore。
 */
let checkinFocusState: { kind: CheckinFocusKind; nonce: number } | null = null
const checkinFocusListeners = new Set<() => void>()
const checkinFocusStore = {
  subscribe(listener: () => void): () => void {
    checkinFocusListeners.add(listener)
    return () => { checkinFocusListeners.delete(listener) }
  },
  getSnapshot(): { kind: CheckinFocusKind; nonce: number } | null { return checkinFocusState },
  set(kind: CheckinFocusKind | null): void {
    checkinFocusState = kind === null ? null : { kind, nonce: (checkinFocusState?.nonce ?? 0) + 1 }
    for (const listener of checkinFocusListeners) listener()
  },
}

/** 打开黄历浮窗的打卡页并定位到指定区块（同时取消隐藏/最小化）。 */
function openCheckinAt(kind: CheckinFocusKind): void {
  checkinFocusStore.set(kind)
  uiStore.set({ view: 'checkin', minimized: false, hidden: false }, { persist: false })
}

/** 日卡轻入口 / 占卜空状态陪伴入口的小 chip 样式（跟随纸本色板）。 */
function companionChipStyle(palette: Palette): CSSProperties {
  return {
    padding: '2px 9px', fontSize: 10, lineHeight: 1.6, borderRadius: 12, cursor: 'pointer',
    border: `1px solid ${palette.revealBorder}`, background: `color-mix(in srgb, ${palette.gold} 8%, transparent)`,
    color: palette.ink,
  }
}

function AlmanacPanel(): ReactElement {
  const state = useSyncExternalStore(uiStore.subscribe, uiStore.getSnapshot)
  const snap = useSyncExternalStore(almanacStore.subscribe, almanacStore.getSnapshot)
  // 打卡历史（0.15.0）：月视图标已打卡日、月历头显示本月打卡天数。
  const checkinState = useSyncExternalStore(checkinStore.subscribe, checkinStore.getSnapshot)
  const checkinDates = useMemo(() => new Set(checkinState.history ?? []), [checkinState.history])
  // 日历事件（0.18.0）：月历事件点、当日日程、日程页与提醒横幅。
  const calendarState = useSyncExternalStore(calendarStore.subscribe, calendarStore.getSnapshot)
  const myProfileState = useSyncExternalStore(myProfileStore.subscribe, myProfileStore.getSnapshot)
  const reminderBanner = useSyncExternalStore(reminderBannerStore.subscribe, reminderBannerStore.getSnapshot)
  // 近期问卜记录（只用于「去 GitHub 点个 Star」提示条的使用次数门槛；不改变任何盘面逻辑）
  const recentInquiries = useSyncExternalStore(recentInquiryStore.subscribe, recentInquiryStore.getSnapshot)
  const panelRef = useRef<HTMLDivElement | null>(null)
  // 窗口尺寸变化时锚定位置会变，强制重算一次
  const [, resizeTick] = useState(0)
  useEffect(() => {
    const onResize = (): void => resizeTick(n => n + 1)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  // 面板挂载时刷新一次日程：插件激活瞬间 connection 服务可能还没就绪。
  useEffect(() => {
    void calendarStore.refresh().then(() => { pollCalendarReminders() })
    void myProfileStore.refresh()
  }, [])

  const minimized = state.minimized
  const view = state.view
  // 月历游标：默认打开当前月；用户翻月后保持在他看的那一月（不随跨天跳回）。
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() + 1 }
  })
  // 年度回顾游标（0.16.0）：默认当前年，可前后翻看已保留的历史。
  const [yearCursor, setYearCursor] = useState(() => new Date().getFullYear())
  const width = state.geom.w ?? DEF_W
  const height = state.geom.h

  // —— 最小化太极球的菜单状态（0.37.0）——
  // 「菜单开着」只放组件内 state，不进持久化的 uiStore，免得这种瞬态被写进 localStorage。
  const [menuOpen, setMenuOpen] = useState(false)
  const ballRef = useRef<HTMLButtonElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  /** 球在这次最小化期间有没有被拖动过：拖过的话，展开成卡片时要按球的新位置重新落位。 */
  const ballMovedRef = useRef(false)

  // 菜单打开期间：点到别处 / 按 Esc 就收起。浮层容器是 pointer-events:none，点空白处的事件
  // 会直接穿到宿主，所以监听必须挂在 document 的捕获阶段；目标是球或菜单自身时放行。
  useEffect(() => {
    if (!menuOpen) return
    const onDocPointerDown = (event: PointerEvent): void => {
      const target = event.target
      if (target instanceof Node && (ballRef.current?.contains(target) || menuRef.current?.contains(target))) return
      setMenuOpen(false)
    }
    const onDocKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      ballRef.current?.focus({ preventScroll: true }) // 焦点还给球：Esc 之后接着按 Enter 还能再打开
    }
    document.addEventListener('pointerdown', onDocPointerDown, true)
    document.addEventListener('keydown', onDocKeyDown, true)
    return () => {
      document.removeEventListener('pointerdown', onDocPointerDown, true)
      document.removeEventListener('keydown', onDocKeyDown, true)
    }
  }, [menuOpen])

  // 菜单打开后把焦点放到第一个菜单项：↑↓ / Enter 立刻可用。
  useEffect(() => {
    if (!menuOpen) return
    menuRef.current?.querySelector<HTMLButtonElement>('button')?.focus({ preventScroll: true })
  }, [menuOpen])

  // 球 ⇄ 卡片切换的收尾。用 useLayoutEffect：球被拖到窗口边角再展开时，第一帧若按旧 geom 画，
  // 卡片会被画出屏幕，要在浏览器绘制之前就把位置纠正过来。
  useLayoutEffect(() => {
    if (minimized) {
      // 刚收成球：清掉上一轮的拖动标记与双击计时（dragState 是模块级的，标题栏点击也在用）。
      ballMovedRef.current = false
      dragState.lastClickAt = 0
      return
    }
    setMenuOpen(false) // 卡片一展开（含被日程提醒横幅自动拉开），菜单随之消失
    if (!ballMovedRef.current) return
    ballMovedRef.current = false
    const geom = uiStore.getSnapshot().geom
    if (geom.x === null || geom.y === null) return // 球没被动过时 geom 才是 null，这里是保险
    const cardWidth = geom.w ?? DEF_W
    const ball = clampBallPos(geom.x + ballOffsetX(cardWidth), geom.y)
    uiStore.setGeom({ ...geom, ...cardPosFromBall(ball.x, ball.y, cardWidth, geom.h) }, true)
  }, [minimized])

  // 定位两种模式：自由模式（拖过，钳制进视口）优先；锚定模式贴对话内容列右缘
  // （从 dock 锚点向上找第一个 ≥500px 宽的祖先，即对话列），缺失时回退窗口右缘。
  // 最小化时 x / y 是球的左上角：球贴在卡片右上角（见 ballOffsetX），钳制改用「整颗留屏」的 clampBallPos。
  let x: number
  let y: number
  if (state.geom.x !== null && state.geom.y !== null) {
    if (minimized) {
      const ball = clampBallPos(state.geom.x + ballOffsetX(width), state.geom.y)
      x = ball.x
      y = ball.y
    } else {
      const clamped = clampPos(state.geom.x, state.geom.y, width, height ?? 220)
      x = clamped.x
      y = clamped.y
    }
  } else {
    let anchorRight = NaN
    let el: HTMLElement | null = document.getElementById(MARKER_ID)
    while (el !== null && el !== document.body) {
      const rect = el.getBoundingClientRect()
      if (rect.width >= 500) {
        anchorRight = rect.right
        break
      }
      el = el.parentElement
    }
    if (minimized) {
      // 锚定模式下的球：贴对话列右缘（与锚定卡片的右缘对齐），不跑到内容列中间去。
      x = Number.isFinite(anchorRight)
        ? Math.max(12, Math.min(anchorRight - BALL_SIZE, window.innerWidth - BALL_SIZE - 12))
        : window.innerWidth - BALL_SIZE - 20
    } else {
      x = Number.isFinite(anchorRight)
        ? Math.max(12, Math.min(anchorRight - width, window.innerWidth - width - 12))
        : window.innerWidth - width - 20
    }
    y = DEFAULT_TOP
  }

  // —— 拖动（标题栏） ——
  const onHeaderPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0) return
    // ▾/× 按钮不当作拖动把手：这里一旦 setPointerCapture，后续 pointerup 会被
    // 重定向到标题栏，浏览器合成的 click 就落在标题栏而不是按钮上——按钮的
    // onClick 永远不触发。目标命中按钮时直接放行，让 click 正常落在按钮上。
    if (event.target instanceof Element && event.target.closest('button') !== null) return
    const panel = panelRef.current
    if (panel === null) return
    const rect = panel.getBoundingClientRect()
    dragState.mode = 'drag'
    dragState.moved = false
    dragState.startX = event.clientX
    dragState.startY = event.clientY
    dragState.baseX = rect.left
    dragState.baseY = rect.top
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }
  const onHeaderPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (dragState.mode !== 'drag') return
    const dx = event.clientX - dragState.startX
    const dy = event.clientY - dragState.startY
    // 阈值内不移动面板：既避免点击时卡片抖动，也让「点击 / 拖动」判定干净。
    if (!dragState.moved && Math.hypot(dx, dy) <= CLICK_SLOP) return
    dragState.moved = true
    const next = clampPos(
      dragState.baseX + dx,
      dragState.baseY + dy,
      width,
      height ?? 220,
    )
    uiStore.setGeom({ ...uiStore.getSnapshot().geom, x: next.x, y: next.y })
  }
  const onHeaderPointerUp = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (dragState.mode !== 'drag') return
    dragState.mode = 'idle'
    event.currentTarget.releasePointerCapture(event.pointerId)
    if (dragState.moved) {
      uiStore.setGeom({ ...uiStore.getSnapshot().geom }, true) // 拖完落盘
      dragState.lastClickAt = 0
      return
    }
    // 未移动 = 点击（按钮已被 pointerdown 排除）：整行除按钮外均可展开/收起。
    // 双击标题栏同样只切换一次——第一下已切换，300ms 内的第二下直接吞掉，
    // 否则会展开又立刻收起，等于没反应。数据兜底条不参与切换。
    const now = Date.now()
    const isSecond = now - dragState.lastClickAt < 300
    dragState.lastClickAt = isSecond ? 0 : now
    if (!isSecond && snap.data !== null) uiStore.set({ minimized: !minimized }, { persist: true })
  }

  // —— 太极球的拖动与点击（0.37.0）——
  // 球本身就是 <button>，标题栏那套「pointerdown 命中按钮就放行」在这里用不上，所以点击统一在
  // pointerup 里判定（位移没超过 CLICK_SLOP 就算点击）；键盘触发走 onKeyDown。不挂 onClick：
  // 鼠标点击也会合成 click，两条路会各触发一次。
  const onBallPointerDown = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    if (event.button !== 0) return
    const rect = event.currentTarget.getBoundingClientRect()
    dragState.mode = 'drag'
    dragState.moved = false
    dragState.startX = event.clientX
    dragState.startY = event.clientY
    dragState.baseX = rect.left
    dragState.baseY = rect.top
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }
  const onBallPointerMove = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    if (dragState.mode !== 'drag') return
    const dx = event.clientX - dragState.startX
    const dy = event.clientY - dragState.startY
    if (!dragState.moved && Math.hypot(dx, dy) <= CLICK_SLOP) return
    if (!dragState.moved) {
      // 从「可能是点击」变成「确实是拖动」：收起菜单，并记住球挪过（展开卡片时要据此重新落位）
      dragState.moved = true
      ballMovedRef.current = true
      setMenuOpen(false)
    }
    // 拖动只改卡片的 geom：球的 x 减回横向偏移，才是卡片左上角的 x
    const next = clampBallPos(dragState.baseX + dx, dragState.baseY + dy)
    uiStore.setGeom({ ...uiStore.getSnapshot().geom, x: next.x - ballOffsetX(width), y: next.y })
  }
  const onBallPointerUp = (event: ReactPointerEvent<HTMLButtonElement>): void => {
    if (dragState.mode !== 'drag') return
    dragState.mode = 'idle'
    event.currentTarget.releasePointerCapture(event.pointerId)
    if (dragState.moved) {
      uiStore.setGeom({ ...uiStore.getSnapshot().geom }, true) // 拖完落盘
      dragState.lastClickAt = 0
      return
    }
    // 未移动 = 点击 → 开 / 关菜单。pointerdown 调了 preventDefault，焦点不一定会落到按钮上，
    // 这里显式聚焦，键盘才有落点；双击的第二下同样吞掉（第一下已打开，再切一次等于没反应）。
    const now = Date.now()
    const isSecond = now - dragState.lastClickAt < 300
    dragState.lastClickAt = isSecond ? 0 : now
    if (isSecond) return
    event.currentTarget.focus({ preventScroll: true })
    setMenuOpen(open => !open)
  }
  const onBallKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>): void => {
    if (event.key === 'ArrowDown') {
      // ↓ 直接打开菜单（打开后焦点会落到第一项，见上方 effect）
      event.preventDefault()
      setMenuOpen(true)
      return
    }
    if (event.key !== 'Enter' && event.key !== ' ') return
    // 原生 <button> 按 Enter / 空格还会再合成一次 click；球不挂 onClick，所以不会重复触发
    event.preventDefault()
    setMenuOpen(open => !open)
  }

  // —— 缩放（右下角握把） ——
  const onGripPointerDown = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0 || minimized) return
    const panel = panelRef.current
    if (panel === null) return
    const rect = panel.getBoundingClientRect()
    dragState.mode = 'resize'
    dragState.startX = event.clientX
    dragState.startY = event.clientY
    dragState.baseW = rect.width
    dragState.baseH = rect.height
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
  }
  const onGripPointerMove = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (dragState.mode !== 'resize') return
    const nextW = Math.max(MIN_W, Math.min(dragState.baseW + (event.clientX - dragState.startX), window.innerWidth - 24))
    const nextH = Math.max(MIN_H, Math.min(dragState.baseH + (event.clientY - dragState.startY), window.innerHeight - 40))
    uiStore.setGeom({ ...uiStore.getSnapshot().geom, w: nextW, h: nextH })
  }
  const onGripPointerUp = (event: ReactPointerEvent<HTMLDivElement>): void => {
    if (dragState.mode !== 'resize') return
    dragState.mode = 'idle'
    event.currentTarget.releasePointerCapture(event.pointerId)
    uiStore.setGeom({ ...uiStore.getSnapshot().geom }, true) // 缩完落盘
  }

  // 纸本主题（0.13.0）：与占卜视图同一套配色（宣纸黄 + 墨字 + 朱红），按宿主明暗
  // 取浅色 / 夜纸。在面板根节点覆盖 --dsw-* 变量——子树仍全部引用 token，于是
  // 标题栏、正文、月历、打卡区自动跟随，不必逐个组件改色。
  const dark = isDarkTheme()
  const paper = dark ? PAPER_DARK : PAPER_LIGHT
  const paperChrome: CSSProperties = {
    ...paperVars(paper),
    background: paper.bg,
    backgroundImage: PAPER_GRAIN,
    // 浮窗底已是实色宣纸，宿主原有的毛玻璃透不出来，关掉省 GPU
    backdropFilter: 'none',
    WebkitBackdropFilter: 'none',
    boxShadow: dark
      ? `0 0 0 1px ${paper.line2}, 0 10px 28px rgba(0, 0, 0, 0.5)`
      : `0 0 0 1px ${paper.line}, 0 8px 24px rgba(60, 45, 20, 0.14)`,
  }

  // 数据异常兜底：当天计算失败给一条窄提示（面板仍可拖动/关闭）。
  if (snap.data === null) {
    return (
      <div ref={panelRef} style={{ ...panelBaseStyle, ...paperChrome, position: 'absolute', left: x, top: y, width: Math.max(width, 200) }}>
        <div style={headerBarStyle} onPointerDown={onHeaderPointerDown} onPointerMove={onHeaderPointerMove} onPointerUp={onHeaderPointerUp}>
          <span style={{ ...titleStyle, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <AlmanacGlyph size={15} color={paper.red} />
            <span>黄历暂不可用</span>
          </span>
          <button style={iconBtnStyle} onClick={() => uiStore.set({ hidden: true }, { persist: true })} title="隐藏">×</button>
        </div>
      </div>
    )
  }

  // 明暗主题色板：每次渲染按宿主 body 属性现取（主题切换由 MutationObserver 触发重渲染）。
  const palette = paletteFor(dark)

  // 卡片纵向 flex：标题条 + 可滚动正文 + 钉在底部的打卡行（0.4.1——打卡行不再
  // 混在正文流里被滚走/被裁掉，永远可见）。
  const panelStyle: CSSProperties = {
    ...panelBaseStyle,
    ...paperChrome,
    position: 'absolute',
    left: x,
    top: y,
    width,
    display: 'flex',
    flexDirection: 'column',
    ...(minimized
      ? {}
      : height !== null
        ? { height }
        // 高度自适应也要封顶在视口内：内容一多（择日候选、我的黄历表单…）卡片会随内容
        // 长高、被窗口底边裁掉，而正文 overflowY:auto 从未溢出也就无从滚动。封顶后正文
        // 开始滚动，标题条仍固定可见（0.36.2）。
        : { maxHeight: Math.max(MIN_H, window.innerHeight - y - VIEWPORT_GAP) }),
  }

  // —— 最小化 = 太极球（0.37.0）——
  // 外层 wrapper 只负责定位与承载，不裁切（菜单要弹到球外面）；球本体是 <button>，
  // 整颗球既是拖动把手又是菜单开关；菜单是球的兄弟节点（不能放进 <button> 里）。
  if (minimized) {
    const motion = prefersReducedMotion() ? 'none' : undefined
    // 菜单默认右对齐球、往左展开——球贴着对话列右缘是常态，往右弹会出屏；
    // 只有球离左边缘太近、右对齐放不下时才改成左对齐。纵向同理：下方放不下整份菜单就翻到球上方。
    const menuAlignLeft = x + BALL_SIZE - BALL_MENU_W < 8
    const menuOpenUp = y + BALL_SIZE + BALL_MENU_GAP + BALL_MENU_H > window.innerHeight - 8
    const notCheckedIn = checkinState.lastCheckIn !== todayYmd()
    const menuItemStyle: CSSProperties = {
      display: 'flex', alignItems: 'center', width: '100%', height: BALL_MENU_ROW_H, padding: '0 12px',
      border: 'none', borderRadius: 6, background: 'transparent', textAlign: 'left', cursor: 'pointer',
      fontFamily: 'inherit', fontSize: 12, whiteSpace: 'nowrap',
      // 菜单项始终在 DOM 里，靠 menuOpen 翻转 opacity / transform 触发 transition——
      // 不需要 @keyframes（inline style 写不了），也不需要注入 <style>。
      opacity: menuOpen ? 1 : 0,
      transform: menuOpen ? 'none' : 'translateY(-4px)',
      transition: motion === 'none' ? 'none' : 'opacity 150ms ease-out, transform 150ms ease-out',
    }
    /** 菜单项逐个滑入的延迟：打开时按顺序错开，关闭时不等。 */
    const itemDelay = (index: number): string => (menuOpen && motion !== 'none' ? `${index * 18}ms` : '0ms')
    /** 点菜单项 = 收起菜单 + 以指定状态展开卡片（和标题栏「卡」「我」按钮做的是同一件事）。 */
    const openCard = (next: Partial<UiState>): void => {
      setMenuOpen(false)
      uiStore.set({ ...next, minimized: false }, { persist: true })
    }
    return (
      <div style={{
        ...NO_DRAG, ...paperVars(paper),
        position: 'absolute', left: x, top: y, width: BALL_SIZE, height: BALL_SIZE, pointerEvents: 'auto',
      }}>
        <button
          ref={ballRef}
          type="button"
          aria-label="黄历功能菜单"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          title="点击展开功能菜单 · 拖动可移动位置"
          onPointerDown={onBallPointerDown}
          onPointerMove={onBallPointerMove}
          onPointerUp={onBallPointerUp}
          onKeyDown={onBallKeyDown}
          style={{
            ...panelBaseStyle, ...paperChrome,
            position: 'relative', zIndex: 1,
            width: BALL_SIZE, height: BALL_SIZE, padding: 0, border: 'none', borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            // 圆形之外不裁切：未打卡小红点要探出球的边缘
            overflow: 'visible',
            color: paper.ink, cursor: 'pointer', userSelect: 'none', touchAction: 'none',
          }}
        >
          {/* 太极随菜单开合转 180°：挂载后一直都在，transform 一变 transition 就生效 */}
          <span style={{ display: 'inline-flex', transform: menuOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: motion === 'none' ? 'none' : 'transform 240ms ease' }}>
            <AlmanacGlyph size={28} color={paper.red} />
          </span>
          {notCheckedIn && (
            // 今日未打卡的提示：替代原来最小化标题条上「卡」按钮的朱红
            <span aria-hidden="true" style={{ position: 'absolute', top: 1, right: 1, width: 9, height: 9, borderRadius: '50%', background: paper.red, boxShadow: `0 0 0 1.5px ${paper.bg}` }} />
          )}
        </button>
        <div
          ref={menuRef}
          role="menu"
          aria-label="黄历功能"
          onBlur={(event) => {
            // Tab 把焦点移出「菜单 + 球」之外时收起（焦点在两者之间移动不算）
            const next = event.relatedTarget
            if (next instanceof Node && (event.currentTarget.contains(next) || ballRef.current?.contains(next))) return
            setMenuOpen(false)
          }}
          onKeyDown={(event) => {
            // ↑ ↓ 在菜单项之间循环移动焦点；焦点不在任何一项上时，↓ 落到第一项、↑ 落到最后一项
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
            event.preventDefault()
            const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'))
            const index = items.indexOf(document.activeElement as HTMLButtonElement)
            const step = event.key === 'ArrowDown' ? 1 : -1
            const nextIndex = index < 0 ? (step > 0 ? 0 : items.length - 1) : (index + step + items.length) % items.length
            items[nextIndex]?.focus({ preventScroll: true })
          }}
          style={{
            position: 'absolute', zIndex: 2, width: BALL_MENU_W, padding: 4,
            ...(menuAlignLeft ? { left: 0 } : { right: 0 }),
            ...(menuOpenUp ? { bottom: BALL_SIZE + BALL_MENU_GAP } : { top: BALL_SIZE + BALL_MENU_GAP }),
            border: `1px solid ${paper.line2}`, borderRadius: 10, background: paper.bg, backgroundImage: PAPER_GRAIN,
            boxShadow: dark ? '0 10px 28px rgba(0, 0, 0, 0.5)' : '0 8px 24px rgba(60, 45, 20, 0.18)',
            color: paper.ink,
            // 关着时 visibility:hidden —— 菜单项是 <button>，隐藏后不再可聚焦，也不会被读屏读到
            opacity: menuOpen ? 1 : 0,
            transform: menuOpen ? 'none' : 'translateY(-4px)',
            visibility: menuOpen ? 'visible' : 'hidden',
            pointerEvents: menuOpen ? 'auto' : 'none',
            transition: motion === 'none' ? 'none' : 'opacity 150ms ease-out, transform 150ms ease-out',
          }}
        >
          {BALL_MENU_ITEMS.map((item, index) => (
            <button
              key={item.view}
              type="button"
              role="menuitem"
              style={{
                ...menuItemStyle,
                // 当前视图对应的项用旧金高亮，与标题栏「卡」「我」按钮选中态同一套色
                color: view === item.view ? paper.gold : paper.ink2,
                fontWeight: view === item.view ? 600 : 400,
                transitionDelay: itemDelay(index),
              }}
              onClick={() => { openCard({ view: item.view }) }}
            >
              {item.label}
              {item.view === 'checkin' && notCheckedIn && (
                <span aria-hidden="true" style={{ marginLeft: 'auto', width: 6, height: 6, borderRadius: '50%', background: paper.red }} />
              )}
            </button>
          ))}
          <div role="separator" style={{ height: 1, margin: '3px 8px', background: paper.line }} />
          <button type="button" role="menuitem" style={{ ...menuItemStyle, color: paper.ink2, transitionDelay: itemDelay(BALL_MENU_ITEMS.length) }} onClick={() => { openCard({}) }}>
            展开
          </button>
          <button type="button" role="menuitem" style={{ ...menuItemStyle, color: paper.ink2, transitionDelay: itemDelay(BALL_MENU_ITEMS.length + 1) }} onClick={() => { setMenuOpen(false); uiStore.set({ hidden: true }, { persist: true }) }}>
            隐藏
          </button>
        </div>
      </div>
    )
  }

  return (
    <div ref={panelRef} style={panelStyle}>
      {/* 背景装饰（0.23.1）：CC0 竖幅古画整卡铺底（cover，自下而上显现），不再留下半截空白 */}
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', borderRadius: 'inherit', pointerEvents: 'none', zIndex: 0 }}>
        <img
          alt=""
          src={ART_IMAGES.landscape}
          style={{
            position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 40%',
            opacity: dark ? 0.13 : 0.17,
            filter: dark
              ? 'sepia(0.35) saturate(0.6) brightness(1.45) contrast(0.9)'
              : 'sepia(0.25) saturate(0.75) contrast(0.95)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 22%, rgba(0,0,0,0.9) 60%, rgba(0,0,0,0.95) 100%)',
            maskImage: 'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.45) 22%, rgba(0,0,0,0.9) 60%, rgba(0,0,0,0.95) 100%)',
          }}
        />
      </div>
      {/* 标题栏：拖动把手 + 点击/双击整行展开收起 + 最小化/关闭 */}
      <div
        style={headerBarStyle}
        title="点击或双击收起为太极球 · 拖动可移动位置"
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={onHeaderPointerUp}
      >
        <span style={{ ...titleStyle, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <AlmanacGlyph size={15} color={palette.seal} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {view === 'checkin'
              ? '黄历 · 打卡'
              : view === 'pick'
              ? '黄历 · 择日工作台'
              : view === 'me'
              ? '黄历 · 我的黄历'
              : view === 'events'
              ? '黄历 · 日程'
              : view === 'summary'
                ? `黄历 · ${monthCursor.year}年${monthCursor.month}月 小结`
                : view === 'letter'
                  ? `黄历 · ${yearCursor}年 年度信`
                  : view === 'year'
                    ? `黄历 · ${yearCursor}年 回顾`
                    : view === 'month'
                      ? `黄历 · ${monthCursor.year}年${monthCursor.month}月`
                      : snap.viewingToday
                        ? `今日黄历 · ${snap.data.lunarText.replace(/^[^(]*\(/, '').replace(/\)/, '')}`
                        : `黄历 · ${snap.dateText.slice(5)} 回看`}
          </span>
        </span>
        <span style={{ flex: 1 }} />
        {/* 回看历史日期时才出现"今"按钮，平时不占位 */}
        {view === 'day' && !snap.viewingToday && (
          <button
            style={iconBtnStyle}
            title="回到今天"
            onClick={(event) => {
              event.stopPropagation()
              almanacStore.reset()
            }}
          >今</button>
        )}
        {/* 打卡页入口（0.36.0）：任意视图（含最小化为标题条时）一键直达；今日未打卡时朱红提示 */}
        <button
          style={view === 'checkin'
            ? { ...iconBtnStyle, color: palette.gold, fontWeight: 700 }
            : checkinState.lastCheckIn !== todayYmd() ? { ...iconBtnStyle, color: palette.seal, fontWeight: 700 } : iconBtnStyle}
          title={checkinState.lastCheckIn === todayYmd() ? '今日已打卡 · 打开打卡页' : '今日未打卡 · 打开打卡页'}
          aria-label="打开打卡页"
          onClick={(event) => {
            event.stopPropagation()
            uiStore.set({ view: view === 'checkin' ? 'day' : 'checkin', minimized: false }, { persist: false })
          }}
        >卡</button>
        {/* 我的黄历入口（0.32.0）：查看本人/亲友与今日关系、编辑档案 */}
        <button
          style={view === 'me' ? { ...iconBtnStyle, color: palette.gold, fontWeight: 700 } : iconBtnStyle}
          title="我的黄历：设置本人出生信息与亲友生肖，查看每日与你的关系"
          aria-label="打开我的黄历"
          onClick={(event) => {
            event.stopPropagation()
            uiStore.set({ view: view === 'me' ? 'day' : 'me', minimized: false }, { persist: false })
          }}
        >我</button>
        <button
          style={iconBtnStyle}
          title={view === 'month' ? '回到今日' : (view === 'year' || view === 'events' || view === 'summary' || view === 'letter' || view === 'pick' || view === 'checkin') ? '返回月历' : '查看月历'}
          onClick={(event) => {
            event.stopPropagation()
            uiStore.set({ view: view === 'month' ? 'day' : 'month' }, { persist: true })
          }}
        >{view === 'month' ? '日' : '月'}</button>
        <button
          style={iconBtnStyle}
          title="收起为太极球（点击标题栏任意处也可以；点球出功能菜单）"
          aria-expanded={!minimized}
          aria-label="收起为太极球"
          onClick={(event) => {
            event.stopPropagation()
            uiStore.set({ minimized: !minimized }, { persist: true })
          }}
        >▾</button>
        <button
          style={iconBtnStyle}
          title="隐藏（会话标题栏「黄历」按钮可再打开）"
          onClick={(event) => {
            event.stopPropagation()
            uiStore.set({ hidden: true }, { persist: true })
          }}
        >×</button>
      </div>
      {/* 正文：最小化时只留标题条；展开时卡片正文 + 打卡区（同在滚动区内，
          卡片被用户缩矮时打卡区随正文滚动可达，不会被 overflow:hidden 裁掉） */}
      {/* 日程提醒横幅（0.18.0）：系统通知不可用/被拒时的卡片内兜底 */}
      {!minimized && reminderBanner !== null && (
        <div style={{
          flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6, padding: '4px 10px',
          background: `color-mix(in srgb, ${palette.seal} 10%, transparent)`,
          borderBottom: `1px solid ${palette.revealBorder}`, fontSize: 11,
          position: 'relative', zIndex: 1,
        }}>
          <span style={{ color: palette.seal }}>⏰</span>
          <span style={{ flex: 1, color: palette.ink }}>{reminderBanner}</span>
          <button
            onClick={() => reminderBannerStore.clear()}
            title="关闭提醒"
            style={{ border: 'none', background: 'transparent', color: 'var(--dsw-alias-label-secondary, #b5b1a9)', cursor: 'pointer', fontSize: 12, lineHeight: 1, padding: 0 }}
          >×</button>
        </div>
      )}
      {/* 正文（flex:1 滚动区）+ 钉底的打卡行（flexShrink:0，永远可见；运势面超高时行内滚动） */}
      {!minimized && (
        <div style={view === 'day'
          ? { ...bodyStyle, flex: '1 1 auto', minHeight: 40, overflowY: 'auto', position: 'relative', zIndex: 1 }
          : { flex: '1 1 auto', minHeight: 40, overflowY: 'auto', position: 'relative', zIndex: 1 }}>
          {view === 'checkin'
            ? (
              <CheckinView
                palette={palette}
                onBack={() => uiStore.set({ view: 'day' }, { persist: false })}
                onOpenSummary={() => {
                  const now = new Date()
                  setMonthCursor({ year: now.getFullYear(), month: now.getMonth() + 1 })
                  uiStore.set({ view: 'summary' }, { persist: false })
                }}
                onOpenYear={() => {
                  setYearCursor(new Date().getFullYear())
                  uiStore.set({ view: 'year' }, { persist: false })
                }}
              />
            )
            : view === 'pick'
            ? (
              <PickWorkbenchView
                palette={palette}
                myProfile={myProfileState.profile}
                onBack={() => uiStore.set({ view: 'month' }, { persist: false })}
                onOpenProfile={() => uiStore.set({ view: 'me' }, { persist: false })}
              />
            )
            : view === 'me'
            ? (
              <MyAlmanacView
                palette={palette}
                snapshot={myProfileState}
                onBack={() => uiStore.set({ view: 'day' }, { persist: false })}
              />
            )
            : view === 'events'
            ? (
              <EventsView
                palette={palette}
                snapshot={calendarState}
                onBack={() => uiStore.set({ view: 'month' }, { persist: false })}
              />
            )
            : view === 'summary'
              ? (
                <MonthSummaryView
                  cursor={monthCursor}
                  history={checkinState.history ?? []}
                  palette={palette}
                  onShiftMonth={(delta) => setMonthCursor(prev => shiftMonth(prev.year, prev.month, delta))}
                  onBack={() => uiStore.set({ view: 'month' }, { persist: false })}
                />
              )
              : view === 'letter'
                ? (
                  <YearLetterView
                    year={yearCursor}
                    history={checkinState.history ?? []}
                    palette={palette}
                    onBack={() => uiStore.set({ view: 'year' }, { persist: false })}
                  />
                )
                : view === 'year'
                  ? (
                    <YearReviewView
                      year={yearCursor}
                      history={checkinState.history ?? []}
                      palette={palette}
                      onShiftYear={(delta) => setYearCursor(prev => prev + delta)}
                      onOpenLetter={() => uiStore.set({ view: 'letter' }, { persist: false })}
                      onBack={() => uiStore.set({ view: 'month' }, { persist: false })}
                    />
                  )
                  : view === 'month'
                    ? (
                      <MonthView
                        cursor={monthCursor}
                        onShift={(delta) => setMonthCursor(prev => shiftMonth(prev.year, prev.month, delta))}
                        onPick={(date) => {
                          almanacStore.select(date)
                          // 选中即切回日视图；view 不落盘，下次打开仍默认今日
                          uiStore.set({ view: 'day' }, { persist: false })
                        }}
                        onOpenYear={() => {
                          setYearCursor(new Date().getFullYear())
                          uiStore.set({ view: 'year' }, { persist: false })
                        }}
                        onOpenSummary={() => uiStore.set({ view: 'summary' }, { persist: false })}
                        onOpenEvents={() => uiStore.set({ view: 'events' }, { persist: false })}
                        onOpenPick={() => uiStore.set({ view: 'pick' }, { persist: false })}
                        palette={palette}
                        today={todayYmd()}
                        checkinDates={checkinDates}
                        events={calendarState.events}
                        myProfile={myProfileState.profile}
                      />
                    )
                    : (
                      <AlmanacCardBody
                        almanac={snap.data}
                        palette={palette}
                        showDev={state.developerView}
                        events={eventsOnDate(calendarState.events, snap.data.date)}
                        myProfile={myProfileState.profile}
                      />
                    )}
        </div>
      )}
      {/* 打卡区只在"今天"出现：打卡/今日运势只对当天成立，回看历史日期时藏起来，
          避免出现"给 12 月 5 日打卡"这种无意义操作 */}
      {!minimized && view === 'day' && snap.viewingToday && (
        <div style={{ padding: '0 14px 10px', flexShrink: 0, overflowY: 'auto', maxHeight: '62%', position: 'relative', zIndex: 1 }}>
          <CheckInSection almanac={snap.data} palette={palette} />
        </div>
      )}
      {/* 0.45.0 陪伴轻入口：不用先点「卡」再往下翻，日卡上就能去写一句手账或看「此刻需要一点安慰」 */}
      {!minimized && view === 'day' && snap.viewingToday && (
        <div style={{
          padding: '0 14px 9px', flexShrink: 0, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
          fontSize: 11, position: 'relative', zIndex: 1,
        }}>
          <span style={{ color: 'var(--dsw-alias-label-secondary, #9a9a92)' }}>今天过得怎么样？</span>
          <button type="button" onClick={() => { openCheckinAt('journal') }} title="打开心情手账，写一句今天"
            style={companionChipStyle(palette)}>写一句</button>
          <button type="button" onClick={() => { openCheckinAt('comfort') }} title="打开「此刻需要一点安慰」：古人的一句话 / 缓一缓呼吸"
            style={companionChipStyle(palette)}>缓一缓</button>
        </div>
      )}
      {!minimized && (
        <StarPromptBar
          palette={palette}
          checkinDays={totalCheckIns(checkinState)}
          inquiries={recentInquiries.length}
        />
      )}
      {!minimized && (
        <div style={gripStyle} onPointerDown={onGripPointerDown} onPointerMove={onGripPointerMove} onPointerUp={onGripPointerUp} />
      )}
    </div>
  )
}

// —— 每日打卡（0.4.0）：点击翻开今日运势 + 连续计数 + 每日一句古语 ——

const checkinBtnStyle: CSSProperties = {
  border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
  background: 'transparent',
  color: 'var(--dsw-alias-label-primary, #e6e6e6)',
  borderRadius: 'var(--dsw-radius-sm, 8px)',
  padding: '4px 20px',
  fontSize: 12,
  cursor: 'pointer',
}

const checkinBtnDoneStyle: CSSProperties = {
  ...checkinBtnStyle,
  opacity: 0.55,
  cursor: 'default',
}

const checkinChipStyle: CSSProperties = {
  border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
  background: 'transparent',
  color: 'var(--dsw-alias-label-secondary, #9a9a92)',
  borderRadius: 'var(--dsw-radius-sm, 8px)',
  padding: '1px 8px',
  fontSize: 11,
  cursor: 'pointer',
  lineHeight: 1.6,
}

const revealStyle: CSSProperties = {
  marginTop: 8,
  padding: '10px 10px 9px',
  borderRadius: 'var(--dsw-radius-sm, 8px)',
  textAlign: 'center',
}

const revealSecondaryStyle: CSSProperties = {
  fontSize: 11,
  color: 'var(--dsw-alias-label-secondary, #9a9a92)',
}

/**
 * 打卡区：未打卡显示按钮；打卡后翻开运势面，再点按钮可单独收起（三档折叠的中间档）。
 *
 * dedicated（0.36.0）：用于独立「打卡」页——已打卡时**始终展示**运势面（不受日卡里的
 * 「收起运势面」状态影响），按钮只负责打卡、不再折叠；日卡底部保持原有三档折叠行为。
 */
function CheckInSection({ almanac, palette, dedicated }: { almanac: AlmanacDay; palette: Palette; dedicated?: boolean }): ReactElement {
  const state = useSyncExternalStore(checkinStore.subscribe, checkinStore.getSnapshot)
  const uiState = useSyncExternalStore(uiStore.subscribe, uiStore.getSnapshot)
  const [editingZodiac, setEditingZodiac] = useState(false)
  const dateStr = almanac.date
  const checked = state.lastCheckIn === dateStr
  // 翻开面可见性：独立页已打卡即展开；日卡里已打卡且当天未被用户手动收起。
  const panelOpen = checked && (dedicated === true || uiState.revealCollapsedDate !== dateStr)

  // 面板收起时不计算运势，避免每次渲染都白算一遍完整黄历。
  const fortune = panelOpen ? dailyFortune(undefined, state.zodiac) : null
  const milestone = panelOpen ? milestoneFor(state.streak) : undefined
  const quote = dailyQuote(dateStr)
  const countdown = jieQiCountdown(almanac)
  // 设了生肖时 advice[0] 是冲煞/无冲提示行（fortune-daily 保证生成）。
  const clashLine = fortune !== null && state.zodiac !== undefined ? (fortune.advice[0] ?? '') : ''
  // 打卡记录小结（0.15.0）：本月 / 累计天数，来自本地 history（旧状态回退兼容）。
  const history = state.history ?? []
  const dateParts = dateStr.split('-')
  const monthCount = checkInsInMonth(history, Number(dateParts[0]), Number(dateParts[1]))
  const totalCount = totalCheckIns(state)
  // 节气 / 节日小提示（0.15.0）：当天恰逢节气或传统节日时在翻开面点一句，纯展示不解读。
  const occasionParts: string[] = []
  if (almanac.jieQi !== '') occasionParts.push(`节气 · ${almanac.jieQi}`)
  const festivalNames = [...almanac.festivals, ...almanac.otherFestivals]
  if (festivalNames.length > 0) occasionParts.push(festivalNames.join('、'))
  else if ((almanac.folkFestivals ?? []).length > 0) occasionParts.push((almanac.folkFestivals ?? []).map(item => item.name).join('、'))
  const occasion = occasionParts.join(' · ')

  const handleButtonClick = (): void => {
    if (!checked) {
      checkinStore.checkIn(dateStr)
      return
    }
    // 独立页：已打卡后按钮不再折叠（运势面常显）
    if (dedicated === true) return
    // 日卡：已打卡后按钮变成翻开面的收起/展开开关（跨天自动恢复展开）。
    uiStore.set({ revealCollapsedDate: panelOpen ? dateStr : undefined }, { persist: true })
  }

  return (
    <div style={{ borderTop: dedicated === true ? 'none' : '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.16))', marginTop: dedicated === true ? 0 : 10, paddingTop: dedicated === true ? 0 : 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          style={checked ? checkinBtnDoneStyle : checkinBtnStyle}
          title={checked ? (dedicated === true ? '今日已打卡' : panelOpen ? '收起运势面' : '展开运势面') : '翻开今日运势'}
          onClick={handleButtonClick}
        >{checked ? (dedicated === true ? '今日已打卡 ✓' : panelOpen ? '今日已打卡 ✓ ▾' : '今日已打卡 ✓ ▸') : '打 卡'}</button>
        <span style={{ flex: 1 }} />
        {totalCount > 0 && (
          <span style={revealSecondaryStyle}>
            {effectiveStreak(state, todayYmd()) > 0 ? `已连续 ${effectiveStreak(state, todayYmd())} 天 · ` : ''}累计 {totalCount} 天
          </span>
        )}
      </div>
      {panelOpen && fortune !== null && (
        <div style={{ ...revealStyle, background: `color-mix(in srgb, ${palette.revealBg} 78%, transparent)`, border: `1px solid ${palette.revealBorder}` }}>
          {/* 签文纸面：§ 用朱印色，等级字用墨色，不按吉凶变色（印章只管仪式感） */}
          <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 6, color: palette.ink }}>
            <span style={{ color: palette.seal }}>§ </span>
            {fortune.rating}
            <span style={{ color: palette.seal }}> §</span>
          </div>
          <div style={{ ...revealSecondaryStyle, color: palette.gold }}>{fortune.stars} {fortune.score}/5</div>
          <div style={{ ...revealSecondaryStyle, marginTop: 2 }}>黄历因子 + 确定性评分 · 同日同结果</div>
          {(fortune.rating === '低调行事' || fortune.rating === '谨慎为上') && (
            <div style={{ marginTop: 4, fontSize: 11, lineHeight: 1.6, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
              黄历今天偏「守」，只是传统宜忌的整理；你若只打算推进一件小事，先做十分钟也无妨。
            </div>
          )}
          {clashLine !== '' && (
            <div style={{ marginTop: 4, fontSize: 11, color: fortune.score <= 2 ? palette.ji : palette.ink }}>{clashLine}</div>
          )}
          <div style={{ marginTop: 6, fontSize: 12, color: 'var(--dsw-alias-label-primary, #e6e6e6)' }}>
            <span style={{ color: palette.yi }}>宜</span> {shortList(almanac.yi, 3)}
            {'　'}<span style={{ color: palette.ji }}>忌</span> {shortList(almanac.ji, 3)}
          </div>
          <div style={{ marginTop: 2, ...revealSecondaryStyle }}>
            吉时 {luckyHoursText(almanac)}
            {countdown !== null && (
              <span style={countdown.imminent ? { color: palette.gold } : undefined}> · {countdown.text}</span>
            )}
          </div>
          {occasion !== '' && (
            <div style={{ marginTop: 6, fontSize: 11, color: palette.gold }}>{occasion}</div>
          )}
          {/* 今日物候（0.16.0）：来自 lunar-javascript 的 72 候表，纯展示 */}
          {typeof almanac.wuHou === 'string' && almanac.wuHou !== '' && (
            <div style={{ marginTop: 4, ...revealSecondaryStyle }}>今日物候：{almanac.wuHou}</div>
          )}
          {milestone !== undefined && (
            <div style={{ marginTop: 6, fontSize: 12, color: palette.gold }}>
              {milestone.label} ·「{milestone.quote}」（{milestone.source}）
            </div>
          )}
          <div style={{ marginTop: 6, fontSize: 11, color: palette.ink }}>「{quote.text}」—— {quote.source}</div>
          <div style={{ marginTop: 6, ...revealSecondaryStyle }}>
            累计 {totalCount} 天 · 本月 {monthCount} 天{effectiveStreak(state, dateStr) > 0 ? ` · 最近连续 ${effectiveStreak(state, dateStr)} 天` : ''} · 记录在本机
          </div>
          {state.zodiac !== undefined && !editingZodiac && (
            <div style={{ marginTop: 4 }}>
              <button style={checkinChipStyle} onClick={() => setEditingZodiac(true)}>生肖联动：属{state.zodiac}（更改）</button>
            </div>
          )}
          {(state.zodiac === undefined || editingZodiac) && (
            <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 4, justifyContent: 'center', alignItems: 'center' }}>
              <span style={revealSecondaryStyle}>生肖联动（冲煞提示，记在本机）：</span>
              {ZODIAC_LIST.map(zodiac => (
                <button
                  key={zodiac}
                  style={{ ...checkinChipStyle, ...(state.zodiac === zodiac ? { color: palette.seal, borderColor: palette.seal } : {}) }}
                  onClick={() => { checkinStore.setZodiac(zodiac); setEditingZodiac(false) }}
                >{zodiac}</button>
              ))}
              {editingZodiac && state.zodiac !== undefined && (
                <button
                  style={checkinChipStyle}
                  onClick={() => { checkinStore.setZodiac(undefined); setEditingZodiac(false) }}
                >不联动</button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// —— 心情手账与未来信 store（0.43.0 候选）：服务端文件 + localStorage 缓存，双向合并、模型工具不可见 ——

const JOURNAL_CACHE_KEY = 'dsh-almanac-journal-cache-v1'

interface ClientJournalState { entries: JournalEntry[]; letters: FutureLetter[] }

function readJournalCache(): ClientJournalState {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(JOURNAL_CACHE_KEY) ?? 'null')
    if (typeof parsed !== 'object' || parsed === null) return { entries: [], letters: [] }
    const p = parsed as { entries?: unknown; letters?: unknown }
    return {
      entries: mergeJournalEntries([], Array.isArray(p.entries) ? p.entries as JournalEntry[] : []),
      letters: mergeFutureLetters([], Array.isArray(p.letters) ? p.letters as FutureLetter[] : []),
    }
  } catch {
    return { entries: [], letters: [] }
  }
}

let journalData: ClientJournalState = readJournalCache()
let journalSyncNote = '手账只保存在你的本机（本机文件 + 缓存），模型工具读不到它。'
const journalListeners = new Set<() => void>()
let journalSeq = 0

function applyJournalData(next: ClientJournalState): void {
  journalData = next
  try { window.localStorage.setItem(JOURNAL_CACHE_KEY, JSON.stringify(next)) } catch { /* 配额满时仅本次会话 */ }
  for (const listener of journalListeners) listener()
}

/** 把服务端返回的列表与当前本地列表按「并集 + updatedAt 新者胜 / openedAt 保留」合并，避免响应在途时本地新写入被覆盖。 */
function applyRemoteJournalPayload(value: unknown): void {
  const v = (typeof value === 'object' && value !== null ? value : {}) as { entries?: unknown; letters?: unknown }
  const remoteEntries = Array.isArray(v.entries) ? v.entries as JournalEntry[] : []
  const remoteLetters = Array.isArray(v.letters) ? v.letters as FutureLetter[] : []
  applyJournalData({
    entries: mergeJournalEntries(remoteEntries, journalData.entries),
    letters: mergeFutureLetters(remoteLetters, journalData.letters),
  })
}

/** 异步推送到服务端 `/almanac-journal`；序号 journalSeq 防旧响应覆盖新操作。 */
async function pushJournalRpc(endpoint: string, payload: Record<string, unknown>, expectedSeq?: number): Promise<void> {
  const rpc = calendarRpc()
  const seq = expectedSeq ?? ++journalSeq
  if (rpc === null) {
    if (journalSyncNote !== '未连接服务端（宿主较旧或未重启）：当前手账暂只保存在本页浏览器缓存中。') {
      journalSyncNote = '未连接服务端（宿主较旧或未重启）：当前手账暂只保存在本页浏览器缓存中。'
      for (const listener of journalListeners) listener()
    }
    return
  }
  try {
    const res = await rpc.call('/almanac-journal', endpoint, payload)
    if (res.ok !== true || seq !== journalSeq) return
    applyRemoteJournalPayload(res.value)
    if (journalSyncNote !== '已保存到本机手账文件 almanac-journal.json（仅你本机可读，模型工具不会自动读取）。') {
      journalSyncNote = '已保存到本机手账文件 almanac-journal.json（仅你本机可读，模型工具不会自动读取）。'
      for (const listener of journalListeners) listener()
    }
  } catch {
    journalSyncNote = '服务端手账文件同步失败：本次内容已保存在本页缓存中，下次打开打卡页会自动合并重试。'
    for (const listener of journalListeners) listener()
  }
}

/** 打开打卡页时双向合并：localStorage 里的历史手账迁入服务端，服务端的手账带回本地。 */
async function syncJournalFromServer(): Promise<void> {
  const seq = ++journalSeq
  await pushJournalRpc('merge', { entries: journalData.entries, letters: journalData.letters }, seq)
}

function sortLettersClient(list: FutureLetter[]): FutureLetter[] {
  return mergeFutureLetters([], list)
}

const journalStore = {
  subscribe(listener: () => void): () => void {
    journalListeners.add(listener)
    return () => { journalListeners.delete(listener) }
  },
  getSnapshot(): ClientJournalState { return journalData },
  getSyncNote(): string { return journalSyncNote },
  saveEntry(entry: JournalEntry): void {
    const cleaned = validateJournalEntry(entry)
    if (cleaned === null) return
    applyJournalData({ entries: upsertJournalEntry(journalData.entries, cleaned, cleaned.date), letters: journalData.letters })
    void pushJournalRpc('upsertEntry', { entry: cleaned })
  },
  deleteEntry(date: string): void {
    applyJournalData({ entries: journalData.entries.filter(e => e.date !== date), letters: journalData.letters })
    void pushJournalRpc('deleteEntry', { date })
  },
  saveLetter(letter: FutureLetter): void {
    const next = sortLettersClient([...journalData.letters.filter(l => l.id !== letter.id), letter])
    applyJournalData({ entries: journalData.entries, letters: next })
    void pushJournalRpc('saveLetter', { letter })
  },
  markLetterOpened(id: string): void {
    const nowIso = new Date().toISOString()
    const next = journalData.letters.map(l => (l.id === id ? { ...l, openedAt: l.openedAt ?? nowIso } : l))
    applyJournalData({ entries: journalData.entries, letters: next })
    void pushJournalRpc('markLetterOpened', { id })
  },
  deleteLetter(id: string): void {
    applyJournalData({ entries: journalData.entries, letters: journalData.letters.filter(l => l.id !== id) })
    void pushJournalRpc('deleteLetter', { id })
  },
}

/** 单条手账编辑器（外层用 key=date+updatedAt 控制挂载版本：外部同步更新时才重挂载，打字过程绝不丢焦点）。 */
function JournalEditor(props: {
  palette: Palette
  date: string
  initial?: JournalEntry
  isToday: boolean
  onBackToToday: () => void
}): ReactElement {
  const [mood, setMood] = useState<string[]>(props.initial?.mood ?? [])
  const [event, setEvent] = useState<string>(props.initial?.event ?? '')
  const [need, setNeed] = useState<string>(props.initial?.need ?? '')
  const [saved, setSaved] = useState(false)
  const secondary = 'var(--dsw-alias-label-secondary, #6b7280)'
  const chipBase: CSSProperties = {
    padding: '3px 9px', fontSize: 11, borderRadius: 14, cursor: 'pointer',
    border: `1px solid ${props.palette.revealBorder}`, background: 'transparent', color: secondary,
  }
  const chipActive: CSSProperties = { borderColor: props.palette.seal, color: props.palette.seal, fontWeight: 600 }

  const toggleMood = (m: string): void => {
    setMood(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m].slice(-4))
  }

  const handleSave = (): void => {
    const candidate = {
      date: props.date, mood, event, ...(need !== '' ? { need } : {}), updatedAt: new Date().toISOString(),
    }
    const cleaned = validateJournalEntry(candidate)
    if (cleaned === null) {
      journalStore.deleteEntry(props.date)
    } else {
      journalStore.saveEntry(cleaned)
    }
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1800)
  }

  const handleClear = (): void => {
    if (!props.initial) {
      setMood([]); setEvent(''); setNeed('')
      return
    }
    if (!window.confirm(`确定清空 ${props.date} 这一天的手账吗？\n建议先点下方「导出手账备份 JSON」留存一份。`)) return
    journalStore.deleteEntry(props.date)
    setMood([]); setEvent(''); setNeed('')
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
        <div style={{ fontSize: 12, fontWeight: 600 }}>
          {props.isToday ? '今天的心情手账' : `修改 ${props.date} 的手账`}
          <span style={{ fontWeight: 400, fontSize: 10, color: secondary, marginLeft: 6 }}>（选填，写一句也算）</span>
        </div>
        {!props.isToday && (
          <button type="button" style={{ ...chipBase, fontSize: 10 }} onClick={props.onBackToToday}>回到今天</button>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
        {MOOD_OPTIONS.map(m => (
          <button
            key={m}
            type="button"
            aria-pressed={mood.includes(m)}
            style={mood.includes(m) ? { ...chipBase, ...chipActive } : chipBase}
            onClick={() => toggleMood(m)}
          >{m}</button>
        ))}
      </div>

      <textarea
        value={event}
        onChange={e => setEvent(e.target.value)}
        maxLength={JOURNAL_EVENT_MAX}
        rows={3}
        placeholder="今天有什么放不下的事？想到哪写到哪，不用组织语言…（只保存在你自己的电脑上）"
        aria-label="手账正文"
        style={{
          width: '100%', boxSizing: 'border-box', padding: '7px 9px', fontSize: 12, lineHeight: 1.65,
          borderRadius: 8, border: `1px solid ${props.palette.revealBorder}`,
          background: 'transparent', color: props.palette.ink, resize: 'vertical', fontFamily: 'inherit',
        }}
      />

      <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 6 }}>
        <span style={{ fontSize: 10, color: secondary, marginRight: 2 }}>我现在最需要：</span>
        {NEED_OPTIONS.map(n => (
          <button
            key={n}
            type="button"
            aria-pressed={need === n}
            style={need === n ? { ...chipBase, ...chipActive } : chipBase}
            onClick={() => setNeed(prev => (prev === n ? '' : n))}
          >{n}</button>
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={handleSave}
          style={{
            padding: '5px 12px', fontSize: 12, borderRadius: 8, cursor: 'pointer',
            border: `1px solid ${props.palette.seal}`, background: `color-mix(in srgb, ${props.palette.seal} 12%, transparent)`,
            color: props.palette.ink, fontWeight: 600,
          }}
        >{saved ? '已保存 ✓' : '保存手账'}</button>
        {(props.initial !== undefined || mood.length > 0 || event !== '' || need !== '') && (
          <button type="button" onClick={handleClear} style={{ ...chipBase, fontSize: 11 }}>清空</button>
        )}
        <span style={{ fontSize: 10, color: secondary }}>{mood.length}/4 个心情</span>
      </div>
    </div>
  )
}

/**
 * 「预览并确认后发给模型」弹层：
 * 第一步勾选要分享哪几天（默认最近 7 天）；第二步生成完整预览文本展示给用户看；
 * 只有用户点击「确认发送」才走 askModel（或剪贴板兜底）。选择一变就清空预览，杜绝“预览 A 发出 B”。
 */
function JournalShareModal({ palette, entries, onClose }: {
  palette: Palette
  entries: JournalEntry[]
  onClose: () => void
}): ReactElement {
  const recentPool = entries.slice(0, 30)
  const [picked, setPicked] = useState<string[]>(() => recentPool.slice(0, 7).map(e => e.date))
  const [preview, setPreview] = useState<string | null>(null)
  const [sentState, setSentState] = useState<'idle' | 'sent' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('keydown', onKey) }
  }, [onClose])

  const toggleDate = (d: string): void => {
    setPreview(null)
    setPicked(prev => prev.includes(d) ? prev.filter(x => x !== d) : [...prev, d])
  }

  const chosen = recentPool.filter(e => picked.includes(e.date))
  const btn: CSSProperties = {
    padding: '5px 10px', fontSize: 12, borderRadius: 8, cursor: 'pointer',
    border: `1px solid ${palette.revealBorder}`, background: 'transparent', color: palette.ink,
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="预览手账后发给模型"
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200000, padding: 16, boxSizing: 'border-box',
        display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.35)',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: 560, maxWidth: '100%', maxHeight: '86vh', overflowY: 'auto', boxSizing: 'border-box',
          padding: '16px 18px', borderRadius: 12,
          border: `1px solid ${palette.revealBorder}`, background: 'var(--dsw-alias-bg-layer-1, #fff)', color: palette.ink,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <strong style={{ fontSize: 13 }}>选择要分享的几天，先看预览再决定发不发</strong>
          <button type="button" onClick={onClose} style={btn}>关闭</button>
        </div>
        <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-secondary, #6b7280)', marginBottom: 8 }}>
          模型平时完全读不到你的手账文件。下面列出的内容会先原样展示在预览框里，只有你点了「确认发送」才会进入对话。
        </div>

        {recentPool.length === 0 ? (
          <div style={{ fontSize: 12, padding: '10px 0' }}>还没有已保存的手账。先在上方写一条并点「保存手账」吧。</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 10 }}>
            {recentPool.map(entry => (
              <label key={entry.date} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, fontSize: 11, cursor: 'pointer', lineHeight: 1.5 }}>
                <input type="checkbox" checked={picked.includes(entry.date)} onChange={() => toggleDate(entry.date)} style={{ marginTop: 2 }} />
                <span>
                  <strong>{entry.date}</strong>
                  {entry.mood.length > 0 ? ` · ${entry.mood.join('、')}` : ''}
                  {entry.event !== '' ? ` · ${entry.event.length > 42 ? `${entry.event.slice(0, 42)}…` : entry.event}` : ''}
                </span>
              </label>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={chosen.length === 0}
            onClick={() => { setPreview(journalSharePrompt(chosen)); setSentState('idle') }}
            style={{ ...btn, opacity: chosen.length === 0 ? 0.5 : 1 }}
          >生成预览文本（已选 {chosen.length} 天）</button>
          {preview !== null && (
            <button
              type="button"
              onClick={() => {
                if (askModel(preview)) {
                  setSentState('sent')
                  return
                }
                if (navigator.clipboard !== undefined) {
                  navigator.clipboard.writeText(preview).then(() => setSentState('copied')).catch(() => setSentState('failed'))
                } else {
                  setSentState('failed')
                }
              }}
              style={{
                ...btn, fontWeight: 600, borderColor: palette.seal,
                background: `color-mix(in srgb, ${palette.seal} 14%, transparent)`,
              }}
            >
              {sentState === 'sent' ? '已发送到对话 ✓' : sentState === 'copied' ? '已复制到剪贴板 ✓' : sentState === 'failed' ? '发送失败，请重试' : `确认：把以上 ${chosen.length} 条预览发给模型`}
            </button>
          )}
        </div>

        {preview !== null && (
          <pre style={{
            margin: 0, padding: '10px 12px', maxHeight: 240, overflow: 'auto', whiteSpace: 'pre-wrap', wordBreak: 'break-word',
            fontSize: 11, lineHeight: 1.65, borderRadius: 8, border: `1px solid ${palette.revealBorder}`,
            background: `color-mix(in srgb, ${palette.gold} 5%, transparent)`, fontFamily: 'inherit',
          }}>{preview}</pre>
        )}
      </div>
    </div>
  )
}

/**
 * 4-2-6 呼吸练习小卡（0.43.0 情感陪伴 P2）：
 * 吸气 4 秒 → 停 2 秒 → 呼气 6 秒为一轮，共 6 轮（约 72 秒）。
 * 圆环缩放用 CSS transition 驱动（不用注入 style 标签），系统开了「减少动态效果」时不缩放、只显示文字节拍。
 * 这是放松练习，不是医疗治疗；如感到头晕请停下来自然呼吸。
 */
function BreathingExercise(): ReactElement {
  const [running, setRunning] = useState(false)
  const [phase, setPhase] = useState<0 | 1 | 2>(0) // 0 吸气 / 1 停 / 2 呼气
  const [round, setRound] = useState(1)
  const [showGrounding, setShowGrounding] = useState(false)
  const reduced = useMemo(() => {
    try { return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches } catch { return false }
  }, [])
  const totalRounds = 6

  useEffect(() => {
    if (!running) return
    const durations = [4000, 2000, 6000] as const
    const timer = window.setTimeout(() => {
      if (phase < 2) {
        setPhase((phase + 1) as 0 | 1 | 2)
      } else if (round < totalRounds) {
        setRound(round + 1)
        setPhase(0)
      } else {
        setRunning(false)
        setPhase(0)
        setRound(1)
      }
    }, durations[phase])
    return () => { window.clearTimeout(timer) }
  }, [running, phase, round])

  const label = !running
    ? '准备好了再开始：吸气 4 秒 → 停 2 秒 → 呼气 6 秒'
    : phase === 0 ? '吸气…' : phase === 1 ? '停一停…' : '慢慢呼气…'
  const scale = !running ? 1 : phase === 0 ? 1.35 : phase === 2 ? 0.9 : 1.35
  const transition = !running
    ? 'transform 0.4s ease'
    : phase === 0 ? 'transform 4s ease-in-out' : phase === 1 ? 'transform 0.3s linear' : 'transform 6s ease-in-out'
  const secondary = 'var(--dsw-alias-label-secondary, #6b7280)'

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <div
          aria-hidden="true"
          style={{
            width: 68, height: 68, borderRadius: '50%', flexShrink: 0,
            border: '2px solid color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 55%, transparent)',
            background: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 12%, transparent)',
            transform: `scale(${reduced ? 1 : scale})`,
            transition: reduced ? 'none' : transition,
          }}
        />
        <div style={{ flex: 1, minWidth: 160 }}>
          <div style={{ fontSize: 12, lineHeight: 1.6 }}>{label}{running ? ` · 第 ${round}/${totalRounds} 轮` : ''}</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                if (running) { setRunning(false); setPhase(0); setRound(1) }
                else { setPhase(0); setRound(1); setRunning(true) }
              }}
              style={{
                padding: '4px 10px', fontSize: 11, borderRadius: 6, cursor: 'pointer',
                border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))', background: 'transparent', color: 'inherit',
              }}
            >{running ? '停下来' : '开始 1 分钟呼吸'}</button>
            <button
              type="button"
              onClick={() => setShowGrounding(v => !v)}
              style={{
                padding: '4px 10px', fontSize: 11, borderRadius: 6, cursor: 'pointer',
                border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))', background: 'transparent', color: 'inherit',
              }}
            >{showGrounding ? '收起 5-4-3-2-1 着陆' : '慌得坐不住？试试 5-4-3-2-1 着陆'}</button>
          </div>
        </div>
      </div>
      {showGrounding && (
        <div style={{ marginTop: 8, padding: '8px 10px', borderRadius: 8, fontSize: 11, lineHeight: 1.85, color: secondary, border: '1px dashed var(--dsw-alias-border-l2, rgba(128,128,128,0.28))' }}>
          <div>把注意力从脑子里拉回到身边，慢慢说出：</div>
          <div>· 5 样你此刻能<strong>看到</strong>的东西</div>
          <div>· 4 样你能<strong>摸到</strong>的东西（桌面的凉、衣服的软）</div>
          <div>· 3 样你能<strong>听到</strong>的声音</div>
          <div>· 2 样你能<strong>闻到</strong>的气味</div>
          <div>· 1 样你能<strong>尝到</strong>的味道，或喝一口温水</div>
        </div>
      )}
      <div style={{ fontSize: 10, color: secondary, marginTop: 6 }}>这是放松练习，不是医疗治疗；如头晕请停下来自然呼吸。</div>
    </div>
  )
}

/** 「此刻需要一点安慰」区块（0.43.0 P2）：按心情场景选古人的一句话 + 呼吸练习小卡。 */
function ComfortSection({ palette }: { palette: Palette }): ReactElement {
  const [tab, setTab] = useState<'quote' | 'breathe'>('quote')
  const [sceneId, setSceneId] = useState<string | null>(null)
  const scene = sceneId === null ? null : (comfortSceneById(sceneId) ?? null)
  const secondary = 'var(--dsw-alias-label-secondary, #6b7280)'
  const chip = (active: boolean): CSSProperties => ({
    padding: '3px 9px', fontSize: 11, borderRadius: 14, cursor: 'pointer',
    border: `1px solid ${active ? palette.seal : palette.revealBorder}`,
    background: active ? `color-mix(in srgb, ${palette.seal} 10%, transparent)` : 'transparent',
    color: active ? palette.seal : secondary, fontWeight: active ? 600 : 400,
  })
  return (
    <div id="almanac-comfort" style={{
      marginTop: 10, padding: '10px 12px', borderRadius: 10,
      border: `1px solid ${palette.revealBorder}`,
      background: `color-mix(in srgb, ${palette.revealBg} 55%, transparent)`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: palette.ink }}>此刻需要一点安慰</span>
        <span style={{ flex: 1 }} />
        <button type="button" onClick={() => setTab('quote')} style={chip(tab === 'quote')}>古人的一句话</button>
        <button type="button" onClick={() => setTab('breathe')} style={chip(tab === 'breathe')}>缓一缓呼吸</button>
      </div>

      {tab === 'quote' ? (
        <div>
          <div style={{ fontSize: 10, color: secondary, marginBottom: 5 }}>先选一个此刻最接近的心情（不用准确，选一个就行）：</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {COMFORT_SCENES.map(item => (
              <button
                key={item.id}
                type="button"
                aria-pressed={sceneId === item.id}
                onClick={() => setSceneId(prev => (prev === item.id ? null : item.id))}
                style={chip(sceneId === item.id)}
              >{item.label}</button>
            ))}
          </div>
          {scene === null ? (
            <div style={{ fontSize: 11, color: secondary, marginTop: 8 }}>选好之后，这里会出现三句古人写过的话，以及它们当时是在什么处境里写的。</div>
          ) : (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
              {scene.quotes.map((q, i) => (
                <div key={i} style={{
                  padding: '8px 10px', borderRadius: 8,
                  border: `1px solid ${palette.revealBorder}`,
                  background: `color-mix(in srgb, ${palette.gold} 4%, transparent)`,
                }}>
                  <div style={{ fontSize: 13, lineHeight: 1.85, color: palette.ink, letterSpacing: 0.5 }}>{q.text}</div>
                  <div style={{ fontSize: 10, color: palette.gold, marginTop: 3 }}>—— {q.source}</div>
                  <div style={{ fontSize: 11, color: secondary, marginTop: 4, lineHeight: 1.65 }}>{q.note}</div>
                </div>
              ))}
              <div style={{ fontSize: 10, color: secondary }}>古人留下的不是预言，而是「有人也曾这样难过，而且他走过来了」。</div>
            </div>
          )}
        </div>
      ) : (
        <BreathingExercise />
      )}
    </div>
  )
}

/** 心情手账整块区域（挂在独立「打卡」页）：今日/历史编辑、最近记录回看、备份与「预览后分享」。 */
function JournalSection({ palette }: { palette: Palette }): ReactElement {
  const state = useSyncExternalStore(journalStore.subscribe, journalStore.getSnapshot)
  const syncNote = useSyncExternalStore(journalStore.subscribe, journalStore.getSyncNote)
  const today = todayYmd()
  const [selectedDate, setSelectedDate] = useState(today)
  const [shareOpen, setShareOpen] = useState(false)

  // 打开手账区时与服务端做一次双向合并迁移（失败时保留本地缓存）
  useEffect(() => { void syncJournalFromServer() }, [])

  const currentEntry = state.entries.find(e => e.date === selectedDate)
  const secondary = 'var(--dsw-alias-label-secondary, #6b7280)'
  const smallBtn: CSSProperties = {
    padding: '3px 8px', fontSize: 11, borderRadius: 6, cursor: 'pointer',
    border: `1px solid ${palette.revealBorder}`, color: palette.ink, background: 'transparent',
  }

  const exportBackup = (): void => {
    const payload = JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), entries: state.entries, letters: state.letters }, null, 2)
    downloadBlob(`almanac-journal-backup-${today}.json`, new Blob([payload], { type: 'application/json;charset=utf-8' }))
  }

  return (
    <div id="almanac-journal" style={{
      marginTop: 10, padding: '10px 12px', borderRadius: 10,
      border: `1px solid ${palette.revealBorder}`,
      background: `color-mix(in srgb, ${palette.revealBg} 55%, transparent)`,
    }}>
      <JournalEditor
        key={`${selectedDate}|${currentEntry?.updatedAt ?? 'new'}`}
        palette={palette}
        date={selectedDate}
        initial={currentEntry}
        isToday={selectedDate === today}
        onBackToToday={() => setSelectedDate(today)}
      />

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, alignItems: 'center' }}>
        <button type="button" onClick={() => setShareOpen(true)} style={smallBtn}>预览手账给模型聊聊 ›</button>
        <button type="button" onClick={exportBackup} style={smallBtn}>导出手账备份 JSON</button>
      </div>
      <div style={{ fontSize: 10, color: secondary, marginTop: 6, lineHeight: 1.55 }}>{syncNote}</div>

      {state.entries.length > 0 && (
        <div style={{ marginTop: 10, borderTop: `1px dashed ${palette.revealBorder}`, paddingTop: 8 }}>
          <div style={{ fontSize: 11, fontWeight: 600, marginBottom: 5, color: secondary }}>最近写过的日子（点开可回看或修改）</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {state.entries.slice(0, 14).map(entry => (
              <div
                key={entry.date}
                style={{
                  display: 'flex', alignItems: 'baseline', gap: 6, fontSize: 11, lineHeight: 1.5,
                  padding: '3px 6px', borderRadius: 6,
                  background: entry.date === selectedDate ? `color-mix(in srgb, ${palette.gold} 10%, transparent)` : 'transparent',
                }}
              >
                <button
                  type="button"
                  onClick={() => setSelectedDate(entry.date)}
                  style={{ border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontWeight: 600, color: palette.ink, flexShrink: 0 }}
                >{entry.date.slice(5)}</button>
                {entry.mood.length > 0 && <span style={{ color: palette.seal, flexShrink: 0 }}>{entry.mood.join('、')}</span>}
                <span style={{ color: secondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                  {entry.event !== '' ? entry.event : (entry.need ?? '')}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {shareOpen && <JournalShareModal palette={palette} entries={state.entries} onClose={() => setShareOpen(false)} />}
    </div>
  )
}

// —— 写给未来自己的信（时间胶囊，P1）：存在同一个 almanac-journal.json 的 letters 字段里 ——

/** 今天加 N 天的本地 YYYY-MM-DD（用本地年月日构造，跨月跨年自动进位）。 */
function shiftLocalTodayYmd(days: number): string {
  const now = new Date()
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days)
  const pad = (n: number): string => String(n).padStart(2, '0')
  return `${target.getFullYear()}-${pad(target.getMonth() + 1)}-${pad(target.getDate())}`
}

/**
 * 未来信到期轻提醒（每天最多一次，不刷屏）：
 * 在 localStorage 记录当天已提示过的日期；只在存在「已到开启日且未拆」信件时提示一次。
 * 走 showReminder(..., { system: false })：只显示卡片横幅（且尊重用户「提醒自动展开」开关），不弹系统通知。
 */
function checkDueLettersOnceToday(): void {
  try {
    const today = todayYmd()
    const key = 'dsh-almanac-letter-notified-date'
    if (window.localStorage.getItem(key) === today) return
    const due = dueUnopenedLetters(journalData.letters, today)
    if (due.length === 0) return
    window.localStorage.setItem(key, today)
    showReminder(
      due.length === 1
        ? `你有一封 ${due[0]!.createdAt.slice(0, 10)} 写给自己的信到了开启日，点标题栏「卡」拆开看看。`
        : `你有 ${due.length} 封写给自己的信到了开启日，点标题栏「卡」拆开看看。`,
      { system: false },
    )
  } catch { /* localStorage 不可用时静默 */ }
}

function FutureLetterSection({ palette }: { palette: Palette }): ReactElement {
  const state = useSyncExternalStore(journalStore.subscribe, journalStore.getSnapshot)
  const today = todayYmd()
  const [body, setBody] = useState('')
  const [openOn, setOpenOn] = useState(() => shiftLocalTodayYmd(30))
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [hint, setHint] = useState('')
  const [justSaved, setJustSaved] = useState(false)
  const secondary = 'var(--dsw-alias-label-secondary, #6b7280)'

  const dueList = dueUnopenedLetters(state.letters, today)
  const btn: CSSProperties = {
    padding: '3px 9px', fontSize: 11, borderRadius: 6, cursor: 'pointer',
    border: `1px solid ${palette.revealBorder}`, background: 'transparent', color: palette.ink,
  }

  const handleSeal = (): void => {
    const text = body.trim()
    if (text === '') {
      setHint('先给未来的自己写几句话再封存。')
      return
    }
    if (!isValidJournalDate(openOn) || daysUntilLetterOpen(openOn, today) < 1) {
      setHint('开启日期请选择明天或以后的日期（今天写完明天拆也很好）。')
      return
    }
    setHint('')
    const nowIso = new Date().toISOString()
    journalStore.saveLetter({
      id: `fl-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e6).toString(36)}`,
      createdAt: nowIso,
      openOn,
      body: text,
    })
    setBody('')
    setJustSaved(true)
    window.setTimeout(() => setJustSaved(false), 2200)
  }

  const openLetter = (id: string): void => {
    journalStore.markLetterOpened(id)
    setExpandedId(id)
  }

  const removeLetter = (l: FutureLetter): void => {
    if (!window.confirm('确定删除这封信吗？删除后无法恢复（可先用上方「导出手账备份 JSON」备份）。')) return
    journalStore.deleteLetter(l.id)
    if (expandedId === l.id) setExpandedId(null)
  }

  return (
    <div style={{
      marginTop: 10, padding: '10px 12px', borderRadius: 10,
      border: `1px solid ${palette.revealBorder}`,
      background: `color-mix(in srgb, ${palette.gold} 4%, transparent)`,
    }}>
      <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 3 }}>写给未来的自己</div>
      <div style={{ fontSize: 10, color: secondary, marginBottom: 8, lineHeight: 1.55 }}>
        把此刻的话封进一封信，约定某一天再拆开。只存在你的电脑上，模型工具看不到；到了开启日会在这里和卡片横幅温柔提醒你（每天最多提醒一次）。
      </div>

      {dueList.length > 0 && (
        <div style={{
          padding: '8px 10px', borderRadius: 8, marginBottom: 8,
          border: `1px solid ${palette.seal}`, background: `color-mix(in srgb, ${palette.seal} 10%, transparent)`,
        }}>
          {dueList.map(l => (
            <div key={l.id} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: palette.ink }}>
                一封 {l.createdAt.slice(0, 10)} 写来的信到了开启日
              </span>
              <button
                type="button"
                onClick={() => openLetter(l.id)}
                style={{ ...btn, borderColor: palette.seal, fontWeight: 600 }}
              >拆开这封信</button>
            </div>
          ))}
        </div>
      )}

      <textarea
        value={body}
        onChange={e => setBody(e.target.value)}
        maxLength={LETTER_BODY_MAX}
        rows={3}
        placeholder="写给未来的你：此刻你在为什么事发愁？希望拆开这封信的那天，自己还记得什么、已经成为什么样？…"
        aria-label="未来信正文"
        style={{
          width: '100%', boxSizing: 'border-box', padding: '7px 9px', fontSize: 12, lineHeight: 1.65,
          borderRadius: 8, border: `1px solid ${palette.revealBorder}`,
          background: 'transparent', color: palette.ink, resize: 'vertical', fontFamily: 'inherit',
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
        <span style={{ fontSize: 11, color: secondary }}>开启日：</span>
        <PaperDatePicker value={openOn} onChange={setOpenOn} ariaLabel="信件开启日期" />
        {[[30, '30 天后'], [100, '100 天后'], [365, '一年后']].map(([days, text]) => (
          <button
            key={String(days)}
            type="button"
            onClick={() => setOpenOn(shiftLocalTodayYmd(Number(days)))}
            style={btn}
          >{text}</button>
        ))}
      </div>
      {hint !== '' && <div style={{ fontSize: 11, color: palette.ji, marginTop: 5 }}>{hint}</div>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
        <button
          type="button"
          onClick={handleSeal}
          style={{ ...btn, fontWeight: 600, borderColor: palette.seal, background: `color-mix(in srgb, ${palette.seal} 12%, transparent)` }}
        >封存这封信</button>
        {justSaved && <span style={{ fontSize: 11, color: palette.seal }}>已封存，到 {openOn} 开启 ✓</span>}
      </div>

      {state.letters.length > 0 && (
        <div style={{ marginTop: 10, borderTop: `1px dashed ${palette.revealBorder}`, paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {state.letters.slice(0, 20).map(l => {
            const isOpen = expandedId === l.id
            const isSealed = l.openedAt === undefined && l.openOn > today
            const isDue = l.openedAt === undefined && l.openOn <= today
            return (
              <div key={l.id} style={{ border: `1px solid ${palette.revealBorder}`, borderRadius: 8, padding: '6px 8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 11 }}>
                  <span style={{ fontWeight: 600, color: isDue ? palette.seal : secondary }}>
                    {isSealed
                      ? `封存中 · ${l.openOn} 开启（还有 ${daysUntilLetterOpen(l.openOn, today)} 天）`
                      : isDue
                        ? `已到开启日 · 写于 ${l.createdAt.slice(0, 10)}`
                        : `已拆开 · 写于 ${l.createdAt.slice(0, 10)} · 开启日 ${l.openOn}`}
                  </span>
                  <span style={{ flex: 1 }} />
                  {isSealed && (
                    <button
                      type="button"
                      style={btn}
                      onClick={() => {
                        if (window.confirm('这封信还没到约定的开启日，确定提前拆开看看吗？')) openLetter(l.id)
                      }}
                    >提前拆看</button>
                  )}
                  {(isOpen || l.openedAt !== undefined || isDue) && (
                    <button
                      type="button"
                      style={btn}
                      onClick={() => {
                        if (isOpen) setExpandedId(null)
                        else openLetter(l.id)
                      }}
                    >{isOpen ? '收起' : (isDue ? '拆开' : '重读')}</button>
                  )}
                  <button type="button" style={btn} onClick={() => removeLetter(l)}>删除</button>
                </div>
                {isOpen && (
                  <div style={{
                    marginTop: 6, padding: '8px 10px', borderRadius: 6, fontSize: 12, lineHeight: 1.85,
                    background: `color-mix(in srgb, ${palette.revealBg} 85%, transparent)`, whiteSpace: 'pre-wrap', wordBreak: 'break-word',
                  }}>
                    {l.body}
                    <div style={{ marginTop: 6, fontSize: 10, color: secondary }}>—— 来自 {l.createdAt.slice(0, 10)} 那个记挂你的自己</div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

/**
 * 独立「打卡」页（0.36.0）：让陪伴型打卡不依赖日卡完全展开——
 * 标题栏「卡」按钮在任意视图（包括卡片最小化为标题条时）都能直接打开本页。
 * 内容：打卡按钮 + 今日运势签（CheckInSection dedicated 常显）+ 连续/最长/本月/累计 +
 * 近 14 天打卡条 + 本月小结/年度回顾入口。打卡数据仍只存本机 localStorage。
 */
function CheckinView({ palette, onBack, onOpenSummary, onOpenYear }: {
  palette: Palette
  onBack: () => void
  onOpenSummary: () => void
  onOpenYear: () => void
}): ReactElement {
  const state = useSyncExternalStore(checkinStore.subscribe, checkinStore.getSnapshot)
  // 0.45.0 陪伴入口：从日卡或占卜空状态点「写一句 / 缓一缓」跳来时，滚动到对应区块
  const checkinFocus = useSyncExternalStore(checkinFocusStore.subscribe, checkinFocusStore.getSnapshot)
  useEffect(() => {
    if (checkinFocus === null) return
    const el = document.getElementById(checkinFocus.kind === 'journal' ? 'almanac-journal' : 'almanac-comfort')
    if (el !== null) el.scrollIntoView({ block: 'start', behavior: prefersReducedMotion() ? 'auto' : 'smooth' })
    checkinFocusStore.set(null) // 滚动一次后清掉，避免下次进入打卡页重复定位
  }, [checkinFocus])
  const today = todayYmd()
  const todayAlmanac = useMemo(() => {
    try { return buildAlmanac(today) } catch { return null }
  }, [today])
  const history = state.history ?? []
  const now = new Date()
  const streak = effectiveStreak(state, today)
  const total = totalCheckIns(state)
  const monthCount = checkInsInMonth(history, now.getFullYear(), now.getMonth() + 1)
  // 近 14 天打卡条：让连续性可见（陪伴感）
  const recent = useMemo(() => {
    const done = new Set(history)
    const pad = (n: number): string => String(n).padStart(2, '0')
    const out: { ymd: string; label: string; done: boolean; isToday: boolean }[] = []
    for (let i = 13; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      const ymd = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
      out.push({ ymd, label: `${d.getMonth() + 1}/${d.getDate()}`, done: done.has(ymd), isToday: ymd === today })
    }
    return out
  }, [history, today])
  // 0.46.0 统一时间线（P0-1）：四份本机数据本来就都在渲染进程内存里，这里只做纯函数聚合，
  // 不新增 RPC、不新建存储文件，所以不需要重启宿主、也不会出现「两份数据不一致」。
  const timelineEvents = useSyncExternalStore(calendarStore.subscribe, calendarStore.getSnapshot).events
  const timelineCases = useSyncExternalStore(caseStore.subscribe, caseStore.getSnapshot)
  const timelineJournal = useSyncExternalStore(journalStore.subscribe, journalStore.getSnapshot)
  const timelineProfile = useSyncExternalStore(myProfileStore.subscribe, myProfileStore.getSnapshot).profile
  const [timelineDate, setTimelineDate] = useState(today)
  const timelineDay = useMemo(() => buildTimelineDay({
    date: timelineDate,
    events: timelineEvents,
    cases: timelineCases,
    journalEntries: timelineJournal.entries,
    letters: timelineJournal.letters,
    profile: timelineProfile,
    checkinDates: history,
    today,
  }), [timelineDate, timelineEvents, timelineCases, timelineJournal, timelineProfile, history, today])
  const secondary = 'var(--dsw-alias-label-secondary, #b5b1a9)'
  const plainBtn: CSSProperties = {
    padding: '2px 7px', fontSize: 10, borderRadius: 6, cursor: 'pointer',
    border: `1px solid ${palette.revealBorder}`, color: secondary, background: 'transparent',
  }
  // 去惩罚化（0.43.0 候选）：把「累计」「本月」放前两位，「连续」不再当主指标（断签不归罪）
  const stats: { label: string; value: number }[] = [
    { label: '累计', value: total },
    { label: '本月', value: monthCount },
    { label: '最长', value: state.bestStreak },
    { label: '近段连续', value: streak },
  ]
  return (
    <div style={{ padding: '8px 12px 12px', fontSize: 11, lineHeight: 1.55, color: palette.ink }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <button type="button" style={plainBtn} onClick={onBack}>‹ 返回今日</button>
        <span style={{ fontWeight: 600, fontSize: 12 }}>打卡</span>
        <span style={{ flex: 1 }} />
        <button type="button" style={plainBtn} onClick={onOpenSummary} title="查看本月打卡小结">月度小结 ›</button>
        <button type="button" style={plainBtn} onClick={onOpenYear} title="查看年度打卡回顾">年度回顾 ›</button>
      </div>
      {/* 统计四格 */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
        {stats.map(item => (
          <div key={item.label} style={{
            textAlign: 'center', padding: '4px 0', borderRadius: 6,
            border: `1px solid ${palette.revealBorder}`,
            background: `color-mix(in srgb, ${palette.gold} 5%, transparent)`,
          }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: palette.gold, lineHeight: 1.2 }}>{item.value}</div>
            <div style={{ fontSize: 9, color: secondary }}>{item.label}（天）</div>
          </div>
        ))}
      </div>
      {streak === 0 && (
        <div style={{ marginTop: 5, fontSize: 10, color: secondary }}>
          隔几天没来也不算「断了」，累计的 {total} 天一直都在；今天想写一句就写，只想翻一页也很好。
        </div>
      )}
      {/* 近 14 天打卡条 */}
      <div style={{ marginTop: 8 }}>
        <div style={{ fontSize: 10, color: secondary, marginBottom: 3 }}>近 14 天</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(14, 1fr)', gap: 2 }}>
          {recent.map(day => (
            <div key={day.ymd} title={`${day.ymd} ${day.done ? '已打卡' : '未打卡'}`} style={{ textAlign: 'center' }}>
              <div style={{
                height: 14, borderRadius: 3,
                background: day.done ? palette.seal : 'transparent',
                border: day.isToday ? `1px solid ${palette.gold}` : `1px solid ${palette.revealBorder}`,
                opacity: day.done ? 0.9 : 0.7,
              }} />
              <div style={{ fontSize: 7, color: day.isToday ? palette.gold : secondary, marginTop: 1 }}>{day.label}</div>
            </div>
          ))}
        </div>
      </div>
      {/* 0.46.0 统一时间线：回看某一天（黄历摘要 + 打卡 + 日程 + 手账 + 卦例 + 未来信 + 生日） */}
      <div id="almanac-timeline" style={{ marginTop: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 10, color: secondary }}>回看某一天</span>
          <PaperDatePicker
            value={timelineDate}
            onChange={setTimelineDate}
            ariaLabel="回看日期"
            style={{ padding: '2px 6px', fontSize: 10, borderRadius: 6, background: 'transparent' }}
          />
          {timelineDate !== today && (
            <button type="button" onClick={() => setTimelineDate(today)} style={plainBtn}>回到今天</button>
          )}
        </div>
        <TimelineDayCard palette={palette} day={timelineDay} />
      </div>
      {/* 今日打卡 + 运势签（dedicated：已打卡即常显） */}
      <div style={{
        marginTop: 8, padding: '8px 10px', borderRadius: 10,
        border: `1px solid ${palette.revealBorder}`,
        background: `color-mix(in srgb, ${palette.revealBg} 62%, transparent)`,
      }}>
        {todayAlmanac === null ? (
          <div style={{ color: palette.ji, fontSize: 11 }}>今日黄历计算失败，暂无法打卡</div>
        ) : (
          <>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
              <strong style={{ fontSize: 12 }}>{todayAlmanac.date} {todayAlmanac.weekday}</strong>
              <span style={{ color: secondary }}>{todayAlmanac.lunarText}</span>
              <span style={{ color: secondary, fontSize: 10 }}>{todayAlmanac.ganzhi.year}年 {todayAlmanac.ganzhi.month}月 {todayAlmanac.ganzhi.day}日</span>
            </div>
            <CheckInSection almanac={todayAlmanac} palette={palette} dedicated />
          </>
        )}
      </div>
      <ComfortSection palette={palette} />
      <JournalSection palette={palette} />
      <FutureLetterSection palette={palette} />
      <div style={{ marginTop: 6, fontSize: 9, color: secondary, lineHeight: 1.5 }}>
        打卡与运势只保存在本机，不上传；跨天自动重置「今日已打卡」。手账写入本机手账文件并与本页缓存同步，模型工具不会自动读取，只有你预览并确认后才会分享所选片段。
        <button
          type="button"
          onClick={() => { openGithubRepo() }}
          title={GITHUB_REPO_URL}
          style={{ marginLeft: 4, padding: 0, border: 'none', background: 'none', cursor: 'pointer', fontSize: 9, color: palette.gold, textDecoration: 'underline' }}
        >喜欢的话，去 GitHub 点个 ☆</button>
      </div>
    </div>
  )
}

// —— 月视图（0.5.0） ——

/** 星期表头（周日开头，与 buildMonthGrid 的排布一致）。 */
const WEEK_HEADS = ['日', '一', '二', '三', '四', '五', '六'] as const

/** 月份切换箭头按钮样式。 */
const monthNavBtnStyle: CSSProperties = {
  border: 'none',
  background: 'transparent',
  color: 'var(--dsw-alias-label-secondary, #9a9a92)',
  cursor: 'pointer',
  fontSize: 14,
  lineHeight: 1,
  padding: '0 6px',
}

/**
 * 月历网格：6×7，格内公历日 + 农历/节气 + 休/班徽标。
 *
 * 0.6.0 起可点选：点任意格 → 切回日视图并展示该日完整黄历（由 almanacStore.select 驱动）。
 */
function MonthView({ cursor, onShift, onPick, onOpenYear, onOpenEvents, onOpenSummary, onOpenPick, palette, today, checkinDates, events, myProfile }: {
  cursor: { year: number; month: number }
  onShift: (delta: number) => void
  /** 点选某日（YYYY-MM-DD） */
  onPick: (date: string) => void
  /** 打开年度回顾（0.16.0） */
  onOpenYear: () => void
  /** 打开日程管理（0.18.0） */
  onOpenEvents: () => void
  /** 打开本月小结（0.20.0） */
  onOpenSummary: () => void
  /** 打开大事择日工作台（0.33.0） */
  onOpenPick: () => void
  palette: Palette
  today: string
  /** 已打卡日期集合（0.15.0）：格内右下角标 ✓，图例说明 */
  checkinDates: ReadonlySet<string>
  /** 全部日程（0.18.0）：格内左下角标圆点，title 列出当天日程 */
  events: readonly CalendarEvent[]
  /** 我的档案（0.32.0）：填了本人生日时在月历左上角标「冲/合」 */
  myProfile?: MyProfile
}): ReactElement {
  // 每次月份/今天变化才重算 42 格；否则拖动卡片时不必反复算农历。
  const grid = useMemo(
    () => buildMonthGrid(cursor.year, cursor.month, today),
    [cursor.year, cursor.month, today],
  )
  // 每月 42 格与本人生肖（年支）的冲/合标记：本人四柱有缓存，逐格只算当日地支关系
  const personalMarks = useMemo(() => {
    const map = new Map<string, '冲我' | '合我'>()
    if (myProfile?.self === undefined) return map
    for (const cell of grid.cells) {
      const mark = monthPersonalMark(myProfile, cell.date)
      if (mark !== null) map.set(cell.date, mark)
    }
    return map
  }, [grid, myProfile])
  // 42 格 × 事件数的发生日映射；只在月份/事件变化时重算。
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>()
    for (const cell of grid.cells) {
      const list = eventsOnDate(events, cell.date)
      if (list.length > 0) map.set(cell.date, list)
    }
    return map
  }, [grid, events])
  const monthCheckIns = useMemo(() => {
    const prefix = `${String(cursor.year).padStart(4, '0')}-${String(cursor.month).padStart(2, '0')}-`
    let count = 0
    for (const day of checkinDates) {
      if (day.startsWith(prefix)) count++
    }
    return count
  }, [checkinDates, cursor.year, cursor.month])
  const secondary = 'var(--dsw-alias-label-secondary, #b5b1a9)'
  // 翻到未收录年份时明确标注，避免用户误以为该年没有法定假日
  const covered = HOLIDAY_YEARS.includes(cursor.year)
  return (
    <div style={{ padding: '8px 10px 12px', fontSize: 11 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>
        <button style={monthNavBtnStyle} title="上个月" onClick={() => onShift(-1)}>‹</button>
        <span style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: 600 }}>
          {cursor.year}年{cursor.month}月
          {!covered && <span style={{ fontSize: 10, fontWeight: 400, color: secondary }}>（安排未收录）</span>}
        </span>
        <button style={monthNavBtnStyle} title="下个月" onClick={() => onShift(1)}>›</button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 1 }}>
        {WEEK_HEADS.map(head => (
          <div key={head} style={{ textAlign: 'center', color: secondary, fontSize: 10, paddingBottom: 2 }}>{head}</div>
        ))}
        {grid.cells.map(cell => {
          const dayEvents = eventsByDate.get(cell.date) ?? []
          const personalMark = personalMarks.get(cell.date)
          return (
          <div
            key={cell.date}
            title={`${cell.date} ${cell.lunarLabel}${cell.holiday !== undefined ? ` · ${cell.holiday.status}（${cell.holiday.label}）` : ''}${dayEvents.length > 0 ? ` · 日程：${dayEvents.map(event => event.title).join('、')}` : ''}${personalMark !== undefined ? ` · ${personalMark === '冲我' ? '今日地支与你的生肖（年支）六冲' : '今日地支与你的生肖（年支）六合/三合'}` : ''}（点击查看该日黄历）`}
            onClick={() => onPick(cell.date)}
            style={{
              position: 'relative',
              textAlign: 'center',
              padding: '2px 0 3px',
              borderRadius: 6,
              cursor: 'pointer',
              // 上下月补白弱化，避免误认成本月日期
              opacity: cell.inMonth ? 1 : 0.3,
              border: cell.isToday ? `1px solid ${palette.seal}` : '1px solid transparent',
              // 用 seal 混 8% 而不是写死 rgba：纸本换色 / 夜纸切换时今日底自动跟随
              background: cell.isToday ? `color-mix(in srgb, ${palette.seal} 8%, transparent)` : 'transparent',
            }}
          >
            <div style={{
              fontSize: 11,
              fontWeight: cell.isToday ? 700 : 400,
              color: cell.isWeekend ? palette.ji : 'var(--dsw-alias-label-primary, #e6e6e6)',
            }}>{cell.day}</div>
            <div style={{
              fontSize: 9,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              color: cell.isJieQi ? palette.gold : secondary,
            }}>{cell.lunarLabel}</div>
            {/* 与我生肖冲/合（0.32.0）：左上角小字标记，避开右上休/班、左下日程点、右下打卡勾 */}
            {personalMark !== undefined && (
              <span style={{
                position: 'absolute',
                top: 0,
                left: 3,
                fontSize: 8,
                lineHeight: '10px',
                color: personalMark === '冲我' ? palette.ji : palette.gold,
              }}>{personalMark === '冲我' ? '冲' : '合'}</span>
            )}
            {cell.holiday !== undefined && (
              <span style={{
                position: 'absolute',
                top: 0,
                right: 3,
                fontSize: 8,
                lineHeight: '10px',
                color: cell.holiday.status === '休' ? palette.seal : secondary,
              }}>{cell.holiday.status}</span>
            )}
            {/* 打卡标记（0.15.0）：只在有打卡历史时出现，朱印色小勾 */}
            {checkinDates.has(cell.date) && (
              <span
                aria-label="已打卡"
                style={{
                  position: 'absolute',
                  bottom: 0,
                  right: 3,
                  fontSize: 8,
                  lineHeight: 1,
                  color: palette.seal,
                }}
              >✓</span>
            )}
            {/* 日程标记（0.18.0）：当天有日程时左下角一个金色小圆点 */}
            {dayEvents.length > 0 && (
              <span
                aria-label="有日程"
                style={{
                  position: 'absolute',
                  bottom: 2,
                  left: 4,
                  width: 4,
                  height: 4,
                  borderRadius: '50%',
                  background: palette.gold,
                }}
              />
            )}
          </div>
          )
        })}
      </div>
      <div style={{ marginTop: 6, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ flex: 1, color: secondary, fontSize: 10 }}>
          休 = 法定放假 · 班 = 调休上班 · 朱框 = 今天 · ✓ = 已打卡 · • = 有日程
          {myProfile?.self !== undefined && <span> · 左上冲/合 = 与你生肖冲/合</span>}
          {monthCheckIns > 0 && <span style={{ color: palette.seal }}>（本月已打卡 {monthCheckIns} 天）</span>}
        </div>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          {/* 月度小结入口（0.20.0） */}
          <button
            onClick={onOpenSummary}
            title="查看本月打卡小结"
            style={{
              border: `1px solid ${palette.revealBorder}`,
              background: 'transparent',
              color: palette.ink,
              borderRadius: 6,
              padding: '2px 7px',
              fontSize: 10,
              lineHeight: 1.4,
              cursor: 'pointer',
            }}
          >月度小结 ›</button>
          {/* 大事择日工作台入口（0.33.0） */}
          <button
            onClick={onOpenPick}
            title="大事择日工作台：按事项、相关人避冲与偏好挑日子和吉时"
            style={{
              border: `1px solid ${palette.revealBorder}`,
              background: 'transparent',
              color: palette.ink,
              borderRadius: 6,
              padding: '2px 7px',
              fontSize: 10,
              lineHeight: 1.4,
              cursor: 'pointer',
            }}
          >择日 ›</button>
          {/* 日程入口（0.18.0） */}
          <button
            onClick={onOpenEvents}
            title="查看与添加日程"
            style={{
              border: `1px solid ${palette.revealBorder}`,
              background: 'transparent',
              color: palette.ink,
              borderRadius: 6,
              padding: '2px 7px',
              fontSize: 10,
              lineHeight: 1.4,
              cursor: 'pointer',
            }}
          >日程 ›</button>
          {/* 年度回顾入口（0.16.0） */}
          <button
            onClick={onOpenYear}
            title="查看年度打卡回顾"
            style={{
              border: `1px solid ${palette.revealBorder}`,
              background: 'transparent',
              color: palette.ink,
              borderRadius: 6,
              padding: '2px 7px',
              fontSize: 10,
              lineHeight: 1.4,
              cursor: 'pointer',
            }}
          >年度回顾 ›</button>
        </div>
      </div>
    </div>
  )
}

// —— 日程管理视图（0.18.0） ——

/** 日程表单输入框样式（纸本配色）。 */
const eventFieldStyle: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.28))',
  background: 'transparent',
  color: 'var(--dsw-alias-label-primary, #e6e6e6)',
  borderRadius: 6,
  padding: '3px 6px',
  fontSize: 11,
  fontFamily: 'inherit',
}

/** 当前环境的系统通知权限说明（供日程页展示/排查）。 */
function notificationPermissionText(): string {
  if (typeof Notification === 'undefined') return '浏览器通知不可用（后台仍由宿主弹系统通知）'
  if (Notification.permission === 'granted') return '已授权（后台由宿主弹系统通知）'
  if (Notification.permission === 'denied') return '已拒绝（后台仍由宿主弹系统通知）'
  return '未请求（后台由宿主弹系统通知）'
}

/** 日程视图：新建/删除事件 + 列表 + 提醒说明；数据经 RPC 存服务端 JSON 文件。 */
/**
 * 「我的黄历」整页视图（0.32.0）：
 * 1. 顶部看某一天与本人/亲友的关系（可换日期、可一键发给模型解读）
 * 2. 本人档案表单（出生日期、时辰小时可空、自填喜用五行可空）
 * 3. 亲友生肖/生日列表（增删），供日卡「与我」摘要与后续择日避冲共用
 *
 * 所有下拉都用纸本 PaperSelect；档案存服务端 almanac-profile.json，与 my_almanac 工具共用。
 */
function MyAlmanacView({ palette, snapshot, onBack }: {
  palette: Palette
  snapshot: MyProfileSnapshot
  onBack: () => void
}): ReactElement {
  const { profile, saving, error } = snapshot
  const [viewDate, setViewDate] = useState(() => todayYmd())
  // 本人表单（保存时才写库；profile.self 更新时回填）
  const [selfDate, setSelfDate] = useState(profile.self?.birthDate ?? '')
  const [selfHour, setSelfHour] = useState(profile.self?.birthHour !== undefined ? String(profile.self.birthHour) : '')
  const [selfXiYong, setSelfXiYong] = useState<string>(profile.self?.xiYongWuXing ?? '')
  useEffect(() => {
    setSelfDate(profile.self?.birthDate ?? '')
    setSelfHour(profile.self?.birthHour !== undefined ? String(profile.self.birthHour) : '')
    setSelfXiYong(profile.self?.xiYongWuXing ?? '')
  }, [profile.self?.birthDate, profile.self?.birthHour, profile.self?.xiYongWuXing])
  // 亲友新增表单
  const [relLabel, setRelLabel] = useState('')
  const [relBirthDate, setRelBirthDate] = useState('')
  const [relZodiac, setRelZodiac] = useState('鼠')
  const [feedback, setFeedback] = useState<string | null>(null)

  // 预览日期对应的「与我」计算结果（本地同步算，日期非法时给提示而不抛错）
  const insight = useMemo(() => {
    try {
      return personalDayInsight(profile, viewDate)
    } catch { return null }
  }, [profile, viewDate])
  const selfChart = useMemo(() => {
    if (profile.self === undefined) return null
    try { return computePersonChart(profile.self) } catch { return null }
  }, [profile.self])
  // 犯太岁（0.38.0）：本人单列在上，亲友里今年犯太岁的收成一排标签
  const taiSuiFans = insight === null ? [] : insight.relatives.filter(rel => rel.taiSui?.isFan === true)
  const taiSuiAny = insight !== null && insight.relatives.some(rel => rel.taiSui !== undefined)

  const secondary = 'var(--dsw-alias-label-secondary, #b5b1a9)'
  const fieldStyle: CSSProperties = {
    ...eventFieldStyle,
    background: `color-mix(in srgb, ${palette.gold} 4%, transparent)`,
  }
  const primaryBtn: CSSProperties = {
    padding: '4px 10px', fontSize: 11, borderRadius: 6, cursor: 'pointer',
    border: `1px solid ${palette.seal}`, color: palette.seal, background: `color-mix(in srgb, ${palette.seal} 8%, transparent)`,
  }
  const plainBtn: CSSProperties = {
    padding: '3px 8px', fontSize: 10, borderRadius: 6, cursor: 'pointer',
    border: `1px solid ${palette.revealBorder}`, color: secondary, background: 'transparent',
  }

  const persist = async (next: MyProfile, okText: string): Promise<void> => {
    const message = await myProfileStore.save(next)
    setFeedback(message ?? okText)
  }

  const saveSelf = (): void => {
    const trimmed = selfDate.trim()
    if (trimmed === '') {
      // 留空保存 = 清除本人档案（保留亲友）
      void persist({ relatives: profile.relatives }, '已清除本人出生信息（亲友保留）')
      return
    }
    void persist({
      self: {
        birthDate: trimmed,
        ...(selfHour !== '' ? { birthHour: Number(selfHour) } : {}),
        ...(selfXiYong !== '' ? { xiYongWuXing: selfXiYong as WuXing } : {}),
      },
      relatives: profile.relatives,
    }, '已保存本人档案 ✓')
  }

  const addRelative = (): void => {
    if (profile.relatives.length >= 12) {
      setFeedback('亲友最多 12 人')
      return
    }
    const label = relLabel.trim()
    const bd = relBirthDate.trim()
    if (label === '') { setFeedback('请填写亲友称呼（如「妈妈」「合伙人」）'); return }
    if (bd === '' && branchOfZodiacOption(relZodiac) === undefined) { setFeedback('请选择生肖或填写出生日期'); return }
    let derivedZodiac = relZodiac
    if (bd !== '') {
      try { derivedZodiac = computePersonChart({ birthDate: bd }).zodiac }
      catch { setFeedback('亲友生日不是有效的公历日期'); return }
    }
    const item = {
      id: `r-${Date.now().toString(36)}`,
      label,
      ...(bd !== '' ? { birthDate: bd } : {}),
      zodiac: derivedZodiac,
    }
    void persist({ ...(profile.self !== undefined ? { self: profile.self } : {}), relatives: [...profile.relatives, item] }, `已添加「${label}」✓`)
      .then(() => { setRelLabel(''); setRelBirthDate('') })
  }

  return (
    <div style={{ padding: '8px 12px 12px', fontSize: 11, lineHeight: 1.55, color: palette.ink }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <button type="button" style={plainBtn} onClick={onBack}>‹ 返回日卡</button>
        <span style={{ fontWeight: 600, fontSize: 12 }}>我的黄历</span>
        <span style={{ flex: 1 }} />
        <input
          aria-label="查看日期"
          value={viewDate}
          maxLength={10}
          onChange={e => setViewDate(e.target.value)}
          style={{ ...fieldStyle, width: 104, padding: '2px 6px', fontSize: 11 }}
        />
        <button type="button" style={plainBtn} onClick={() => setViewDate(todayYmd())}>今天</button>
      </div>

      {!snapshot.available && snapshot.loaded && (
        <div style={{ marginBottom: 6, color: palette.ji, fontSize: 10 }}>
          当前宿主不支持档案读写 RPC：页面可预览关系，但档案不会保存，也不会与模型工具同步。
        </div>
      )}
      {error !== null && <div style={{ marginBottom: 6, color: palette.ji, fontSize: 10 }}>读取提示：{error}</div>}

      {/* 1. 某日与我：关系明细 */}
      <div style={{ padding: '6px 8px', borderRadius: 8, border: `1px solid ${palette.revealBorder}`, background: `color-mix(in srgb, ${palette.gold} 5%, transparent)` }}>
        {insight === null ? (
          <div style={{ color: palette.ji }}>日期格式应为有效的 YYYY-MM-DD</div>
        ) : (
          <>
            <div style={{ color: secondary, marginBottom: 3 }}>
              日干支 {insight.dayGanZhi}（天干{insight.dayWuXing.gan} · 地支{insight.dayWuXing.zhi}）
            </div>
            {insight.self !== undefined ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <div>
                  <span style={{ color: palette.gold, fontWeight: 600 }}>十神 · {insight.self.tenGod}</span>
                  <span style={{ color: secondary }}>（日主 {insight.self.dayMaster} · {insight.self.tenGodNote}）</span>
                </div>
                <div>{insight.self.yearRelation.text}</div>
                <div>{insight.self.dayBranchRelation.text}</div>
                {insight.self.xiYongNote !== undefined && <div style={{ color: secondary }}>{insight.self.xiYongNote}</div>}
                {/* 犯太岁（0.38.0）：流年按立春换年；犯太岁用金色强调，不等于凶 */}
                {insight.self.taiSui !== undefined && (
                  <div style={{ color: insight.self.taiSui.isFan ? palette.gold : undefined }} title={insight.self.taiSui.note}>
                    流年 {insight.self.taiSui.yearGanZhi}（{insight.self.taiSui.taiSuiZodiac}年）：{insight.self.taiSui.isFan ? `你${insight.self.taiSui.relations.join('、')}` : '你不犯太岁'}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ color: secondary }}>尚未填写本人出生日期（下方填写后可看十神与本人生肖/日支关系）</div>
            )}
            {insight.relatives.length > 0 && (
              <div style={{ marginTop: 4, borderTop: `1px dashed ${palette.revealBorder}`, paddingTop: 4 }}>
                <div style={{ color: secondary, fontSize: 10, marginBottom: 2 }}>亲友关系</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {insight.relatives.map(rel => (
                    <span
                      key={rel.id}
                      title={rel.note}
                      style={{
                        padding: '1px 6px', borderRadius: 4, fontSize: 10,
                        border: `1px solid ${rel.isChong ? palette.ji : rel.relation !== undefined ? palette.gold : palette.revealBorder}`,
                        color: rel.isChong ? palette.ji : rel.relation !== undefined ? palette.gold : secondary,
                      }}
                    >{rel.label}·{rel.relation ?? '平'}</span>
                  ))}
                </div>
                {/* 流年太岁（0.38.0）：只列今年犯太岁的亲友；都不犯时一句话带过 */}
                {taiSuiAny && (
                  <div style={{ marginTop: 4 }}>
                    <span style={{ color: secondary, fontSize: 10, marginRight: 4 }}>流年太岁</span>
                    {taiSuiFans.length === 0 ? (
                      <span style={{ color: secondary, fontSize: 10 }}>亲友今年不犯太岁</span>
                    ) : taiSuiFans.map(rel => (
                      <span
                        key={`taiSui-${rel.id}`}
                        title={rel.taiSui?.note}
                        style={{
                          display: 'inline-block', marginRight: 4, padding: '1px 6px', borderRadius: 4, fontSize: 10,
                          border: `1px solid ${palette.gold}`, color: palette.gold,
                        }}
                      >{rel.label}·{rel.taiSui?.relations.join('、')}</span>
                    ))}
                  </div>
                )}
              </div>
            )}
            <div style={{ marginTop: 6, display: 'flex', gap: 6, alignItems: 'center' }}>
              <AskModelButton prompt={myAlmanacPrompt(insight)} />
              <span style={{ fontSize: 10, color: secondary }}>传统关系罗列，不断吉凶</span>
            </div>
          </>
        )}
      </div>

      {/* 2. 本人档案 */}
      <div style={{ marginTop: 10, fontWeight: 600, fontSize: 11, color: palette.gold }}>本人档案</div>
      {selfChart !== null && profile.self !== undefined && (
        <div style={{ color: secondary, fontSize: 10, marginTop: 1 }}>
          当前：{profile.self.birthDate}{profile.self.birthHour !== undefined ? ` ${String(profile.self.birthHour).padStart(2, '0')}:00` : '（时辰未知）'}
          {' · '}年柱 {selfChart.yearGanZhi}（生肖 {selfChart.zodiac}） · 日柱 {selfChart.dayGanZhi}（日主 {selfChart.dayMaster}）
        </div>
      )}
      <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 5 }}>
        <input
          aria-label="本人生日"
          placeholder="公历生日 YYYY-MM-DD（如 1990-06-15）"
          value={selfDate}
          maxLength={10}
          onChange={e => setSelfDate(e.target.value)}
          style={fieldStyle}
        />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
          <PaperSelect
            value={selfHour}
            options={[
              { value: '', label: '时辰未知' },
              ...Array.from({ length: 24 }, (_, h) => ({ value: String(h), label: `${String(h).padStart(2, '0')} 时` })),
            ]}
            onChange={value => setSelfHour(value)}
            ariaLabel="本人出生小时"
            style={{ padding: '3px 7px', fontSize: 11, borderRadius: 6, background: 'transparent' }}
          />
          <PaperSelect
            value={selfXiYong}
            options={[
              { value: '', label: '喜用五行：不填（不断喜用）' },
              ...WU_XING_LIST.map(wx => ({ value: wx, label: `喜用五行：${wx}（自填）` })),
            ]}
            onChange={value => setSelfXiYong(value)}
            ariaLabel="自填喜用五行"
            style={{ padding: '3px 7px', fontSize: 11, borderRadius: 6, background: 'transparent' }}
          />
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button type="button" disabled={saving} style={{ ...primaryBtn, opacity: saving ? 0.6 : 1 }} onClick={saveSelf}>
            {saving ? '保存中…' : '保存本人档案'}
          </button>
          {profile.self !== undefined && (
            <button
              type="button"
              disabled={saving}
              style={plainBtn}
              onClick={() => { setSelfDate(''); setSelfHour(''); setSelfXiYong(''); void persist({ relatives: profile.relatives }, '已清除本人档案') }}
            >清除</button>
          )}
          <span style={{ fontSize: 10, color: secondary }}>生日留空保存 = 清除</span>
        </div>
      </div>

      {/* 3. 亲友生肖/生日 */}
      <div style={{ marginTop: 10, fontWeight: 600, fontSize: 11, color: palette.gold }}>重要的人（亲友避冲，{profile.relatives.length}/12）</div>
      {profile.relatives.length > 0 && (
        <div style={{ marginTop: 4, display: 'flex', flexDirection: 'column', gap: 3 }}>
          {profile.relatives.map(rel => (
            <div key={rel.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11 }}>
              <span style={{ fontWeight: 600 }}>{rel.label}</span>
              <span style={{ color: secondary, fontSize: 10 }}>
                肖{rel.zodiac}{rel.birthDate !== undefined ? ` · ${rel.birthDate}` : ''}
              </span>
              <span style={{ flex: 1 }} />
              <button
                type="button"
                disabled={saving}
                style={{ ...plainBtn, padding: '1px 6px', color: palette.ji }}
                onClick={() => { void persist({ ...(profile.self !== undefined ? { self: profile.self } : {}), relatives: profile.relatives.filter(r => r.id !== rel.id) }, `已删除「${rel.label}」`) }}
              >删除</button>
            </div>
          ))}
        </div>
      )}
      <div style={{ marginTop: 5, display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', gap: 4 }}>
          <input
            aria-label="亲友称呼"
            placeholder="称呼（如 妈妈 / 合伙人）"
            value={relLabel}
            maxLength={20}
            onChange={e => setRelLabel(e.target.value)}
            style={{ ...fieldStyle, flex: 1, minWidth: 0 }}
          />
          <input
            aria-label="亲友生日"
            placeholder="生日 YYYY-MM-DD（可空）"
            value={relBirthDate}
            maxLength={10}
            onChange={e => setRelBirthDate(e.target.value)}
            style={{ ...fieldStyle, flex: 1, minWidth: 0 }}
          />
        </div>
        <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <PaperSelect
              value={relZodiac}
              disabled={relBirthDate.trim() !== ''}
              options={['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'].map(z => ({ value: z, label: `生肖：${z}` }))}
              onChange={value => setRelZodiac(value)}
              ariaLabel="亲友生肖"
              style={{ padding: '3px 7px', fontSize: 11, borderRadius: 6, background: 'transparent' }}
            />
          </div>
          <button type="button" disabled={saving} style={primaryBtn} onClick={addRelative}>添加亲友</button>
        </div>
        {relBirthDate.trim() !== '' && (
          <div style={{ fontSize: 10, color: secondary }}>已填生日：生肖将按八字立春换年自动推算，上方生肖下拉暂不生效。</div>
        )}
      </div>

      {(feedback !== null || error !== null) && (
        <div style={{ marginTop: 6, fontSize: 10, color: feedback?.includes('✓') ? palette.seal : feedback !== null ? palette.ji : secondary }}>
          {feedback}
        </div>
      )}

      <div style={{ marginTop: 8, fontSize: 10, color: secondary, lineHeight: 1.6 }}>
        口径说明：生肖按「立春换年柱」（八字口径），1/2 月出生者生肖可能与按春节算的不同；喜用神各流派判定不一，插件不自动断定，仅在你自填后核对今日干支五行是否含该五行。
        档案保存在本机（$DSH_HOME/almanac-profile.json），与对话工具 my_almanac 共用，不联网；也可在对话里直接说“记下我妈妈属猪”“看看今天跟我合不合”。
      </div>
    </div>
  )
}

/** 亲友生肖合法性小检查（与 core 的 ZODIAC_TO_BRANCH 一致）。 */
function branchOfZodiacOption(zodiac: string): string | undefined {
  return ({ 鼠: '子', 牛: '丑', 虎: '寅', 兔: '卯', 龙: '辰', 蛇: '巳', 马: '午', 羊: '未', 猴: '申', 鸡: '酉', 狗: '戌', 猪: '亥' } as Record<string, string>)[zodiac]
}

/**
 * 大事择日工作台（0.33.0）：
 * 按「事项 + 参与者（自动带入我的档案里的本人/亲友）+ 硬条件 + 时段偏好」筛选并透明打分，
 * 输出候选日与吉时；每个候选日可一键「设为日程」（带提醒），Top 3 可「发给模型对比」。
 * 计算全部在本地同步完成（planPickDays 纯函数），不联网。
 */
const PICK_EVENT_CHIPS = ['搬家入宅', '结婚', '订婚', '开业', '签约', '出行', '装修', '求医', '买房', '赴任'] as const

function PickWorkbenchView({ palette, myProfile, onBack, onOpenProfile }: {
  palette: Palette
  myProfile: MyProfile
  onBack: () => void
  onOpenProfile: () => void
}): ReactElement {
  const secondary = 'var(--dsw-alias-label-secondary, #b5b1a9)'
  const [eventInput, setEventInput] = useState('搬家入宅')
  const [startDate, setStartDate] = useState(() => todayYmd())
  const [spanDays, setSpanDays] = useState('60')
  const [weekendOnly, setWeekendOnly] = useState(false)
  const [preferWeekend, setPreferWeekend] = useState(false)
  const [timeWindow, setTimeWindow] = useState<PlanTimeWindow>('any')
  const [avoidClash, setAvoidClash] = useState(true)
  const [requireYi, setRequireYi] = useState(true)
  const [excludeText, setExcludeText] = useState('')
  const [showMore, setShowMore] = useState(false)
  const [useSelf, setUseSelf] = useState(true)
  // 亲友勾选：id → false 表示本次不参与避冲（缺省参与）
  const [relSel, setRelSel] = useState<Record<string, boolean>>({})
  // 临时加人（不写入档案）
  const [extraPeople, setExtraPeople] = useState<{ id: string; label: string; zodiac: string }[]>([])
  const [extraLabel, setExtraLabel] = useState('')
  const [extraZodiac, setExtraZodiac] = useState('马')
  const [result, setResult] = useState<PickPlanResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showRules, setShowRules] = useState(false)
  // 候选日内联「设为日程」表单
  const [schedDate, setSchedDate] = useState<string | null>(null)
  const [schedTitle, setSchedTitle] = useState('')
  const [schedTime, setSchedTime] = useState('')
  const [schedRemind, setSchedRemind] = useState('0')
  const [schedFeedback, setSchedFeedback] = useState<string | null>(null)

  const fieldStyle: CSSProperties = {
    ...eventFieldStyle,
    background: `color-mix(in srgb, ${palette.gold} 4%, transparent)`,
  }
  const chipStyle = (active: boolean, activeColor: string): CSSProperties => ({
    padding: '2px 7px', fontSize: 10, lineHeight: 1.5, borderRadius: 6, cursor: 'pointer',
    border: `1px solid ${active ? activeColor : palette.revealBorder}`,
    background: active ? `color-mix(in srgb, ${activeColor} 14%, transparent)` : 'transparent',
    color: active ? activeColor : palette.ink,
  })
  const plainBtn: CSSProperties = {
    padding: '2px 7px', fontSize: 10, borderRadius: 6, cursor: 'pointer',
    border: `1px solid ${palette.revealBorder}`, color: secondary, background: 'transparent',
  }
  const primaryBtn: CSSProperties = {
    padding: '5px 14px', fontSize: 11, fontWeight: 600, borderRadius: 6, cursor: 'pointer',
    border: `1px solid ${palette.seal}`, color: palette.seal, background: `color-mix(in srgb, ${palette.seal} 8%, transparent)`,
  }

  // 本次参与者（本人 + 勾选亲友 + 临时加人）→ 地支列表；档案变化时自动跟随
  const participants = useMemo(() => {
    const out: { label: string; branch: string }[] = []
    if (useSelf && myProfile.self !== undefined) {
      try { out.push({ label: '本人（我）', branch: computePersonChart(myProfile.self).yearBranch }) } catch { /* 档案异常忽略 */ }
    }
    for (const rel of myProfile.relatives) {
      if (relSel[rel.id] === false) continue
      const branch = branchOfZodiacOption(rel.zodiac)
      if (branch !== undefined) out.push({ label: rel.label, branch })
    }
    for (const p of extraPeople) {
      const branch = branchOfZodiacOption(p.zodiac)
      if (branch !== undefined) out.push({ label: p.label, branch })
    }
    return out
  }, [useSelf, myProfile, relSel, extraPeople])

  const addExtraPerson = (): void => {
    const label = extraLabel.trim()
    if (label === '') return
    setExtraPeople(prev => [...prev, { id: `x-${Date.now().toString(36)}`, label, zodiac: extraZodiac }])
    setExtraLabel('')
  }

  const run = (): void => {
    setSchedDate(null); setSchedFeedback(null)
    try {
      const excludeDates = excludeText.split(/[\s,，、]+/).map(s => s.trim()).filter(s => s !== '')
      const res = planPickDays({
        event: eventInput,
        ...(startDate.trim() !== '' ? { startDate: startDate.trim() } : {}),
        days: Number(spanDays),
        participants,
        avoidClash,
        requireYi,
        weekendOnly,
        preferWeekend: weekendOnly ? false : preferWeekend,
        timeWindow,
        excludeDates,
        limit: 6,
      })
      setResult(res); setError(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e)); setResult(null)
    }
  }

  const openSchedule = (c: PlanCandidate): void => {
    setSchedDate(c.date)
    setSchedTitle(`${eventInput.trim() !== '' ? eventInput.trim() : '重要事项'}（择日）`)
    // 默认全天：吉时常在凌晨/清晨（如寅时 03:00），默认落到吉时会让人意外；需要时从下拉里挑吉时
    setSchedTime('')
    setSchedRemind('0')
    setSchedFeedback(null)
  }

  const confirmSchedule = (c: PlanCandidate): void => {
    const title = schedTitle.trim()
    if (title === '') { setSchedFeedback('请填写日程标题'); return }
    void calendarStore.add({
      title,
      date: c.date,
      ...(schedTime !== '' ? { time: schedTime } : {}),
      repeat: 'none',
      remindBefore: Number(schedRemind),
    }).then(message => {
      if (message === null) {
        setSchedFeedback('已添加日程 ✓（到点会提醒）')
        setSchedDate(null)
      } else {
        setSchedFeedback(message)
      }
    })
  }

  const hasProfilePeople = myProfile.self !== undefined || myProfile.relatives.length > 0

  return (
    <div style={{ padding: '8px 12px 12px', fontSize: 11, lineHeight: 1.55, color: palette.ink }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <button type="button" style={plainBtn} onClick={onBack}>‹ 返回月历</button>
        <span style={{ fontWeight: 600, fontSize: 12 }}>大事择日工作台</span>
        <span style={{ flex: 1 }} />
        <button type="button" style={plainBtn} onClick={onOpenProfile} title="编辑本人与亲友档案（择日避冲自动带入）">我的档案 ›</button>
      </div>

      {/* 1. 事项 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <input
          aria-label="择日事项"
          placeholder="事项（如 搬家入宅 / 结婚 / 开业 / 签约）"
          value={eventInput}
          maxLength={20}
          onChange={e => setEventInput(e.target.value)}
          style={fieldStyle}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
          {PICK_EVENT_CHIPS.map(chip => (
            <button
              key={chip}
              type="button"
              style={chipStyle(eventInput.trim() === chip, palette.seal)}
              onClick={() => setEventInput(chip)}
            >{chip}</button>
          ))}
        </div>
      </div>

      {/* 2. 范围 */}
      <div style={{ marginTop: 6, display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
        <span style={{ color: secondary, fontSize: 10 }}>从</span>
        <input
          aria-label="择日开始日期"
          value={startDate}
          maxLength={10}
          onChange={e => setStartDate(e.target.value)}
          style={{ ...fieldStyle, width: 96, padding: '3px 6px', fontSize: 11 }}
        />
        <button type="button" style={plainBtn} onClick={() => setStartDate(todayYmd())}>今天</button>
        <span style={{ color: secondary, fontSize: 10 }}>往后</span>
        <div style={{ width: 86 }}>
          <PaperSelect
            value={spanDays}
            options={[30, 60, 90, 120, 180].map(n => ({ value: String(n), label: `${n} 天` }))}
            onChange={value => setSpanDays(value)}
            ariaLabel="择日范围天数"
            style={{ padding: '2px 6px', fontSize: 10, borderRadius: 6, background: 'transparent' }}
          />
        </div>
      </div>

      {/* 3. 参与者（避冲） */}
      <div style={{ marginTop: 8 }}>
        <div style={{ fontSize: 10, color: secondary, marginBottom: 3 }}>
          参与者生肖避冲（立春口径，已选 {participants.length} 人）
        </div>
        {!hasProfilePeople && (
          <div style={{ fontSize: 10, color: secondary, marginBottom: 3 }}>
            尚未填写本人/亲友档案：只按通用黄历择日。
            <button type="button" onClick={onOpenProfile} style={{ border: 'none', background: 'transparent', color: palette.seal, fontSize: 10, cursor: 'pointer', padding: '0 2px', textDecoration: 'underline' }}>去填档案</button>
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, alignItems: 'center' }}>
          {myProfile.self !== undefined && (
            <button type="button" style={chipStyle(useSelf, palette.gold)} title="点击切换是否纳入避冲" onClick={() => setUseSelf(v => !v)}>
              本人{useSelf ? ' ✓' : ''}
            </button>
          )}
          {myProfile.relatives.map(rel => {
            const on = relSel[rel.id] !== false
            return (
              <button key={rel.id} type="button" style={chipStyle(on, palette.gold)} title="点击切换是否纳入避冲" onClick={() => setRelSel(prev => ({ ...prev, [rel.id]: !on }))}>
                {rel.label}·{rel.zodiac}{on ? ' ✓' : ''}
              </button>
            )
          })}
          {extraPeople.map(p => (
            <button key={p.id} type="button" style={chipStyle(true, palette.gold)} title="临时加人（不写入档案），点击移除" onClick={() => setExtraPeople(prev => prev.filter(x => x.id !== p.id))}>
              {p.label}·{p.zodiac} ×
            </button>
          ))}
        </div>
        <div style={{ marginTop: 4, display: 'flex', gap: 4, alignItems: 'center' }}>
          <input
            aria-label="临时加人称呼"
            placeholder="临时加人称呼（可选）"
            value={extraLabel}
            maxLength={12}
            onChange={e => setExtraLabel(e.target.value)}
            style={{ ...fieldStyle, flex: 1, minWidth: 0, padding: '3px 6px', fontSize: 10 }}
          />
          <div style={{ width: 68 }}>
            <PaperSelect
              value={extraZodiac}
              options={['鼠', '牛', '虎', '兔', '龙', '蛇', '马', '羊', '猴', '鸡', '狗', '猪'].map(z => ({ value: z, label: `肖${z}` }))}
              onChange={value => setExtraZodiac(value)}
              ariaLabel="临时加人生肖"
              style={{ padding: '2px 6px', fontSize: 10, borderRadius: 6, background: 'transparent' }}
            />
          </div>
          <button type="button" style={plainBtn} onClick={addExtraPerson} disabled={extraLabel.trim() === ''}>+ 加人</button>
        </div>
      </div>

      {/* 4. 偏好与硬条件 */}
      <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
        <button type="button" style={chipStyle(weekendOnly, palette.seal)} title="硬条件：只保留周六/周日" onClick={() => setWeekendOnly(v => !v)}>只要周末</button>
        {!weekendOnly && (
          <button type="button" style={chipStyle(preferWeekend, palette.gold)} title="软偏好：周末候选 +8 分" onClick={() => setPreferWeekend(v => !v)}>偏好周末</button>
        )}
        <button type="button" style={chipStyle(avoidClash, palette.seal)} title="默认剔除当日日支与任何参与者生肖六冲的日子；关闭则保留并扣 20 分" onClick={() => setAvoidClash(v => !v)}>避开冲生肖</button>
        <button type="button" style={chipStyle(requireYi, palette.seal)} title="默认只保留黄历宜该事项的日子；关闭则黄历未明确的日子也进入打分（0 分）" onClick={() => setRequireYi(v => !v)}>只要黄历宜</button>
        <div style={{ width: 124 }}>
          <PaperSelect
            value={timeWindow}
            options={[
              { value: 'any', label: '时段：不限' },
              { value: 'morning', label: '时段：上午' },
              { value: 'afternoon', label: '时段：下午' },
            ]}
            onChange={value => setTimeWindow(value as PlanTimeWindow)}
            ariaLabel="时段偏好"
            style={{ padding: '2px 6px', fontSize: 10, borderRadius: 6, background: 'transparent' }}
          />
        </div>
        <button type="button" style={plainBtn} onClick={() => setShowMore(v => !v)}>{showMore ? '收起 ▴' : '更多 ▾'}</button>
      </div>
      {showMore && (
        <div style={{ marginTop: 4 }}>
          <input
            aria-label="排除日期"
            placeholder="手动排除日期（YYYY-MM-DD，逗号/空格分隔，可空）"
            value={excludeText}
            onChange={e => setExcludeText(e.target.value)}
            style={{ ...fieldStyle, padding: '3px 6px', fontSize: 10 }}
          />
          <div style={{ marginTop: 2, fontSize: 10, color: secondary }}>
            时段偏好：{timeWindowLabel(timeWindow)}（上午按 07:00–12:00、下午按 12:00–18:00 的时辰起始时刻判定）
          </div>
        </div>
      )}

      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <button type="button" style={primaryBtn} onClick={run}>开始择日</button>
        <span style={{ fontSize: 10, color: secondary }}>本地计算 · 透明打分 · 不联网</span>
      </div>
      {error !== null && <div style={{ marginTop: 5, fontSize: 10, color: palette.ji }}>{error}</div>}

      {/* 5. 结果 */}
      {result !== null && (
        <div style={{ marginTop: 10, borderTop: `1px dashed ${palette.revealBorder}`, paddingTop: 8 }}>
          {!result.matchedEvent ? (
            <div>
              <div style={{ fontSize: 10, color: palette.ji, marginBottom: 4 }}>事项「{result.event}」未匹配到黄历词条，请从下面选一个标准说法（或改输入）：</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                {(result.availableTerms ?? []).slice(0, 16).map(term => (
                  <button key={term} type="button" style={chipStyle(false, palette.gold)} onClick={() => setEventInput(term)}>{term}</button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, fontWeight: 600 }}>共扫 {result.totalDays} 天 · 进入打分 {result.totalCandidates} 天 · 列出前 {result.candidates.length} 天</span>
                <span style={{ flex: 1 }} />
                {result.candidates.length > 0 && <AskModelButton prompt={pickPlanAskPrompt(result)} />}
              </div>
              <div style={{ marginTop: 2, fontSize: 10, color: secondary }}>
                剔除：黄历忌/不宜 {result.excluded.byEventJi} · 未明确 {result.excluded.notYi} · 冲生肖 {result.excluded.byClash} · 非周末 {result.excluded.byWeekend} · 手动排除 {result.excluded.manualExcluded}
                <button type="button" onClick={() => setShowRules(v => !v)} style={{ border: 'none', background: 'transparent', color: palette.gold, fontSize: 10, cursor: 'pointer', padding: '0 4px' }}>
                  {showRules ? '收起打分规则 ▴' : '打分规则 ▾'}
                </button>
              </div>
              {showRules && (
                <div style={{ marginTop: 3, padding: '4px 7px', borderRadius: 6, background: `color-mix(in srgb, ${palette.gold} 6%, transparent)`, fontSize: 10, color: secondary, lineHeight: 1.6 }}>
                  {result.scoringNotes.map((line, i) => <div key={i}>· {line}</div>)}
                </div>
              )}
              {schedFeedback !== null && (
                <div style={{ marginTop: 4, fontSize: 10, color: schedFeedback.includes('✓') ? palette.seal : palette.ji }}>{schedFeedback}</div>
              )}
              {result.candidates.length === 0 ? (
                <div style={{ marginTop: 6, fontSize: 10, color: secondary, lineHeight: 1.6 }}>
                  {result.notes.map((n, i) => <div key={i}>{n}</div>)}
                </div>
              ) : (
                <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {result.candidates.map((c, idx) => {
                    const isSched = schedDate === c.date
                    return (
                      <div key={c.date} style={{
                        padding: '6px 8px', borderRadius: 8,
                        border: `1px solid ${idx === 0 ? `color-mix(in srgb, ${palette.gold} 55%, transparent)` : palette.revealBorder}`,
                        background: idx === 0 ? `color-mix(in srgb, ${palette.gold} 7%, transparent)` : 'transparent',
                      }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 12 }}>#{idx + 1} {c.date.slice(5)} {c.weekday}</strong>
                          <span style={{ color: secondary, fontSize: 10 }}>{c.dayGanZhi}日 · {c.lunarText}</span>
                          <span style={{ flex: 1 }} />
                          <span style={{ color: palette.gold, fontWeight: 700, fontSize: 12 }}>{c.score} 分</span>
                        </div>
                        <div style={{ marginTop: 2, display: 'flex', flexWrap: 'wrap', gap: 3 }}>
                          {c.factors.map((f, i) => (
                            <span key={i} style={{
                              fontSize: 10, padding: '0 5px', borderRadius: 4,
                              color: f.points > 0 ? palette.gold : f.points < 0 ? palette.ji : secondary,
                              background: `color-mix(in srgb, ${f.points > 0 ? palette.gold : f.points < 0 ? palette.ji : secondary} 10%, transparent)`,
                            }}>{f.label}{f.points !== 0 ? `（${f.points > 0 ? '+' : ''}${f.points}）` : ''}</span>
                          ))}
                        </div>
                        <div style={{ marginTop: 3, fontSize: 10, color: secondary }}>
                          {c.luckyHours.length > 0
                            ? `传统吉时：${c.luckyHours.map(h => h.label).join('、')}`
                            : '所选时段内无黄道吉时（或不冲参与者生肖的吉时）'}
                        </div>
                        {c.notes.map((n, i) => <div key={i} style={{ marginTop: 2, fontSize: 10, color: palette.ji }}>{n}</div>)}
                        <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                          <button type="button" style={plainBtn} onClick={() => openSchedule(c)}>设为日程</button>
                          <span style={{ fontSize: 10, color: secondary }}>冲{c.chongZodiac} · {c.tianShenType}（{c.tianShen}）· 建除{c.zhiXing}</span>
                        </div>
                        {isSched && (
                          <div style={{ marginTop: 5, padding: '5px 7px', borderRadius: 6, border: `1px solid ${palette.revealBorder}`, display: 'flex', flexDirection: 'column', gap: 4 }}>
                            <input
                              aria-label="日程标题"
                              placeholder="日程标题"
                              value={schedTitle}
                              maxLength={40}
                              onChange={e => setSchedTitle(e.target.value)}
                              style={{ ...fieldStyle, padding: '3px 6px', fontSize: 11 }}
                            />
                            <div style={{ display: 'flex', gap: 4 }}>
                              <div style={{ flex: 1 }}>
                                <PaperSelect
                                  value={schedTime}
                                  options={[
                                    { value: '', label: '全天' },
                                    ...c.luckyHours.map(h => ({ value: h.start, label: `吉时 ${h.start}（${h.name}时）` })),
                                  ]}
                                  onChange={value => setSchedTime(value)}
                                  ariaLabel="日程时间"
                                  style={{ padding: '2px 6px', fontSize: 10, borderRadius: 6, background: 'transparent' }}
                                />
                              </div>
                              <div style={{ flex: 1 }}>
                                <PaperSelect
                                  value={schedRemind}
                                  options={[0, 10, 60, 1440].map(m => ({ value: String(m), label: formatRemindBefore(m) }))}
                                  onChange={value => setSchedRemind(value)}
                                  ariaLabel="提前提醒"
                                  style={{ padding: '2px 6px', fontSize: 10, borderRadius: 6, background: 'transparent' }}
                                />
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                              <button type="button" style={primaryBtn} onClick={() => confirmSchedule(c)}>确认添加日程</button>
                              <button type="button" style={plainBtn} onClick={() => setSchedDate(null)}>取消</button>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                  <div style={{ fontSize: 10, color: secondary, lineHeight: 1.6 }}>
                    {result.notes.filter(n => !n.startsWith('共扫描')).map((n, i) => <div key={i}>· {n}</div>)}
                    <div>· 分值只是本插件列出的传统依据加权，不是概率或保证；最终由你决定。</div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

function EventsView({ palette, snapshot, onBack }: {
  palette: Palette
  snapshot: CalendarSnapshot
  onBack: () => void
}): ReactElement {
  const [title, setTitle] = useState('')
  const [date, setDate] = useState(() => todayYmd())
  const [time, setTime] = useState('')
  const [repeat, setRepeat] = useState<CalendarRepeat>('none')
  const [lunarLeap, setLunarLeap] = useState<LunarLeapMode>('same')
  const [remindBefore, setRemindBefore] = useState<number>(0)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // 正在编辑的事件 id（0.19.0）：null = 新建模式
  const [editingId, setEditingId] = useState<string | null>(null)
  // 仅用于「测试提醒」后刷新系统通知权限文案
  const [, setPermTick] = useState(0)
  // 提醒时是否自动展开卡片（持久化在 uiStore；本地 state 驱动按钮文字刷新）
  const [autoExpand, setAutoExpand] = useState<boolean>(() => uiStore.getSnapshot().reminderAutoExpand !== false)
  // 0.31.0：日程列表筛选（关键词搜标题/备注 + 日期筛选）
  const [filterText, setFilterText] = useState('')
  const [filterDate, setFilterDate] = useState('')
  // 0.46.0 即将到来 + .ics 导出（P0-2）：档案与未来信也在内存里，直接纯函数聚合
  const eventsProfileSnap = useSyncExternalStore(myProfileStore.subscribe, myProfileStore.getSnapshot)
  const eventsJournalSnap = useSyncExternalStore(journalStore.subscribe, journalStore.getSnapshot)
  const [icsNote, setIcsNote] = useState('')
  const eventsToday = todayYmd()
  const upcoming = useMemo(() => upcomingOf({
    from: eventsToday,
    days: 30,
    events: snapshot.events,
    profile: eventsProfileSnap.profile,
    letters: eventsJournalSnap.letters,
    jieQi: jieQiBetween(eventsToday, addDaysYmd(eventsToday, 30)),
  }), [eventsToday, snapshot.events, eventsProfileSnap.profile, eventsJournalSnap.letters])
  const secondary = 'var(--dsw-alias-label-secondary, #b5b1a9)'

  const resetForm = (): void => {
    setEditingId(null)
    setTitle('')
    setDate(todayYmd())
    setTime('')
    setRepeat('none')
    setLunarLeap('same')
    setRemindBefore(0)
    setNote('')
    setError(null)
  }

  const startEdit = (event: CalendarEvent): void => {
    setEditingId(event.id)
    setTitle(event.title)
    setDate(event.date)
    setTime(event.time ?? '')
    setRepeat(event.repeat)
    setLunarLeap(event.lunarLeap ?? 'same')
    setRemindBefore(event.remindBefore)
    setNote(event.note ?? '')
    setError(null)
  }

  const submit = (): void => {
    if (busy) return
    setBusy(true)
    setError(null)
    if (editingId !== null) {
      // 编辑模式：整份提交，time/note 传空串表示清除（变成全天 / 无备注）
      const patch: CalendarEventPatch = {
        title,
        date,
        time,
        repeat,
        lunarLeap: repeat === 'yearly-lunar' ? lunarLeap : 'same',
        remindBefore,
        note,
      }
      void calendarStore.update(editingId, patch).then(message => {
        setBusy(false)
        if (message !== null) { setError(message); return }
        resetForm()
      })
      return
    }
    const input: CalendarEventInput = {
      title,
      date,
      ...(time !== '' ? { time } : {}),
      repeat,
      ...(repeat === 'yearly-lunar' ? { lunarLeap } : {}),
      remindBefore,
      ...(note.trim() !== '' ? { note } : {}),
    }
    void calendarStore.add(input).then(message => {
      setBusy(false)
      if (message !== null) { setError(message); return }
      setTitle('')
      setNote('')
    })
  }

  const remove = (id: string): void => {
    setError(null)
    void calendarStore.remove(id).then(message => { if (message !== null) setError(message) })
  }

  // 按下一次发生时间排序（已无下一次的一次性事件排最后）。
  const sorted = useMemo(() => {
    const now = new Date()
    const list = snapshot.events.map(event => ({ event, next: nextOccurrence(event, now) }))
    list.sort((a, b) => {
      if (a.next === null && b.next === null) return a.event.date.localeCompare(b.event.date)
      if (a.next === null) return 1
      if (b.next === null) return -1
      return a.next.getTime() - b.next.getTime()
    })
    return list
  }, [snapshot.events])

  // 0.31.0：列表筛选——关键词（标题/备注）+ 日期（该日是否发生，含农历周年与闰月规则）
  const keyword = filterText.trim().toLowerCase()
  const dateFilterText = filterDate.trim()
  const dateFilterValid = dateFilterText === '' || isValidYmd(dateFilterText)
  const hasFilter = keyword !== '' || dateFilterText !== ''
  const filtered = useMemo(() => {
    if (!hasFilter) return sorted
    return sorted.filter(({ event }) => matchesCalendarFilter(event, { keyword: filterText, date: dateFilterText }))
  }, [sorted, filterText, dateFilterText, hasFilter])

  /** 导出 .ics：日程 + 生日 + 未拆的未来信 + 未来两年节气，纯本地下载，不发任何网络请求。 */
  const exportIcs = (): void => {
    const from = eventsToday
    const years = 2
    const to = addDaysYmd(from, years * 366)
    const jieQi = jieQiBetween(from, to)
    const items = icsItemsOf({
      events: snapshot.events,
      profile: eventsProfileSnap.profile,
      letters: eventsJournalSnap.letters,
      jieQi,
      from,
      years,
    })
    const ok = downloadText(`dsh-almanac-${from}.ics`, buildIcs(items), 'text/calendar;charset=utf-8')
    setIcsNote(ok
      ? `已导出 ${items.length} 条（日程 / 生日 / 未来信 / 节气），用系统日历打开即可导入。`
      : '导出失败：下载被拦截了，请检查浏览器的下载权限。')
  }
  return (
    <div style={{ padding: '8px 12px 12px', fontSize: 11 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
        <span style={{ fontSize: 12, fontWeight: 600 }}>日程</span>
        <span style={{ flex: 1 }} />
        {snapshot.available && (
          <button
            type="button"
            onClick={exportIcs}
            title="把日程、生日、未拆的未来信与未来两年节气导出成 .ics，可导入手机/电脑系统日历（纯本地文件，不联网）"
            style={{
              padding: '2px 7px', fontSize: 10, borderRadius: 6, cursor: 'pointer',
              border: `1px solid ${palette.revealBorder}`, background: 'transparent', color: palette.gold,
            }}
          >导出 .ics</button>
        )}
      </div>
      {icsNote !== '' && (
        <div style={{ fontSize: 10, color: secondary, marginBottom: 4, lineHeight: 1.6 }}>{icsNote}</div>
      )}
      {snapshot.available && (
        <div style={{ marginBottom: 6 }}>
          <div style={{ fontSize: 10, color: secondary, marginBottom: 2 }}>未来 30 天</div>
          <UpcomingList palette={palette} items={upcoming} />
        </div>
      )}
      {!snapshot.available && snapshot.loaded && (
        <div style={{ color: secondary, lineHeight: 1.7 }}>
          当前宿主版本不支持本地日程（缺少连接服务），升级宿主后可在此添加日程。
        </div>
      )}
      {snapshot.error !== null && (
        <div style={{ marginBottom: 4, color: palette.ji, fontSize: 10 }}>{snapshot.error}</div>
      )}
      {snapshot.available && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px 6px' }}>
            <input
              style={{ ...eventFieldStyle, gridColumn: '1 / -1' }}
              placeholder="标题（如：体检、妈妈生日）"
              value={title}
              maxLength={80}
              onChange={event => setTitle(event.target.value)}
            />
            <PaperDatePicker
              value={date}
              onChange={setDate}
              ariaLabel="日期"
              style={{ padding: '3px 6px', fontSize: 11, borderRadius: 6, background: 'transparent' }}
            />
            <PaperTimePicker value={time} onChange={setTime} ariaLabel="时间" />
            <PaperSelect
              value={repeat}
              options={CALENDAR_REPEATS.map(value => ({ value, label: repeatLabel(value) }))}
              onChange={value => { setRepeat(value as CalendarRepeat) }}
              ariaLabel="重复方式"
              style={{ padding: '3px 7px', fontSize: 11, borderRadius: 6, background: 'transparent' }}
            />
            <PaperSelect
              value={String(remindBefore)}
              options={REMIND_PRESETS.map(minutes => ({ value: String(minutes), label: formatRemindBefore(minutes) }))}
              onChange={value => { setRemindBefore(Number(value)) }}
              ariaLabel="提前提醒"
              style={{ padding: '3px 7px', fontSize: 11, borderRadius: 6, background: 'transparent' }}
            />
            <PaperSelect
              value={repeat === 'yearly-lunar' ? lunarLeap : 'same'}
              options={repeat === 'yearly-lunar'
                ? [
                  { value: 'same', label: '闰月按本月提醒（默认）' },
                  { value: 'skip', label: '闰月跳过不提醒' },
                ]
                : [{ value: 'same', label: '闰月规则（先选「每年农历」）' }]}
              onChange={value => { setLunarLeap(value as LunarLeapMode) }}
              ariaLabel="闰月规则"
              disabled={repeat !== 'yearly-lunar'}
              style={{ gridColumn: '1 / -1', padding: '3px 7px', fontSize: 11, borderRadius: 6, background: 'transparent', opacity: repeat === 'yearly-lunar' ? 1 : 0.55 }}
            />
            <input
              style={{ ...eventFieldStyle, gridColumn: '1 / -1' }}
              placeholder="备注（可选）"
              value={note}
              maxLength={500}
              onChange={event => setNote(event.target.value)}
            />
          </div>
          <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              onClick={submit}
              disabled={busy}
              style={{
                border: `1px solid ${palette.revealBorder}`,
                background: `color-mix(in srgb, ${palette.seal} 12%, transparent)`,
                color: palette.ink,
                borderRadius: 6,
                padding: '3px 10px',
                fontSize: 11,
                cursor: busy ? 'default' : 'pointer',
              }}
            >{busy ? '保存中…' : editingId !== null ? '保存修改' : '添加日程'}</button>
            {editingId !== null && (
              <button
                onClick={resetForm}
                style={{
                  border: `1px solid ${palette.revealBorder}`,
                  background: 'transparent',
                  color: secondary,
                  borderRadius: 6,
                  padding: '3px 8px',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >取消编辑</button>
            )}
            <span style={{ color: secondary, fontSize: 10 }}>
              {editingId !== null ? '修改中：清空时间 = 改回全天' : '时间留空 = 全天（按 09:00 提醒）'}
            </span>
          </div>
          {error !== null && <div style={{ marginTop: 4, color: palette.ji, fontSize: 10 }}>{error}</div>}
          <div style={{ marginTop: 4, display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: secondary, flexWrap: 'wrap' }}>
            <span>系统通知：{notificationPermissionText()}</span>
            <button
              onClick={() => {
                const now = new Date()
                const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
                showReminder(`测试提醒 · ${hm}`)
                window.setTimeout(() => setPermTick(tick => tick + 1), 600)
              }}
              title="立即触发一条测试提醒（卡片横幅 + 尝试系统通知）"
              style={{ border: 'none', background: 'transparent', color: palette.seal, cursor: 'pointer', fontSize: 10, padding: 0, textDecoration: 'underline' }}
            >测试提醒</button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                const next = !autoExpand
                setAutoExpand(next)
                try { uiStore.set({ reminderAutoExpand: next }, { persist: true }) } catch { /* 忽略持久化失败 */ }
              }}
              aria-pressed={autoExpand}
              title="开启：到点提醒时若卡片被收起或隐藏，会自动展开确保看到横幅；关闭：保持卡片当前显隐（系统通知不受影响）"
              style={{ border: 'none', background: 'transparent', color: autoExpand ? palette.seal : secondary, cursor: 'pointer', fontSize: 10, padding: 0, textDecoration: 'underline' }}
            >{autoExpand ? '提醒自动展开：开' : '提醒自动展开：关'}</button>
          </div>
          <div style={{ marginTop: 2, fontSize: 10, lineHeight: 1.6, color: secondary }}>
            后台提醒：宿主进程每 20 秒检查一次，窗口关闭到托盘后仍会弹系统通知；彻底退出应用后不提醒（重新打开时 24 小时内错过提醒补一次）。
          </div>
          <div style={{ marginTop: 8 }}>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', alignItems: 'center' }}>
              <input
                style={{ ...eventFieldStyle, flex: '1 1 110px', width: 'auto', minWidth: 88 }}
                placeholder="搜索标题 / 备注"
                value={filterText}
                maxLength={60}
                aria-label="搜索日程"
                onChange={event => setFilterText(event.target.value)}
              />
              <input
                style={{ ...eventFieldStyle, flex: '0 0 116px', width: 'auto' }}
                placeholder="日期筛选 YYYY-MM-DD"
                value={filterDate}
                maxLength={10}
                aria-label="按日期筛选"
                onChange={event => setFilterDate(event.target.value)}
              />
              <button
                onClick={() => setFilterDate(todayYmd())}
                title="筛选今天发生的日程（含农历周年）"
                style={{ border: `1px solid ${palette.revealBorder}`, background: 'transparent', color: secondary, borderRadius: 6, padding: '2px 6px', fontSize: 10, cursor: 'pointer' }}
              >今天</button>
              {hasFilter && (
                <button
                  onClick={() => { setFilterText(''); setFilterDate('') }}
                  title="清除筛选条件"
                  style={{ border: 'none', background: 'transparent', color: palette.seal, borderRadius: 6, padding: '2px 4px', fontSize: 10, cursor: 'pointer' }}
                >清除筛选</button>
              )}
            </div>
            {!dateFilterValid && (
              <div style={{ marginTop: 2, color: palette.ji, fontSize: 10 }}>日期格式应为 YYYY-MM-DD</div>
            )}
            {hasFilter && dateFilterValid && (
              <div style={{ marginTop: 2, color: secondary, fontSize: 10 }}>
                筛选结果 {filtered.length} / {sorted.length} 条
                {keyword !== '' && ` · 关键词「${filterText.trim()}」`}
                {dateFilterText !== '' && ` · 日期 ${dateFilterText}`}
              </div>
            )}
          </div>
          <div style={{ marginTop: 8 }}>
            {snapshot.events.length === 0
              ? <div style={{ color: secondary, fontSize: 10 }}>还没有日程。添加后会在月历格子里显示 • 标记，到点在应用内提醒。</div>
              : filtered.length === 0
                ? (
                  <div style={{ color: secondary, fontSize: 10, lineHeight: 1.8 }}>
                    没有符合条件的日程。
                    <button
                      onClick={() => { setFilterText(''); setFilterDate('') }}
                      style={{ border: 'none', background: 'transparent', color: palette.seal, cursor: 'pointer', fontSize: 10, padding: '0 4px', textDecoration: 'underline' }}
                    >清除筛选</button>
                  </div>
                )
                : filtered.map(({ event, next }) => (
                <div key={event.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 6, padding: '3px 0', borderTop: `1px solid color-mix(in srgb, ${palette.revealBorder} 60%, transparent)`, background: editingId === event.id ? `color-mix(in srgb, ${palette.gold} 10%, transparent)` : 'transparent' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: palette.ink }}>
                      <span style={{ color: palette.seal }}>{event.time ?? '全天'}</span> {event.title}
                    </div>
                    <div style={{ color: secondary, fontSize: 10, lineHeight: 1.6 }}>
                      {event.date}
                      {event.repeat === 'yearly-lunar' && ` · 农历${lunarMonthDayOf(event.date).monthText}月${lunarMonthDayOf(event.date).dayText}`}
                      {event.repeat !== 'none' ? ` · ${repeatLabel(event.repeat)}` : ''}
                      {event.repeat === 'yearly-lunar' && ` · ${lunarLeapLabel(event.lunarLeap)}`}
                      {' · '}{formatRemindBefore(event.remindBefore)}
                      {dateFilterText !== '' && dateFilterValid && eventOccursOn(event, dateFilterText) && ` · 命中 ${dateFilterText}`}
                      {next !== null && ` · 下次 ${ymdOfLocalDate(next)}${event.time !== undefined ? ` ${event.time}` : ''}`}
                      {event.note !== undefined && ` · ${event.note}`}
                    </div>
                  </div>
                  <button
                    onClick={() => startEdit(event)}
                    title="编辑这条日程"
                    style={{ border: 'none', background: 'transparent', color: palette.seal, cursor: 'pointer', fontSize: 11, padding: 0 }}
                  >编辑</button>
                  <button
                    onClick={() => remove(event.id)}
                    title="删除这条日程"
                    style={{ border: 'none', background: 'transparent', color: secondary, cursor: 'pointer', fontSize: 11, padding: 0 }}
                  >删除</button>
                </div>
              ))}
          </div>
        </>
      )}
      <div style={{ marginTop: 8, color: secondary, fontSize: 10, lineHeight: 1.6 }}>
        到点提醒：卡片顶部必定显示提醒横幅（卡片收起/隐藏时会自动展开）；系统通知由宿主进程在后台弹出
        （0.30.0 起每 20 秒检查一次，窗口关闭到托盘后仍生效）。彻底退出应用后不提醒，重新打开时 24 小时内
        错过的提醒会标「补提醒」补一次。农历周年按农历月/日匹配，闰月默认按本月计（表单里可选「闰月跳过不提醒」）。
        日程保存在本机，不联网；也可在对话里让助手用 calendar_event 添加/修改/删除日程。
      </div>
      <div style={{ marginTop: 6 }}>
        <button
          onClick={onBack}
          style={{ border: 'none', background: 'transparent', color: secondary, fontSize: 10, cursor: 'pointer', padding: 0 }}
        >‹ 返回月历</button>
      </div>
    </div>
  )
}

// —— 年度回顾（0.16.0） ——

/** 年度回顾：只基于本机打卡历史做统计与节令相遇回顾，不做年度运势/预测。 */
function YearReviewView({ year, history, palette, onShiftYear, onOpenLetter, onBack }: {
  year: number
  history: readonly string[]
  palette: Palette
  onShiftYear: (delta: number) => void
  /** 打开年度信（0.20.0） */
  onOpenLetter: () => void
  onBack: () => void
}): ReactElement {
  const summary = useMemo(() => yearSummary(history, year), [history, year])
  // 节令相遇：只对已打卡日期算（最多 400 天），打开年度视图时才懒算一次。
  const encounters = useMemo(() => {
    const jieQi: { date: string; name: string }[] = []
    const festivals: { date: string; name: string }[] = []
    for (const date of summary.dates) {
      const occasion = dayOccasionOf(date)
      if (occasion.jieQi !== '') jieQi.push({ date, name: occasion.jieQi })
      if (occasion.festivals.length > 0) festivals.push({ date, name: occasion.festivals.join('、') })
    }
    return { jieQi, festivals }
  }, [summary.dates])
  const secondary = 'var(--dsw-alias-label-secondary, #b5b1a9)'
  const maxMonth = Math.max(1, ...summary.months)
  const yearQuote = dailyQuote(`${year}-12-31`)
  const md = (date: string): string => date.slice(5).replace('-', '/')
  return (
    <div style={{ padding: '8px 12px 12px', fontSize: 11 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>
        <button style={monthNavBtnStyle} title="上一年" onClick={() => onShiftYear(-1)}>‹</button>
        <span style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: 600 }}>{year}年 · 年度回顾</span>
        <button style={monthNavBtnStyle} title="下一年" onClick={() => onShiftYear(1)}>›</button>
      </div>
      {summary.total === 0 ? (
        <div style={{ padding: '10px 0', color: secondary, lineHeight: 1.7 }}>
          这一年没有打卡记录。
          <br />本机只保留最近 400 天打卡历史，更早的记录无法追溯。
        </div>
      ) : (
        <>
          <div style={{ lineHeight: 1.8 }}>
            <span style={{ color: palette.gold }}>{year} 年打卡 {summary.total} 天</span>
            {summary.longestRun !== null && (
              <span> · 最长连续 {summary.longestRun.days} 天（{md(summary.longestRun.start)}–{md(summary.longestRun.end)}）</span>
            )}
          </div>
          <div style={{ color: secondary, fontSize: 10 }}>
            最早 {summary.first} · 最近 {summary.last} · 记录在本机
          </div>
          {/* 月度分布：12 个月小横条，宽度按当年最高月份归一 */}
          <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '2px 10px' }}>
            {summary.months.map((count, index) => (
              <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ width: 26, color: secondary, fontSize: 10 }}>{index + 1}月</span>
                <span style={{ flex: 1, height: 5, background: `color-mix(in srgb, ${palette.seal} 12%, transparent)`, borderRadius: 3, overflow: 'hidden' }}>
                  <span style={{ display: 'block', height: '100%', width: `${Math.round((count / maxMonth) * 100)}%`, background: palette.seal, opacity: count === 0 ? 0 : 0.75 }} />
                </span>
                <span style={{ width: 18, textAlign: 'right', fontSize: 10, color: count > 0 ? 'var(--dsw-alias-label-primary, #e6e6e6)' : secondary }}>{count}</span>
              </div>
            ))}
          </div>
          {/* 与节令相遇：打卡日恰逢节气/节日的记录（数据来自 lunar-javascript，纯事实展示） */}
          <div style={{ marginTop: 8, lineHeight: 1.7 }}>
            <div style={{ color: palette.gold, fontSize: 11 }}>与节令相遇</div>
            <div style={{ color: secondary, fontSize: 10 }}>
              节气日打卡 {encounters.jieQi.length} 天
              {encounters.jieQi.length > 0 && (
                <span style={{ color: 'var(--dsw-alias-label-primary, #e6e6e6)' }}>
                  ：{encounters.jieQi.map(item => `${item.name} ${md(item.date)}`).join('、')}
                </span>
              )}
            </div>
            {encounters.festivals.length > 0 && (
              <div style={{ color: secondary, fontSize: 10 }}>
                节日打卡 {encounters.festivals.length} 天：
                <span style={{ color: 'var(--dsw-alias-label-primary, #e6e6e6)' }}>{encounters.festivals.map(item => `${item.name} ${md(item.date)}`).join('、')}</span>
              </div>
            )}
          </div>
          {/* 年度一句：取自当年最后一天的古语，标注出处，不做伪个性化总结 */}
          <div style={{ marginTop: 8, fontSize: 11, color: palette.ink }}>「{yearQuote.text}」—— {yearQuote.source}</div>
          <div style={{ color: secondary, fontSize: 10 }}>取自当年最后一天的古语 · 仅供记录与回味</div>
          <div style={{ marginTop: 6 }}>
            <button
              onClick={onOpenLetter}
              title="查看写给这一年的年度信"
              style={{
                border: `1px solid ${palette.revealBorder}`, background: 'transparent', color: palette.ink,
                borderRadius: 6, padding: '2px 8px', fontSize: 10, lineHeight: 1.4, cursor: 'pointer',
              }}
            >年度信 ›</button>
          </div>
        </>
      )}
      <div style={{ marginTop: 8 }}>
        <button
          onClick={onBack}
          style={{ border: 'none', background: 'transparent', color: secondary, fontSize: 10, cursor: 'pointer', padding: 0 }}
        >‹ 返回月历</button>
      </div>
    </div>
  )
}

// —— 月度小结（0.20.0） ——

/** 月度小结视图：只基于本机打卡历史做统计与节令相遇，附可复制分享文本。 */
function MonthSummaryView({ cursor, history, palette, onShiftMonth, onBack }: {
  cursor: { year: number; month: number }
  history: readonly string[]
  palette: Palette
  onShiftMonth: (delta: number) => void
  onBack: () => void
}): ReactElement {
  const summary = useMemo(() => monthSummary(history, cursor.year, cursor.month), [history, cursor.year, cursor.month])
  const shareText = useMemo(() => monthSummaryText(summary), [summary])
  const secondary = 'var(--dsw-alias-label-secondary, #b5b1a9)'
  const md = (date: string): string => date.slice(5).replace('-', '/')
  return (
    <div style={{ padding: '8px 12px 12px', fontSize: 11 }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>
        <button style={monthNavBtnStyle} title="上个月" onClick={() => onShiftMonth(-1)}>‹</button>
        <span style={{ flex: 1, textAlign: 'center', fontSize: 12, fontWeight: 600 }}>{cursor.year}年{cursor.month}月 · 月度小结</span>
        <button style={monthNavBtnStyle} title="下个月" onClick={() => onShiftMonth(1)}>›</button>
      </div>
      {summary.total === 0 ? (
        <div style={{ padding: '8px 0', color: secondary, lineHeight: 1.7 }}>
          这个月还没有打卡记录（共 {summary.daysInMonth} 天）。
          <br />下个月随时可以开始；本机只保留最近 400 天打卡历史。
        </div>
      ) : (
        <>
          <div style={{ lineHeight: 1.8 }}>
            <span style={{ color: palette.gold }}>本月打卡 {summary.total} 天 / {summary.daysInMonth} 天（{summary.rate}%）</span>
          </div>
          {summary.longestRun !== null && summary.longestRun.days > 1 && (
            <div style={{ color: secondary, fontSize: 10 }}>
              最长连续 {summary.longestRun.days} 天（{md(summary.longestRun.start)}–{md(summary.longestRun.end)}）
            </div>
          )}
          <div style={{ color: secondary, fontSize: 10 }}>
            最早 {summary.first} · 最近 {summary.last} · 记录在本机
          </div>
          {(summary.jieQi.length > 0 || summary.festivals.length > 0) && (
            <div style={{ marginTop: 6, lineHeight: 1.7 }}>
              <div style={{ color: palette.gold, fontSize: 11 }}>与节令相遇</div>
              {summary.jieQi.length > 0 && (
                <div style={{ color: secondary, fontSize: 10 }}>
                  节气打卡 {summary.jieQi.length} 天：
                  <span style={{ color: 'var(--dsw-alias-label-primary, #e6e6e6)' }}>{summary.jieQi.map(item => `${item.name} ${md(item.date)}`).join('、')}</span>
                </div>
              )}
              {summary.festivals.length > 0 && (
                <div style={{ color: secondary, fontSize: 10 }}>
                  节日打卡 {summary.festivals.length} 天：
                  <span style={{ color: 'var(--dsw-alias-label-primary, #e6e6e6)' }}>{summary.festivals.map(item => `${item.name} ${md(item.date)}`).join('、')}</span>
                </div>
              )}
            </div>
          )}
          <div style={{ marginTop: 6, color: palette.ink }}>
            {summary.total >= 20
              ? '这个月几乎天天都翻开了黄历，节奏很稳。'
              : summary.total >= 10
                ? '这个月你常来看看，挺好。'
                : `这个月你留下了 ${summary.total} 个日子，都算数。`}
          </div>
          <div style={{ marginTop: 4, fontSize: 11, color: palette.ink }}>「{summary.quote.text}」—— {summary.quote.source}</div>
          <div style={{ color: secondary, fontSize: 10 }}>取自本月最后一天（或最近打卡日）的古语 · 仅供记录与回味</div>
        </>
      )}
      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <CopyTextButton text={shareText} label="复制小结" />
      </div>
      <div style={{ marginTop: 8 }}>
        <button
          onClick={onBack}
          style={{ border: 'none', background: 'transparent', color: secondary, fontSize: 10, cursor: 'pointer', padding: 0 }}
        >‹ 返回月历</button>
      </div>
    </div>
  )
}

// —— 年度信（0.20.0） ——

/** 年度信视图：基于本机打卡历史与当年最后一天古语确定性生成，可复制分享。 */
function YearLetterView({ year, history, palette, onBack }: {
  year: number
  history: readonly string[]
  palette: Palette
  onBack: () => void
}): ReactElement {
  // 年度信升级（P1）：有手账记录时附上真实写过的句子；手账未同步前先用本地缓存，挂载时自动向服务端合并
  const journalState = useSyncExternalStore(journalStore.subscribe, journalStore.getSnapshot)
  useEffect(() => { void syncJournalFromServer() }, [])
  const letter = useMemo(() => yearLetter(history, year, journalState.entries), [history, year, journalState.entries])
  const secondary = 'var(--dsw-alias-label-secondary, #b5b1a9)'
  const dark = isDarkTheme()
  return (
    <div style={{ padding: '8px 12px 12px', fontSize: 11 }}>
      <div style={{ textAlign: 'center', fontSize: 12, fontWeight: 600, marginBottom: 6 }}>{year}年 · 年度信</div>
      <div style={{
        position: 'relative', overflow: 'hidden',
        padding: '10px 12px', borderRadius: 8, lineHeight: 1.9, fontSize: 11,
        border: `1px dashed ${palette.revealBorder}`,
        background: `color-mix(in srgb, ${palette.gold} 6%, transparent)`,
        color: palette.ink,
      }}>
        {/* 年度信底纹（0.21.0）：CC0 公版仙山图，低透明度水印 */}
        <img
          alt=""
          aria-hidden="true"
          src={ART_IMAGES.mountains}
          style={{
            position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: 'auto',
            opacity: dark ? 0.28 : 0.2,
            filter: dark
              ? 'sepia(0.35) saturate(0.65) brightness(1.5) contrast(0.92)'
              : 'sepia(0.25) saturate(0.85) contrast(0.95)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9) 10%, transparent 95%)',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9) 10%, transparent 95%)',
            pointerEvents: 'none', userSelect: 'none',
          }}
        />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ fontWeight: 600, marginBottom: 2 }}>{letter.salutation}</div>
          {letter.paragraphs.map((paragraph, index) => (
            <div key={index} style={{ textIndent: '2em' }}>{paragraph}</div>
          ))}
          <div style={{ marginTop: 6 }}>「{letter.quote.text}」—— {letter.quote.source}</div>
          <div style={{ marginTop: 2, textAlign: 'right', color: secondary, fontSize: 10 }}>—— 来自 dsh-almanac 黄历 · 记录在本机</div>
        </div>
      </div>
      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <CopyTextButton text={letter.text} label="复制年度信" />
      </div>
      <div style={{ marginTop: 8 }}>
        <button
          onClick={onBack}
          style={{ border: 'none', background: 'transparent', color: secondary, fontSize: 10, cursor: 'pointer', padding: 0 }}
        >‹ 返回年度回顾</button>
      </div>
    </div>
  )
}

// —— 浮层容器（独立 React 根，与槽位渲染树完全分离） ——

function AlmanacOverlay(): ReactElement | null {
  const state = useSyncExternalStore(uiStore.subscribe, uiStore.getSnapshot)
  // 只在会话界面显示：dock 桥卸载（去了插件页等）时 conversationActive=false
  if (state.hidden || !conversationActive) return null
  return <AlmanacPanel />
}

let overlayMounted = false

/**
 * 挂浮层容器。守卫必须落在 DOM 上（查 OVERLAY_HOST_ID 是否已存在）而不是模块
 * 变量：宿主可能用新模块实例重复 apply（web 端会话重挂载等场景），模块级 applied
 * 拦不住跨实例重入，会叠出多个浮层根并把宿主 SPA 挤挂。发现旧容器直接移除重建，
 * 让新实例接管渲染。
 */
function ensureOverlayRoot(): void {
  if (typeof document === 'undefined') return
  document.getElementById(OVERLAY_HOST_ID)?.remove()
  const host = document.createElement('div')
  host.id = OVERLAY_HOST_ID
  // 容器不拦截任何事件；只有面板本体（pointerEvents:auto）可交互
  host.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9999;'
  document.body.appendChild(host)
  createRoot(host).render(<AlmanacOverlay />)
  overlayMounted = true
}

// —— dock 槽位：零尺寸锚点 + 会话活跃标记 ——

function DockMarker(): ReactElement {
  useEffect(() => {
    setConversationActive(true)
    return () => { setConversationActive(false) }
  }, [])
  // 零尺寸标记：浮窗初始定位用它向上找对话内容列（≥500px 宽的祖先）。
  return <span id={MARKER_ID} aria-hidden style={{ position: 'absolute', width: 0, height: 0 }} />
}

/** 会话标题栏的「黄历」按钮（0.35.0 起用自绘朱印图标）：卡片被隐藏后的再入口。 */
function HeaderAction(): ReactElement | null {
  const state = useSyncExternalStore(uiStore.subscribe, uiStore.getSnapshot)
  if (!state.hidden) return null
  // 与黄历浮窗同一套纸本配色：卡片收起后，标题栏这个「黄历」再入口仍是纸签样式
  const paper = isDarkTheme() ? PAPER_DARK : PAPER_LIGHT
  return (
    <button
      type="button"
      title="今日黄历"
      aria-label="今日黄历"
      onClick={() => uiStore.set({ hidden: false }, { persist: true })}
      style={{
        ...paperVars(paper),
        display: 'inline-flex', alignItems: 'center', gap: 4,
        fontSize: 12, padding: '3px 9px', borderRadius: 'var(--dsw-radius-sm, 8px)',
        border: `1px solid ${paper.line2}`, background: paper.bg,
        color: paper.ink, cursor: 'pointer',
      }}
    ><AlmanacGlyph size={14} color={paper.red} /><span>黄历</span></button>
  )
}

// ============ 占卜视图（0.8.0） ============
//
// `conversation.view` 注册后，宿主把它渲染成会话标题栏的标签页，选中时占满内容区
// （已实测：标签出现、占满、可切回，且不需要 locale 命名空间）。
//
// 计算全部落在 lib 的纯函数上——与 `/liuyao` 命令和 `gua_divine` 工具共用同一份实现，
// 因此面板里的卦与对话里的卦必然一致。日干同样走 `dayGanOf()`（子时换日），
// 不自己拼日期，避免 23:00 后六神偏移。

/** 占卜方法。ready=false 的先占位，后续版本补齐。 */
type DivinationMethod = 'liuyao' | 'meihua' | 'lingqian' | 'xiaoliuren' | 'ziwei'

const DIVINATION_METHODS: readonly { id: DivinationMethod; label: string; ready: boolean }[] = [
  { id: 'liuyao', label: '六爻', ready: true },
  { id: 'meihua', label: '梅花', ready: true },
  { id: 'lingqian', label: '灵签', ready: true },
  { id: 'xiaoliuren', label: '小六壬', ready: true },
  { id: 'ziwei', label: '紫微', ready: true },
]

// —— 各占卜面板的空状态器物纹样（0.22.0）：自绘 SVG，一套线条语言、各用各的器物 ——

const EMBLEM_STYLE = { opacity: 0.42, color: 'var(--dsw-alias-label-secondary, #6b7280)' } as const

/** 六爻：三枚古钱（外圆内方，带四角小纹）。 */
function LiuyaoEmblem(): ReactElement {
  const coin = (cx: number, cy: number, rotation: number, key: string): ReactElement => (
    <g key={key} transform={`translate(${cx} ${cy}) rotate(${rotation})`}>
      <circle r="23" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle r="19.5" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.55" />
      <rect x="-6.5" y="-6.5" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <path d="M-14 -4 h4 M-14 4 h4 M10 -4 h4 M10 4 h4 M-4 -14 v4 M4 -14 v4 M-4 10 v4 M4 10 v4" stroke="currentColor" strokeWidth="1" opacity="0.55" />
    </g>
  )
  return (
    <svg width="116" height="116" viewBox="0 0 120 120" aria-hidden="true" style={EMBLEM_STYLE}>
      {coin(60, 32, -8, 'a')}
      {coin(36, 78, 10, 'b')}
      {coin(84, 78, -14, 'c')}
    </svg>
  )
}

/** 梅花易数：梅枝与五瓣梅花。 */
function MeihuaEmblem(): ReactElement {
  const blossom = (cx: number, cy: number, r: number, key: string): ReactElement => (
    <g key={key} transform={`translate(${cx} ${cy})`}>
      {[0, 72, 144, 216, 288].map(deg => (
        <circle key={deg} cx="0" cy={-r} r={r * 0.56} transform={`rotate(${deg})`} fill="none" stroke="currentColor" strokeWidth="1.05" />
      ))}
      <circle r={r * 0.34} fill="none" stroke="currentColor" strokeWidth="0.9" />
      <circle r={r * 0.14} fill="currentColor" opacity="0.75" />
    </g>
  )
  return (
    <svg width="116" height="116" viewBox="0 0 120 120" aria-hidden="true" style={EMBLEM_STYLE}>
      <path d="M18 102 C34 86 42 76 52 66 C66 54 76 42 86 28" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M52 66 C64 70 78 70 94 60" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M40 82 C30 74 24 62 24 48" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      {blossom(58, 62, 15, 'b1')}
      {blossom(88, 26, 9, 'b2')}
      <circle cx="72" cy="44" r="3.2" fill="currentColor" opacity="0.65" />
      <circle cx="96" cy="58" r="2.8" fill="currentColor" opacity="0.6" />
      <circle cx="24" cy="46" r="2.6" fill="currentColor" opacity="0.55" />
    </svg>
  )
}

/** 小六壬：六宫掌诀环（六宫点位 + 顺数虚线弧 + 箭头）。 */
function XiaoLiuRenEmblem(): ReactElement {
  const nodes = Array.from({ length: 6 }, (_, index) => {
    const angle = (-90 + index * 60) * (Math.PI / 180)
    return { x: 60 + Math.cos(angle) * 42, y: 60 + Math.sin(angle) * 42 }
  })
  return (
    <svg width="116" height="116" viewBox="0 0 120 120" aria-hidden="true" style={EMBLEM_STYLE}>
      <circle cx="60" cy="60" r="42" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.45" strokeDasharray="2 4" />
      <path d="M60 18 A42 42 0 0 1 96.4 81" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" />
      <path d="M96.4 81 l-5.2 -2.4 M96.4 81 l0.6 -5.6" stroke="currentColor" strokeWidth="1" fill="none" opacity="0.6" />
      {nodes.map((node, index) => (
        <g key={index} transform={`translate(${node.x} ${node.y})`}>
          <circle r="11" fill="none" stroke="currentColor" strokeWidth="1.1" />
          {index === 0
            ? <circle r="3.8" fill="currentColor" opacity="0.75" />
            : <circle r="2.6" fill="none" stroke="currentColor" strokeWidth="0.9" opacity="0.7" />}
        </g>
      ))}
      {/* 掌心：三道短爻纹 */}
      <path d="M49 60 h22 M49 67 h15 M57 53 h15" stroke="currentColor" strokeWidth="1.1" opacity="0.55" strokeLinecap="round" />
    </svg>
  )
}

/** 紫微斗数：星盘（同心圆 + 十二宫刻度 + 北斗星点）。 */
function ZiweiEmblem(): ReactElement {
  const stars: readonly [number, number][] = [
    [50, 36], [58, 30], [66, 34], [72, 42], [66, 50], [58, 52], [52, 46],
  ]
  const links: readonly [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6]]
  return (
    <svg width="116" height="116" viewBox="0 0 120 120" aria-hidden="true" style={EMBLEM_STYLE}>
      <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="1.1" />
      <circle cx="60" cy="60" r="42" fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.55" />
      <circle cx="60" cy="60" r="24" fill="none" stroke="currentColor" strokeWidth="0.8" opacity="0.5" />
      {Array.from({ length: 12 }, (_, index) => (
        <line key={index} x1="60" y1="10" x2="60" y2="18" stroke="currentColor" strokeWidth="1" opacity="0.65" transform={`rotate(${index * 30} 60 60)`} />
      ))}
      {Array.from({ length: 12 }, (_, index) => (
        <line key={index} x1="60" y1="36" x2="60" y2="42" stroke="currentColor" strokeWidth="0.6" opacity="0.4" transform={`rotate(${index * 30 + 15} 60 60)`} />
      ))}
      {links.map(([a, b], index) => (
        <line key={index} x1={stars[a]![0]} y1={stars[a]![1]} x2={stars[b]![0]} y2={stars[b]![1]} stroke="currentColor" strokeWidth="0.9" opacity="0.65" />
      ))}
      {stars.map(([x, y], index) => <circle key={index} cx={x} cy={y} r={index === 3 ? 2.2 : 1.5} fill="currentColor" opacity="0.8" />)}
      {/* 零星星点 */}
      <circle cx="84" cy="74" r="1.3" fill="currentColor" opacity="0.55" />
      <circle cx="38" cy="78" r="1.1" fill="currentColor" opacity="0.5" />
      <circle cx="80" cy="88" r="1" fill="currentColor" opacity="0.45" />
      <circle cx="44" cy="66" r="0.9" fill="currentColor" opacity="0.45" />
    </svg>
  )
}

/** 面板 tab 的小图标：14px 线性 SVG，颜色随文字（currentColor）。 */
function MethodIcon({ id }: { id: DivinationMethod }): ReactElement {
  const common = { width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': true } as const
  if (id === 'liuyao') {
    // 三条横线 = 爻
    return (
      <svg {...common}>
        <path d="M2 3.5h12M2 8h12M2 12.5h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      </svg>
    )
  }
  if (id === 'meihua') {
    // 五瓣花
    return (
      <svg {...common}>
        <g fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="8" cy="8" r="1.5" />
          <path d="M8 6.5V2M9.5 8h4.5M8 9.5v4.5M6.5 8H2" strokeLinecap="round" />
        </g>
      </svg>
    )
  }
  if (id === 'lingqian') {
    // 签筒 + 签
    return (
      <svg {...common}>
        <g fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round">
          <rect x="4.5" y="7.2" width="7" height="6.8" rx="1.2" />
          <path d="M8 7.2V2.2M6.6 3.6 8 1.8l1.4 1.8" />
        </g>
      </svg>
    )
  }
  if (id === 'xiaoliuren') {
    // 六格（3×2）
    return (
      <svg {...common}>
        <g fill="currentColor">
          <circle cx="3.6" cy="5" r="1.3" /><circle cx="8" cy="5" r="1.3" /><circle cx="12.4" cy="5" r="1.3" />
          <circle cx="3.6" cy="11" r="1.3" /><circle cx="8" cy="11" r="1.3" /><circle cx="12.4" cy="11" r="1.3" />
        </g>
      </svg>
    )
  }
  // ziwei：星盘（圆 + 四角星）
  return (
    <svg {...common}>
      <circle cx="8" cy="8" r="5.3" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <path d="M8 3.6l1.2 3.2 3.2 1.2-3.2 1.2L8 12.4l-1.2-3.2L3.6 8l3.2-1.2z" fill="currentColor" opacity="0.85" />
    </svg>
  )
}

/** 爻的画法：阳爻一条实线，阴爻中间断开。 */
const YAO_BAR: Readonly<Record<'阳' | '阴', string>> = { 阳: '▅▅▅▅▅', 阴: '▅▅　▅▅' }

/**
 * 爻名按通行写法：初、上两爻先说位次（初九、上六），
 * 二至五爻先说阴阳（九二、六三）。写反了会出"五九"这种错。
 */
function yaoName(line: LiuyaoLine): string {
  const ORDINAL = ['', '初', '二', '三', '四', '五', '上']
  const numeral = line.yinYang === '阳' ? '九' : '六'
  return line.position === 1 || line.position === 6
    ? `${ORDINAL[line.position]}${numeral}`
    : `${numeral}${ORDINAL[line.position]}`
}

/** 六爻盘面：自上而下六行，动爻描色、世应标注。 */
function LiuyaoBoard({ result, question, direction, longitude }: { result: LiuyaoResult; question?: string; direction?: string; longitude?: string }): ReactElement {
  const [showTrace, setShowTrace] = useState(false)
  // trace 是 0.14.0 新增的可选字段：旧结果没有时按空数组处理
  const trace = Array.isArray(result.trace) ? result.trace : []
  // 0.25.0 / 0.26.0：生成发给模型的提问文本（含所问/方向），并登记为「占卜问」的最近一次结果
  // 0.43.0 流派参考（《增删卜易》口径）：独立计算，不改变盘面与证据卡；有月建日辰才生成
  const schoolReading = liuyaoSchoolReading(result, { direction: direction ?? '综合' })
  const askPrompt = liuyaoAskPrompt(result, { question, direction }, schoolReading === null ? undefined : liuyaoReadingLines(schoolReading))
  useEffect(() => { setLastAskPrompt(askPrompt) }, [askPrompt])
  // 0.28.0：卦例库草稿（只存参数：六爻值 + 日干 + 经度 + 所问/方向，重排时还原同一卦）
  const caseDraft = {
    kind: 'liuyao' as const,
    label: `六爻 · ${result.original.name}${result.changed !== undefined ? ` → ${result.changed.name}` : ''}`,
    boardId: liuyaoBoardId(result),
    question: question ?? '',
    direction: direction ?? '综合',
    params: {
      manual: result.lines.map(line => String(line.value)).join(''),
      dayGan: result.dayGan,
      dayGanZhi: result.dayGanZhi ?? '',
      monthGanZhi: result.monthGanZhi ?? '',
      longitude: longitude ?? '',
      question: question ?? '',
      direction: direction ?? '综合',
    },
  }
  return (
    <div>
      <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 4 }}>
        {result.original.name} <span style={{ fontSize: 20 }}>{result.original.symbol}</span>
      </div>
      <div style={{ fontSize: 12, color: 'var(--dsw-alias-label-secondary, #6b7280)', marginBottom: result.monthGanZhi !== undefined || result.dayGanZhi !== undefined ? 4 : 14 }}>
        {result.palace}宫（{result.palaceWuXing}）· {result.positionName} · 世{result.shi} 应{result.ying} · {result.dayGan}日
      </div>
      {(result.monthGanZhi !== undefined || result.dayGanZhi !== undefined) && (
        <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-secondary, #6b7280)', marginBottom: 14 }}>
          {result.monthGanZhi !== undefined ? `月建 ${result.monthGanZhi}` : ''}
          {result.monthGanZhi !== undefined && result.dayGanZhi !== undefined ? ' · ' : ''}
          {result.dayGanZhi !== undefined ? `日辰 ${result.dayGanZhi}${result.xunKong !== undefined ? `（旬空 ${result.xunKong}）` : ''}` : ''}
          <span style={{ color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>　标记：旺相休囚死 · 月破 · 旬空 · 日冲（客观规则，不断吉凶）</span>
        </div>
      )}
      {result.solarTime !== undefined && result.solarTime.notes.length > 0 && (
        <div style={{ fontSize: 11, marginBottom: 10, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          真太阳时：{result.solarTime.notes.join('；')}（日干按校正后日辰起六神）
        </div>
      )}

      <div style={{
        border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))',
        borderRadius: 'var(--dsw-radius-sm, 8px)',
        overflow: 'hidden',
      }}>
        {[...result.lines].reverse().map((line, index) => (
          <div
            key={line.position}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 12px',
              borderTop: index === 0 ? 'none' : '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.12))',
              // 动爻底色：用 warning 语义色做淡背景，主题切换时自动跟随
              background: line.moving
                ? 'color-mix(in srgb, var(--dsw-alias-state-warn-label, #d97706) 10%, transparent)'
                : 'transparent',
            }}
          >
            <span style={{ width: 34, fontSize: 12, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>{yaoName(line)}</span>
            <span style={{ width: 76, fontSize: 14, letterSpacing: 1 }}>{YAO_BAR[line.yinYang]}</span>
            <span style={{ width: 40, fontSize: 12 }}>{line.liuQin}</span>
            <span style={{ width: 62, fontSize: 12 }}>{line.ganZhi}{line.wuXing}</span>
            <span style={{ width: 40, fontSize: 12, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>{line.liuShen}</span>
            <span style={{ width: 26, fontSize: 12, color: 'var(--dsw-alias-label-error, #dc2626)' }}>{line.shiYing ?? ''}</span>
            <span style={{ fontSize: 12, color: 'var(--dsw-alias-state-warn-label, #d97706)' }}>{line.moving ? '○ 动' : ''}</span>
            {(line.yueState !== undefined || line.yuePo === true || line.xunKong === true || line.riChong === true) && (
              <span style={{ marginLeft: 'auto', fontSize: 11, textAlign: 'right', color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
                {[
                  line.yueState,
                  line.yuePo === true ? '月破' : '',
                  line.xunKong === true ? '旬空' : '',
                  line.riChong === true ? '日冲' : '',
                ].filter(Boolean).join(' · ')}
              </span>
            )}
          </div>
        ))}
      </div>

      <div style={{ marginTop: 12, fontSize: 12, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
        {result.movingLines.length > 0 && result.changed !== undefined
          ? `动爻：第 ${result.movingLines.join('、')} 爻 · 变卦：${result.changed.name} ${result.changed.symbol}（${result.changedPalace ?? '?'}宫）`
          : '六爻皆静，无动爻'}
      </div>
      {trace.length > 0 && (
        <div style={{ marginTop: 8 }}>
          <button
            type="button"
            onClick={() => { setShowTrace(value => !value) }}
            style={{
              padding: 0, border: 'none', background: 'none', cursor: 'pointer', fontSize: 11,
              color: 'var(--dsw-alias-label-tertiary, #9ca3af)',
            }}
          >{showTrace ? '▾' : '▸'} 推导链（可手算复核）</button>
          {showTrace && (
            <ol style={{
              margin: '6px 0 0', paddingLeft: 18, fontSize: 11, lineHeight: 1.9,
              color: 'var(--dsw-alias-label-secondary, #6b7280)',
            }}>
              {trace.map((step, index) => (
                <li key={`${step.label}-${String(index)}`}>
                  <span style={{ fontWeight: 600 }}>{step.label}</span>：{step.detail}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      <CompanionSection kind="liuyao" question={question} direction={direction} basePrompt={askPrompt}
        traditionalLines={[`本卦 ${result.original.name}（上${result.original.upper}下${result.original.lower}）${result.changed !== undefined ? ` · 变卦 ${result.changed.name}` : ''} · ${result.positionName}`, `动爻：${result.movingLines.length > 0 ? `第 ${result.movingLines.join('、')} 爻` : '无（六爻皆静）'} · 世爻第 ${result.shi} 爻 / 应爻第 ${result.ying} 爻`]} />
      {schoolReading !== null && (
        <SchoolReadingCard
          school={schoolReading.school}
          summary={schoolReading.summary}
          details={schoolReading.details}
          candidates={schoolReading.yingQi.map(q => q.text)}
          basis={schoolReading.basis}
          disclaimer={schoolReading.disclaimer}
        />
      )}
      <EvidenceCard card={liuyaoEvidenceCard(result)} />
      <ReadingGuide sections={liuyaoGuide(result, { question, direction })} extra={<><AskModelButton prompt={askPrompt} /><SaveCaseButton draft={caseDraft} /></>} />
      <ZhouyiPanel reading={zhouyiReading(result.original.name, result.movingLines)} />
      <div style={{ marginTop: 8, fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
        六亲以本卦宫为准，变卦以其自身宫为准。客观盘面只列装卦事实；上方「流派参考」按《增删卜易》口径单独列出（民俗解读，非预测）。
      </div>
    </div>
  )
}

/** 六爻交互区：左侧摇卦/手输，右侧盘面。 */
// ============ 最近排过 / 看示例（0.12.0） ============
//
// 借自 dsh-metaphysics 的做法，但刻意收窄：
//   1. 存的是**输入参数**，不是排盘结果——结果可以重算，参数每次都要重新敲；
//   2. 只存本机 localStorage，不上传，界面会写明；
//   3. 每个面板独立命名空间，最多 5 条，重复键去重后挪到最前。

interface RecentEntry {
  /** 同一面板内的去重键 */
  key: string
  /** chip 上显示的文字 */
  label: string
  /** 点击回填用的参数 */
  params: Record<string, string>
}

const RECENT_KEY = 'dsh-almanac-recent-v1'
const RECENT_LIMIT = 5

function readRecentMap(): Record<string, RecentEntry[]> {
  try {
    const raw = window.localStorage.getItem(RECENT_KEY)
    if (raw === null) return {}
    const parsed: unknown = JSON.parse(raw)
    if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    return parsed as Record<string, RecentEntry[]>
  } catch {
    return {} // localStorage 不可用（隐私模式等）：当作没有历史
  }
}

function loadRecent(kind: string): RecentEntry[] {
  const list = readRecentMap()[kind]
  return Array.isArray(list) ? list.slice(0, RECENT_LIMIT) : []
}

function storeRecent(kind: string, entry: RecentEntry): void {
  try {
    const map = readRecentMap()
    const rest = (map[kind] ?? []).filter(item => item.key !== entry.key)
    map[kind] = [entry, ...rest].slice(0, RECENT_LIMIT)
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(map))
  } catch {
    /* 写失败不影响排盘 */
  }
}

function dropRecent(kind: string): void {
  try {
    const map = readRecentMap()
    delete map[kind]
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(map))
  } catch {
    /* 同上 */
  }
}

/** 面板内的「最近」状态：读初值、追加、清空。 */
function useRecent(kind: string): {
  items: RecentEntry[]
  remember: (entry: RecentEntry) => void
  forget: () => void
} {
  const [items, setItems] = useState<RecentEntry[]>(() => loadRecent(kind))
  const remember = (entry: RecentEntry): void => {
    storeRecent(kind, entry)
    setItems(loadRecent(kind))
  }
  const forget = (): void => {
    dropRecent(kind)
    setItems([])
  }
  return { items, remember, forget }
}

/** 左栏的「最近排过」列表：为空时整块不渲染。 */
function RecentChips({ items, onPick, onClear }: {
  items: RecentEntry[]
  onPick: (entry: RecentEntry) => void
  onClear: () => void
}): ReactElement | null {
  if (items.length === 0) return null
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <span style={{ fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>最近排过</span>
        <button
          type="button"
          onClick={onClear}
          style={{ fontSize: 11, padding: 0, border: 'none', background: 'none', color: 'var(--dsw-alias-label-tertiary, #9ca3af)', cursor: 'pointer' }}
        >清空</button>
      </div>
      {items.map(entry => (
        <button
          key={entry.key}
          type="button"
          onClick={() => { onPick(entry) }}
          title={entry.label}
          style={{
            textAlign: 'left', padding: '5px 8px', fontSize: 11,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
            background: 'transparent', color: 'var(--dsw-alias-label-secondary, #6b7280)',
            cursor: 'pointer', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          }}
        >{entry.label}</button>
      ))}
    </div>
  )
}

/** 小号的「看示例」文字按钮：填入一组示例参数并直接排一次。 */
function ExampleButton({ onClick }: { onClick: () => void }): ReactElement {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        padding: 0, fontSize: 11, border: 'none', background: 'none', alignSelf: 'center',
        color: 'var(--dsw-alias-label-secondary, #6b7280)', cursor: 'pointer',
        textDecoration: 'underline', textUnderlineOffset: 3,
      }}
    >看示例</button>
  )
}

/**
 * 解析可选的经度输入（0.14.0）：空串 → 无值（按钟表时间）；非法 → 返回错误提示。
 * 六爻/梅花/小六壬/紫微四个面板共用同一套校验与提示文案。
 */
function parseLongitude(raw: string): { value?: number; error?: string } {
  const text = raw.trim()
  if (text === '') return {}
  const parsed = Number(text)
  if (!Number.isFinite(parsed) || parsed < -180 || parsed > 180) {
    return { error: '经度取 -180 到 180，东经为正（如北京 116.4、乌鲁木齐 87.6）' }
  }
  return { value: parsed }
}

function LiuyaoPanel({ replay }: { replay?: { nonce: number; params: Record<string, string> } }): ReactElement {
  // 2026-12-31：窄屏容器查询——左栏与结果区上下堆叠
  const rootRef = useRef<HTMLDivElement>(null)
  const narrow = useNarrow(rootRef)
  const [result, setResult] = useState<LiuyaoResult | null>(null)
  const [tossing, setTossing] = useState(false)
  const [manual, setManual] = useState('')
  const [longitude, setLongitude] = useState('')
  // 0.26.0：所问之事 + 询问方向（改问题/方向不重摇卦，只影响解读与提问文本）
  const [question, setQuestion] = useState('')
  const [direction, setDirection] = useState<DivinationDirection>('综合')
  // 0.43.0 晚子时口径：默认 false = 23 点换日（getDayInGanZhiExact）；true = 晚子时日柱仍算当天（sect 2）
  const [sect2, setSect2] = useState(false)
  const [hint, setHint] = useState('')
  const { items: recent, remember, forget } = useRecent('liuyao')
  const { guard: guardRepeat, modal: guardModal } = useRepeatInquiryGuard()

  /** 按当前（可选经度校正后的）起卦时刻取日干、月建/日辰干支与校正摘要（与工具 guaPillarsOf 同源）。 */
  const clockOf = (lng: number | undefined): { dayGan: string; dayGanZhi: string; monthGanZhi: string; adjustment?: LiuyaoResult['solarTime'] } => {
    const correction = lng === undefined ? undefined : { longitude: lng }
    const p = guaPillarsOf(undefined, undefined, sect2 ? { ...(correction ?? {}), sect: 2 } : correction)
    return {
      dayGan: p.dayGan,
      dayGanZhi: p.dayGanZhi,
      monthGanZhi: p.monthGanZhi,
      adjustment: castClockOf(undefined, undefined, correction).adjustment,
    }
  }

  /**
   * 摇卦：900ms 的延迟不是装饰——一是给"掷六次"一个可感知的节奏，
   * 二是防止连点在同一帧内反复计算。
   */
  const startToss = (): void => {
    if (tossing) return
    const lng = parseLongitude(longitude)
    if (lng.error !== undefined) {
      setHint(lng.error)
      return
    }
    // 「一事不三占」：若 72h 内问过同一具体问题，先给温柔回看卡（示例与回放不走这里）
    guardRepeat(question, direction, () => {
      setHint('')
      setTossing(true)
      window.setTimeout(() => {
        const { dayGan, dayGanZhi, monthGanZhi, adjustment } = clockOf(lng.value)
        const next = buildLiuyao(undefined, dayGan, adjustment, { dayGanZhi, monthGanZhi })
        setResult(next)
        recentInquiryStore.record({
          kind: 'liuyao', question: question.trim(), direction,
          label: `${next.original.name}${next.changed !== undefined ? ` → ${next.changed.name}` : ''}`,
          summary: `${next.palace}宫（${next.palaceWuXing}）· ${next.positionName}${next.movingLines.length > 0 ? ` · 动爻第 ${next.movingLines.join('、')} 爻` : ' · 六爻安静'}`,
        })
        setTossing(false)
      }, 900)
    })
  }

  /**
   * 手输六爻：接受六个 6/7/8/9，自初爻起。
   *
   * 允许两种形态，因为 6-9 都是单字符，连写不存在歧义：
   *   · 连写：978678
   *   · 分隔：9 7 8 6 7 8 / 9,7,8,6,7,8 / 9、7、8、6、7、8
   * 先把分隔符全部去掉再校验六位，两种写法走同一条路径。
   */
  const castManual = (raw?: string, lngRaw?: string, override?: { question?: string; direction?: DivinationDirection }): void => {
    const compact = (raw ?? manual).replace(/[\s,，、]+/g, '')
    if (!/^[6-9]{6}$/.test(compact)) {
      setHint('需要六个 6/7/8/9，可连写 978678，或空格分隔 9 7 8 6 7 8')
      return
    }
    const lngText = (lngRaw ?? longitude).trim()
    const lng = parseLongitude(lngText)
    if (lng.error !== undefined) {
      setHint(lng.error)
      return
    }
    setHint('')
    const { dayGan, dayGanZhi, monthGanZhi, adjustment } = clockOf(lng.value)
    const next = buildLiuyao([...compact].map(Number), dayGan, adjustment, { dayGanZhi, monthGanZhi })
    setResult(next)
    setLongitude(lngText)
    // 摇卦是随机的、没法回放；只有手输的六爻值可复现，才记入「最近」
    const q = (override?.question ?? question).trim()
    const dir = override?.direction ?? direction
    recentInquiryStore.record({
      kind: 'liuyao', question: q, direction: dir,
      label: `${next.original.name}${next.changed !== undefined ? ` → ${next.changed.name}` : ''}`,
      summary: `${next.palace}宫（${next.palaceWuXing}）· ${next.positionName}${next.movingLines.length > 0 ? ` · 动爻第 ${next.movingLines.join('、')} 爻` : ' · 六爻安静'}`,
    })
    remember({
      key: `${compact}|${lngText}`,
      label: `${compact}${lngText === '' ? '' : ` · 经度 ${lngText}`} · ${next.original.name}${next.changed !== undefined ? ` → ${next.changed.name}` : ''}`,
      params: { manual: compact, longitude: lngText, question: q, direction: dir },
    })
  }

  // 0.28.0：卦例库「重排」回填：用存下的六爻值与日干还原同一卦（含六神），不重摇
  useEffect(() => {
    if (replay === undefined) return
    const p = replay.params
    const compact = (p.manual ?? '').replace(/[\s,，、]+/g, '')
    const q = p.question ?? ''
    const dir = normalizeDirection(p.direction)
    setManual(compact)
    setLongitude(p.longitude ?? '')
    setQuestion(q)
    setDirection(dir)
    if (!/^[6-9]{6}$/.test(compact)) return
    const dayGan = p.dayGan !== undefined && p.dayGan !== '' ? p.dayGan : undefined
    // 新卦例带有日辰/月建干支时一并还原旬空与月破等客观层；旧卦例无这两个参数则只还原六神（向后兼容）
    const pillars = p.dayGanZhi !== undefined && p.dayGanZhi !== '' && p.monthGanZhi !== undefined && p.monthGanZhi !== '' && dayGan !== undefined
      ? { dayGanZhi: p.dayGanZhi, monthGanZhi: p.monthGanZhi }
      : undefined
    const next = buildLiuyao([...compact].map(Number), dayGan, undefined, pillars)
    setResult(next)
    remember({
      key: `${compact}|${p.longitude ?? ''}`,
      label: `${compact}${(p.longitude ?? '') === '' ? '' : ` · 经度 ${p.longitude ?? ''}`} · ${next.original.name}${next.changed !== undefined ? ` → ${next.changed.name}` : ''}`,
      params: { manual: compact, longitude: p.longitude ?? '', question: q, direction: dir },
    })
  }, [replay?.nonce])

  return (
    <div ref={rootRef} style={{ display: 'flex', flexDirection: narrow ? 'column' : 'row', flex: 1, minHeight: 0 }}>
      {/* 左：操作区 */}
      <div style={{
        width: narrow ? '100%' : 244, flexShrink: 0, padding: narrow ? '14px 16px' : '20px 18px', overflow: 'auto',
        ...(narrow
          ? { borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }
          : { borderRight: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }),
        display: 'flex', flexDirection: 'column', gap: 14,
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
          {[0, 1, 2].map(index => (
            <div
              key={index}
              style={{
                width: 42, height: 42, borderRadius: '50%',
                border: '2px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 14, color: 'var(--dsw-alias-label-secondary, #6b7280)',
                // 摇动时转半圈再回正：transition 比 keyframes 省事，效果足够
                transform: tossing ? 'rotate(180deg)' : 'none',
                transition: 'transform 0.45s ease',
              }}
            >吉</div>
          ))}
        </div>

        <AskContextFields question={question} onQuestion={setQuestion} direction={direction} onDirection={setDirection} />

        <button
          type="button"
          onClick={() => setSect2(v => !v)}
          aria-pressed={sect2}
          title="流派之别：晚子时（23:00–24:00）日柱是按次日（默认，23 点换日）还是仍算当天；月建始终按节气交节换月"
          style={{
            padding: '4px 8px', fontSize: 11, cursor: 'pointer', alignSelf: 'flex-start',
            borderRadius: 6,
            border: `1px solid ${sect2 ? 'var(--dsw-alias-brand-primary, #4f6ef7)' : 'var(--dsw-alias-border-l2, rgba(128,128,128,0.32))'}`,
            background: 'transparent',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
          }}
        >晚子时日柱按当天（sect 2）{sect2 ? ' ✓' : ''}</button>

        <button
          type="button"
          onClick={startToss}
          disabled={tossing}
          style={{
            padding: '10px 0', fontSize: 13, fontWeight: 600,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
            background: tossing ? 'transparent' : 'var(--dsw-menu-surface-fill, rgba(128,128,128,0.08))',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
            cursor: tossing ? 'default' : 'pointer',
          }}
        >{tossing ? '摇卦中…' : '摇卦'}</button>

        <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)', textAlign: 'center' }}>
          或按手中所摇结果输入（连写或空格分隔）
        </div>

        <input
          value={manual}
          onChange={event => { setManual(event.target.value) }}
          placeholder="978678 或 9 7 8 6 7 8"
          style={{
            padding: '8px 10px', fontSize: 12, boxSizing: 'border-box', width: '100%',
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
            background: 'transparent',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
          }}
        />
        <button
          type="button"
          onClick={() => { guardRepeat(question, direction, () => { castManual() }) }}
          style={{
            padding: '7px 0', fontSize: 12,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
            background: 'transparent',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
            cursor: 'pointer',
          }}
        >按此起卦</button>

        <ExampleButton onClick={() => { setManual('978678'); castManual('978678') }} />

        {hint !== '' && (
          <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-error, #dc2626)' }}>{hint}</div>
        )}

        <RecentChips
          items={recent}
          onPick={entry => {
            const raw = entry.params.manual ?? ''
            const q = entry.params.question ?? ''
            const dir = normalizeDirection(entry.params.direction)
            setManual(raw)
            setQuestion(q)
            setDirection(dir)
            castManual(raw, undefined, { question: q, direction: dir })
          }}
          onClear={forget}
        />

        <div style={{ marginTop: 'auto', fontSize: 11, lineHeight: 1.6, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          起卦时刻决定日干，六神据此起。日辰默认按子时换日（23 点后算次日），可切换「晚子时日柱按当天」。
        </div>
      </div>

      {/* 右：盘面 */}
      <div style={{ flex: 1, minWidth: 0, padding: narrow ? '14px 16px' : '20px 24px', overflow: 'auto' }}>
        {result === null
          ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
              <LiuyaoEmblem />
              <div style={{ fontSize: 13, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
                点「摇卦」起一卦，或按手中所摇输入六爻
              </div>
              <CompanionEmptyHint onPick={openCheckinAt} />
            </div>
          )
          : <LiuyaoBoard result={result} question={question} direction={direction} longitude={longitude} />}
      </div>
      {guardModal}
    </div>
  )
}

// ============ 梅花易数 ============

/** 梅花盘面：本卦/互卦/变卦并列，附体用与起卦数。 */
function MeihuaBoard({ result, question, direction, caseParams }: { result: MeihuaResult; question?: string; direction?: string; caseParams?: Record<string, string> }): ReactElement {
  const hexes = [
    { label: '本卦', hex: result.original },
    { label: '互卦', hex: result.mutual },
    { label: '变卦', hex: result.changed },
  ]
  // 0.25.0 / 0.26.0：生成发给模型的提问文本（含所问/方向），并登记为「占卜问」的最近一次结果
  // 0.43.0 流派参考（《梅花易数·体用总诀》口径）：独立计算，不改变盘面与证据卡
  const schoolReading = meihuaSchoolReading(result)
  const askPrompt = meihuaAskPrompt(result, { question, direction }, meihuaReadingLines(schoolReading))
  useEffect(() => { setLastAskPrompt(askPrompt) }, [askPrompt])
  // 0.28.0：卦例库草稿（只存起卦输入参数 + 所问/方向）
  const caseDraft = {
    kind: 'meihua' as const,
    label: result.mode === 'number' && result.castNumbers !== undefined
      ? `梅花 · 报数 ${result.castNumbers.upper}·${result.castNumbers.lower} · ${result.original.name}`
      : `梅花 · ${result.original.name}`,
    boardId: meihuaBoardId(result),
    question: question ?? '',
    direction: direction ?? '综合',
    params: caseParams ?? {},
  }
  return (
    <div>
      {/* 三卦卡片：本卦为主（放大、品牌底、左竖线），互卦/变卦为次（缩小、降透明度）
          整体居中——三卡总宽约 390px，容器 660px，左对齐会明显偏左 */}
      <div style={{ display: 'flex', gap: 20, marginBottom: 24, flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'center' }}>
        {hexes.map(({ label, hex }, index) => {
          const primary = index === 0
          return (
            <div
              key={label}
              style={{
                textAlign: 'center',
                padding: primary ? '14px 18px' : '10px 14px',
                minWidth: primary ? 132 : 108,
                borderRadius: 'var(--dsw-radius-md, 10px)',
                border: '1px solid ' + (primary
                  ? 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 45%, transparent)'
                  : 'var(--dsw-alias-border-l1, rgba(128,128,128,0.2))'),
                // 深色主题下 6% 几乎不可见，提到 14%；再在左侧压一条品牌色竖线做"卦签"的边
                background: primary
                  ? 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 14%, transparent)'
                  : 'transparent',
                boxShadow: primary ? 'inset 3px 0 0 var(--dsw-alias-brand-primary, #4f6ef7)' : 'none',
                opacity: primary ? 1 : 0.8,
              }}
            >
              <div style={{ fontSize: 11, marginBottom: 6, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>{label}</div>
              <div style={{ fontSize: primary ? 32 : 24, lineHeight: 1.1 }}>{hex.symbol}</div>
              <div style={{ fontSize: primary ? 15 : 13, fontWeight: primary ? 600 : 400, marginTop: 8 }}>{hex.name}</div>
              <div style={{ fontSize: 11, marginTop: 2, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
                上{hex.upper} 下{hex.lower}
              </div>
            </div>
          )
        })}
      </div>

      {/* —— P1：信息分三组 —— */}
      {/* 第一组：体用。两列 grid，label 次要色、值主色，避免冒号参差 */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'auto 1fr auto 1fr',
        gap: '3px 10px', fontSize: 12, marginBottom: 10,
      }}>
        <span style={{ color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>体</span>
        <span>{result.ti}（{result.tiWuXing}）</span>
        <span style={{ color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>用</span>
        <span>{result.yong}（{result.yongWuXing}）</span>
      </div>
      <div style={{ fontSize: 12, marginBottom: 14 }}>
        <span style={{ color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>关系　</span>
        {result.relation}
      </div>

      {/* 第二组：动爻。单独强调——这是断卦时最先看的字段 */}
      <div style={{
        borderTop: '1px dashed var(--dsw-alias-border-l1, rgba(128,128,128,0.28))',
        paddingTop: 10, marginBottom: 10, fontSize: 12,
      }}>
        <span style={{ color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>动爻　</span>
        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--dsw-alias-state-warn-label, #b45309)' }}>
          第 {result.movingLine} 爻
        </span>
      </div>

      {/* 第三组：起卦依据。降到 11px 作脚注，不与盘面抢视线 */}
      <div style={{
        borderTop: '1px dashed var(--dsw-alias-border-l1, rgba(128,128,128,0.28))',
        paddingTop: 10, fontSize: 11, lineHeight: 1.9,
        color: 'var(--dsw-alias-label-tertiary, #9ca3af)',
      }}>
        {/* 报数起卦（0.38.0）：摊开两个数怎么取的卦；时间起卦仍是年月日时四项 */}
        {result.mode === 'number' && result.castNumbers !== undefined ? (
          <>
            <div>所报两数：上卦数 {result.castNumbers.upper} · 下卦数 {result.castNumbers.lower}</div>
            <div>{result.castNumbers.upper} ÷ 8 → 上卦 {result.upperNum}　{result.castNumbers.lower} ÷ 8 → 下卦 {result.lowerNum}</div>
            <div>动爻：{result.castNumbers.upper} + {result.castNumbers.lower}{result.castNumbers.hourAdded > 0 ? ` + 时辰 ${result.castNumbers.hourAdded}` : ''} = {result.numbers.totalSum} → 第 {result.movingLine} 爻</div>
          </>
        ) : (
          <>
            <div>年 {result.numbers.year} · 月 {result.numbers.month} · 日 {result.numbers.day} · 时 {result.numbers.hour}</div>
            <div>上卦和 {result.numbers.upperSum}　总数 {result.numbers.totalSum}</div>
          </>
        )}
        <div>{result.solarText} · {result.lunarText} · {result.shiChen}</div>
        {result.solarTime !== undefined && result.solarTime.notes.length > 0 && (
          <div>真太阳时：{result.solarTime.notes.join('；')}</div>
        )}
      </div>

      <CompanionSection kind="meihua" question={question} direction={direction} basePrompt={askPrompt}
        traditionalLines={[`${result.original.name}（互 ${result.mutual.name}） → 变 ${result.changed.name}`, `体卦 ${result.ti}（${result.tiWuXing}）· 用卦 ${result.yong}（${result.yongWuXing}）· 体用关系：${result.relation}`]} />
      <SchoolReadingCard
        school={schoolReading.school}
        summary={schoolReading.summary}
        details={schoolReading.details}
        candidates={[]}
        basis={schoolReading.basis}
        disclaimer={schoolReading.disclaimer}
      />
      <EvidenceCard card={meihuaEvidenceCard(result)} />
      <ReadingGuide sections={meihuaGuide(result, { question, direction })} extra={<><AskModelButton prompt={askPrompt} /><SaveCaseButton draft={caseDraft} /></>} />
      <ZhouyiPanel reading={zhouyiReading(result.original.name, [result.movingLine])} />
      <div style={{ marginTop: 12, fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
        客观盘面只给体用五行关系；上方「流派参考」按《梅花易数·体用总诀》口径单独列出（民俗解读，非预测）。
      </div>
    </div>
  )
}

/** 梅花起卦方式（0.38.0）：时间起卦（年月日时）/ 报数起卦（两个数）。 */
type MeihuaCastMode = 'time' | 'number'

/** 一次起卦的全部输入（按钮、示例、「最近排过」、卦例库重排四条路径共用）。 */
interface MeihuaCastInput {
  mode: MeihuaCastMode
  date: string
  hour: string
  longitude: string
  /** 报数起卦的两个数（原文，未解析） */
  upper: string
  lower: string
  addHour: boolean
}

/** 「最近排过」/ 卦例库里存的字符串参数 → 起卦输入（缺的字段按时间起卦的默认值）。 */
function meihuaCastInputOf(params: Record<string, string>): MeihuaCastInput {
  return {
    mode: params.mode === 'number' ? 'number' : 'time',
    date: params.date ?? '',
    hour: params.hour ?? '',
    longitude: params.longitude ?? '',
    upper: params.upper ?? '',
    lower: params.lower ?? '',
    addHour: params.addHour === '1',
  }
}

/** 梅花交互：默认按当前时刻起卦，也可指定日期时辰复盘；0.38.0 起可切到报数起卦。 */
function MeihuaPanel({ replay }: { replay?: { nonce: number; params: Record<string, string> } }): ReactElement {
  // 2026-12-31：窄屏容器查询——左栏与结果区上下堆叠
  const rootRef = useRef<HTMLDivElement>(null)
  const narrow = useNarrow(rootRef)
  const [result, setResult] = useState<MeihuaResult | null>(null)
  const [mode, setMode] = useState<MeihuaCastMode>('time')
  const [date, setDate] = useState('')
  const [hour, setHour] = useState('')
  const [longitude, setLongitude] = useState('')
  const [upper, setUpper] = useState('')
  const [lower, setLower] = useState('')
  const [addHour, setAddHour] = useState(false)
  // 0.26.0：所问之事 + 询问方向（改问题/方向不重起卦，只影响解读与提问文本）
  const [question, setQuestion] = useState('')
  const [direction, setDirection] = useState<DivinationDirection>('综合')
  const [hint, setHint] = useState('')
  const { items: recent, remember, forget } = useRecent('meihua')
  const { guard: guardRepeat, modal: guardModal } = useRepeatInquiryGuard()

  // 起卦逻辑抽成带参函数：按钮、示例、点击「最近排过」、卦例库重排四条路径共用
  const runCast = (input: MeihuaCastInput, override?: { question?: string; direction?: DivinationDirection }): void => {
    const day = input.date.trim()
    const hourText = input.hour.trim()
    const hourNum = hourText === '' ? undefined : Number(hourText)
    if (hourNum !== undefined && (!Number.isInteger(hourNum) || hourNum < 0 || hourNum > 23)) {
      setHint('时辰取 0–23 的整数，留空按当前时辰')
      return
    }
    const lngText = input.longitude.trim()
    const lng = parseLongitude(lngText)
    if (lng.error !== undefined) {
      setHint(lng.error)
      return
    }
    // 报数起卦（0.38.0）：两个正整数；不合法就停在提示，不悄悄退回时间起卦
    const upperText = input.upper.trim()
    const lowerText = input.lower.trim()
    let cast: MeihuaNumberInput | undefined
    if (input.mode === 'number') {
      const upperNum = Number(upperText)
      const lowerNum = Number(lowerText)
      const valid = (value: number, text: string): boolean => text !== '' && Number.isInteger(value) && value >= 1 && value <= MEIHUA_NUMBER_MAX
      if (!valid(upperNum, upperText) || !valid(lowerNum, lowerText)) {
        setHint(`报数起卦需要两个 1–${MEIHUA_NUMBER_MAX} 的整数`)
        return
      }
      cast = { upper: upperNum, lower: lowerNum, addHour: input.addHour }
    }
    try {
      setHint('')
      const next = buildMeihua(
        day === '' ? undefined : day,
        hourNum,
        lng.value === undefined ? undefined : { longitude: lng.value },
        cast,
      )
      setResult(next)
      setMode(input.mode)
      setDate(day)
      setHour(hourText)
      setLongitude(lngText)
      setUpper(upperText)
      setLower(lowerText)
      setAddHour(input.addHour)
      const q = (override?.question ?? question).trim()
      const dir = override?.direction ?? direction
      const momentLabel = input.mode === 'number'
        ? `报数 ${upperText}·${lowerText}${input.addHour ? ' 加时' : ''}`
        : `${day === '' ? '此刻' : day} ${hourText === '' ? '' : `${hourText}时`}`
      remember({
        key: input.mode === 'number' ? `n|${upperText}|${lowerText}|${input.addHour ? '1' : '0'}|${lngText}` : `${day}|${hourText}|${lngText}`,
        label: `${momentLabel}${lngText === '' ? '' : ` · 经度 ${lngText}`} · ${next.original.name}`,
        params: {
          mode: input.mode, date: day, hour: hourText, longitude: lngText,
          upper: upperText, lower: lowerText, addHour: input.addHour ? '1' : '',
          question: q, direction: dir,
        },
      })
      recentInquiryStore.record({
        kind: 'meihua', question: q, direction: dir,
        label: `${next.original.name} → 变 ${next.changed.name}`,
        summary: `体 ${next.ti}（${next.tiWuXing}）· 用 ${next.yong}（${next.yongWuXing}）· ${next.relation} · 动爻第 ${next.movingLine} 爻`,
      })
    } catch (error) {
      setHint(error instanceof Error ? error.message : '起卦失败')
    }
  }

  const cast = (): void => { guardRepeat(question, direction, () => { runCast({ mode, date, hour, longitude, upper, lower, addHour }) }) }

  // 0.28.0：卦例库「重排」回填（时间起卦与报数起卦都是同参数重算即同一卦）
  useEffect(() => {
    if (replay === undefined) return
    const p = replay.params
    const q = p.question ?? ''
    const dir = normalizeDirection(p.direction)
    setQuestion(q)
    setDirection(dir)
    runCast(meihuaCastInputOf(p), { question: q, direction: dir })
  }, [replay?.nonce])

  const FIELD: CSSProperties = {
    padding: '8px 10px', fontSize: 12, boxSizing: 'border-box', width: '100%',
    borderRadius: 'var(--dsw-radius-sm, 8px)',
    border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
    background: 'transparent',
    color: 'var(--dsw-alias-label-primary, #1f2328)',
  }

  return (
    <div ref={rootRef} style={{ display: 'flex', flexDirection: narrow ? 'column' : 'row', flex: 1, minHeight: 0 }}>
      <div style={{
        width: narrow ? '100%' : 244, flexShrink: 0, padding: narrow ? '14px 16px' : '20px 18px', overflow: 'auto',
        ...(narrow
          ? { borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }
          : { borderRight: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }),
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        <AskContextFields question={question} onQuestion={setQuestion} direction={direction} onDirection={setDirection} />

        {/* 起卦方式（0.38.0）：时间起卦 / 报数起卦 */}
        <PaperSelect
          value={mode}
          options={[{ value: 'time', label: '时间起卦 · 年月日时' }, { value: 'number', label: '报数起卦 · 两个数' }]}
          onChange={value => setMode(value === 'number' ? 'number' : 'time')}
          ariaLabel="起卦方式"
          style={{ padding: '8px 10px', fontSize: 12, borderRadius: 'var(--dsw-radius-sm, 8px)', background: 'transparent' }}
        />

        {mode === 'number' && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              <input value={upper} onChange={event => { setUpper(event.target.value) }} placeholder="上卦数 如 3" inputMode="numeric" aria-label="上卦数" style={FIELD} />
              <input value={lower} onChange={event => { setLower(event.target.value) }} placeholder="下卦数 如 5" inputMode="numeric" aria-label="下卦数" style={FIELD} />
            </div>
            <button
              type="button"
              onClick={() => setAddHour(prev => !prev)}
              aria-pressed={addHour}
              title="流派之别：把起卦时刻的时辰数（子 1 … 亥 12）加进动爻之和；默认不加"
              style={{
                padding: '4px 8px', fontSize: 11, cursor: 'pointer', alignSelf: 'flex-start',
                borderRadius: 6,
                border: `1px solid ${addHour ? 'var(--dsw-alias-brand-primary, #4f6ef7)' : 'var(--dsw-alias-border-l2, rgba(128,128,128,0.32))'}`,
                background: 'transparent',
                color: 'var(--dsw-alias-label-primary, #1f2328)',
              }}
            >动爻加时辰数{addHour ? ' ✓' : ''}</button>
          </>
        )}

        <button
          type="button"
          onClick={cast}
          style={{
            padding: '10px 0', fontSize: 13, fontWeight: 600,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
            background: 'var(--dsw-menu-surface-fill, rgba(128,128,128,0.08))',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
            cursor: 'pointer',
          }}
        >{mode === 'number' ? '报数起卦' : '时间起卦'}</button>

        <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)', textAlign: 'center' }}>
          {mode === 'number' ? '起卦时刻默认此刻；开了「加时」才用到' : '或在下方指定时刻'}
        </div>
        <input value={date} onChange={event => { setDate(event.target.value) }} placeholder="日期 2026-12-11" style={FIELD} />
        <input value={hour} onChange={event => { setHour(event.target.value) }} placeholder="时辰 14（0–23）" style={FIELD} />
        <input value={longitude} onChange={event => { setLongitude(event.target.value) }} placeholder="经度 116.4（可选）" style={FIELD} />

        {/* 示例按当前起卦方式给：时间起卦看指定时刻，报数起卦看 3·5 */}
        <ExampleButton onClick={() => {
          runCast(mode === 'number'
            ? { mode: 'number', date: '', hour: '', longitude: '', upper: '3', lower: '5', addHour: false }
            : { mode: 'time', date: '1998-08-23', hour: '14', longitude: '', upper: '', lower: '', addHour: false })
        }} />

        {hint !== '' && <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-error, #dc2626)' }}>{hint}</div>}

        <RecentChips
          items={recent}
          onPick={entry => {
            const q = entry.params.question ?? ''
            const dir = normalizeDirection(entry.params.direction)
            setQuestion(q)
            setDirection(dir)
            runCast(meihuaCastInputOf(entry.params), { question: q, direction: dir })
          }}
          onClear={forget}
        />

        <div style={{ marginTop: 'auto', fontSize: 11, lineHeight: 1.7, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          {mode === 'number'
            ? '两数各除 8 取余定上下卦（余 0 作 8），两数之和除 6 取动爻（余 0 作 6）；默认不加时辰数。'
            : '年支序数 + 农历月 + 农历日 起上卦，加时辰数起下卦，总数取动爻。'}
          经度仅用于真太阳时校正，不填按钟表时间。
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 0, padding: narrow ? '14px 16px' : '20px 24px', overflow: 'auto' }}>
        {/* 内容限宽居中：宽屏下不左贴，窄屏自然铺满 */}
        <div style={{ maxWidth: 660, margin: '0 auto' }}>
          {result === null
            ? (
              <div style={{ padding: '80px 0', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
                <MeihuaEmblem />
                <div style={{ fontSize: 13, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
                  {mode === 'number' ? '填两个数，点「报数起卦」' : '点「时间起卦」，或指定日期时辰'}
                </div>
                <CompanionEmptyHint onPick={openCheckinAt} />
              </div>
            )
            : <MeihuaBoard result={result} question={question} direction={direction} caseParams={{ mode, date, hour, longitude, upper, lower, addHour: addHour ? '1' : '', question, direction }} />}
        </div>
      </div>
      {guardModal}
    </div>
  )
}

// ============ 观音灵签 ============

/** 签文纸面：朱红标题、逐句签诗、分项断语。 */
function LingqianBoard({ sign, question, direction }: { sign: FortuneSign; question?: string; direction?: string }): ReactElement {
  // 0.25.0 / 0.26.0：生成发给模型的提问文本（含所问/方向），并登记为「占卜问」的最近一次结果
  const askPrompt = lingqianAskPrompt(sign, question, direction)
  useEffect(() => { setLastAskPrompt(askPrompt) }, [askPrompt])
  // 0.28.0：卦例库草稿（灵签签号随机，只存所问/方向；重摇不可复现原签）
  const caseDraft = {
    kind: 'lingqian' as const,
    label: `灵签 · 第${sign.number}签 ${sign.title}`,
    boardId: lingqianBoardId(sign),
    question: question ?? '',
    direction: direction ?? '综合',
    params: { question: question ?? '', direction: direction ?? '综合' },
  }
  return (
    <div style={{
      position: 'relative',
      maxWidth: 480, padding: '24px 28px',
      borderRadius: 'var(--dsw-radius-lg, 16px)',
      border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.24))',
      background: 'color-mix(in srgb, var(--dsw-alias-state-warn-label, #b45309) 5%, transparent)',
      // 纸纹：极淡横线，像笺纸的格（只是纹理，不抢文字）
      backgroundImage: 'repeating-linear-gradient(0deg, transparent 0 27px, rgba(128,128,128,0.10) 27px 28px)',
    }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ fontSize: 12, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>第 {sign.number} 签</div>
        {sign.level !== '' && (
          <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--dsw-alias-label-error, #b91c1c)' }}>{sign.level}</div>
        )}
      </div>

      <div style={{ fontSize: 19, fontWeight: 600, marginBottom: 18 }}>{sign.title}</div>

      <div style={{
        borderTop: '1px dashed var(--dsw-alias-border-l1, rgba(128,128,128,0.28))',
        borderBottom: '1px dashed var(--dsw-alias-border-l1, rgba(128,128,128,0.28))',
        padding: '14px 0', marginBottom: 16,
      }}>
        {sign.poem.map((line, index) => (
          <div key={index} style={{ fontSize: 15, lineHeight: 2.1, letterSpacing: 3 }}>{line}</div>
        ))}
      </div>

      {sign.gloss !== '' && (
        <div style={{ fontSize: 12, lineHeight: 1.9, marginBottom: 10 }}>{sign.gloss}</div>
      )}
      {sign.xiang !== '' && (
        <div style={{ fontSize: 12, lineHeight: 1.9, marginBottom: 12, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
          象曰：{sign.xiang}
        </div>
      )}

      {sign.items.length > 0 && (
        <div style={{ marginTop: 12, fontSize: 12, lineHeight: 2 }}>
          {sign.items.map(item => (
            <div key={item.key}>
              <span style={{ color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>{item.key}：</span>
              {item.value}
            </div>
          ))}
        </div>
      )}

      <CompanionSection kind="lingqian" question={question} direction={direction} basePrompt={askPrompt}
        traditionalLines={[`第 ${sign.number} 签${sign.level !== '' ? ` · ${sign.level}` : ''} · ${sign.title}`, ...sign.poem, ...(sign.gloss !== '' ? [`浅释：${sign.gloss}`] : [])]} />
      <EvidenceCard card={lingqianEvidenceCard(sign, question, direction)} />

      {/* 分享文案（0.20.0）：签号/签题/签诗/象辞/浅释/所问 + 娱乐免责声明 */}
      <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <CopyTextButton text={lingqianShareText(sign, question)} label="复制分享文案" />
        <AskModelButton prompt={askPrompt} />
        <SaveCaseButton draft={caseDraft} />
        <span style={{ fontSize: 10, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>含签号、签诗、浅释与娱乐提示</span>
      </div>

      {/* 朱红小印：落款的位置，纯装饰 */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute', right: 20, bottom: 18,
          width: 26, height: 26, borderRadius: 4,
          border: `1.5px solid ${CINNABAR}`, color: CINNABAR,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, fontWeight: 700, transform: 'rotate(-5deg)', opacity: 0.72,
          pointerEvents: 'none',
        }}
      >签</div>
    </div>
  )
}

/** 灵签交互：输入所问之事，摇出一签。 */
function LingqianPanel({ replay }: { replay?: { nonce: number; params: Record<string, string> } }): ReactElement {
  // 2026-12-31：窄屏容器查询——左栏与结果区上下堆叠
  const rootRef = useRef<HTMLDivElement>(null)
  const narrow = useNarrow(rootRef)
  const [sign, setSign] = useState<FortuneSign | null>(null)
  const [question, setQuestion] = useState('')
  // 0.26.0：询问方向（改方向不重摇签，只影响解读与提问文本）
  const [direction, setDirection] = useState<DivinationDirection>('综合')
  const [drawing, setDrawing] = useState(false)
  const { items: recent, remember, forget } = useRecent('lingqian')
  const { guard: guardRepeat, modal: guardModal } = useRepeatInquiryGuard()

  const draw = (questionRaw?: string, directionRaw?: string): void => {
    if (drawing) return
    const q = (questionRaw ?? question).trim()
    const dir = normalizeDirection(directionRaw ?? direction)
    setQuestion(q)
    setDirection(dir)
    setDrawing(true)
    // 与六爻同样的节奏：给"摇"一个可感知的停顿，同时防连点
    window.setTimeout(() => {
      // 签库来自打包的 JSON（与服务端 data/ 下同一份文件），算法来自 fortune-core
      const picked = pickSign(
        signData as unknown as SignRecord[],
        q === '' ? undefined : q,
        undefined,
      )
      setSign(picked.sign)
      setDrawing(false)
      // 灵签的签号是随机的，回放只能重摇——所以「最近」只存所问之事与方向，不存签
      remember({
        key: q,
        label: q === '' ? '（未填所问）' : q,
        params: { question: q, direction: dir },
      })
      recentInquiryStore.record({
        kind: 'lingqian', question: q, direction: dir,
        label: `第 ${picked.sign.number} 签${picked.sign.level !== '' ? ` · ${picked.sign.level}` : ''} · ${picked.sign.title}`,
        summary: picked.sign.poem.join(' / '),
      })
    }, 900)
  }

  // 0.28.0：卦例库「重摇」回填（签号随机，不能复现原签，只能按同一所问/方向重摇一支）
  useEffect(() => {
    if (replay === undefined) return
    const p = replay.params
    draw(p.question ?? '', p.direction)
  }, [replay?.nonce])

  return (
    <div ref={rootRef} style={{ display: 'flex', flexDirection: narrow ? 'column' : 'row', flex: 1, minHeight: 0 }}>
      <div style={{
        width: narrow ? '100%' : 244, flexShrink: 0, padding: narrow ? '14px 16px' : '20px 18px', overflow: 'auto',
        ...(narrow
          ? { borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }
          : { borderRight: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }),
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div style={{
            width: 58, height: 78,
            border: '2px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
            borderRadius: 4,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20, color: 'var(--dsw-alias-label-secondary, #6b7280)',
            transform: drawing ? 'rotate(-12deg)' : 'rotate(-4deg)',
            transition: 'transform 0.45s ease',
          }}>签</div>
        </div>

        <button
          type="button"
          onClick={() => { guardRepeat(question, direction, () => { draw() }) }}
          disabled={drawing}
          style={{
            padding: '10px 0', fontSize: 13, fontWeight: 600,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
            background: drawing ? 'transparent' : 'var(--dsw-menu-surface-fill, rgba(128,128,128,0.08))',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
            cursor: drawing ? 'default' : 'pointer',
          }}
        >{drawing ? '摇签中…' : '摇签'}</button>

        <AskContextFields question={question} onQuestion={setQuestion} direction={direction} onDirection={setDirection} placeholder="如：这次面试" />

        <ExampleButton onClick={() => { draw('这次面试') }} />

        <RecentChips
          items={recent}
          onPick={entry => { draw(entry.params.question ?? '', entry.params.direction) }}
          onClear={forget}
        />

        <div style={{ marginTop: 'auto', fontSize: 11, lineHeight: 1.6, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          一百签离线内置，抽签不联网。灵签供娱乐，不构成决策依据。
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 0, padding: narrow ? '14px 16px' : '20px 24px', overflow: 'auto' }}>
        {sign === null
          ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 10 }}>
              {/* 空状态配图（0.21.0）：CC0 公版道释题材册页，仅做氛围展示 */}
              <div style={{
                padding: 6, borderRadius: 8,
                border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.3))',
                background: 'color-mix(in srgb, var(--dsw-alias-state-warn-label, #b45309) 5%, transparent)',
                boxShadow: '0 2px 12px rgba(0, 0, 0, 0.06)',
              }}>
                <img
                  alt=""
                  aria-hidden="true"
                  src={ART_IMAGES.deities}
                  style={{ display: 'block', width: 200, height: 'auto', borderRadius: 4, filter: 'sepia(0.16) contrast(1.02)' }}
                />
              </div>
              <div style={{ fontSize: 13, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
                点「摇签」求一支
              </div>
              <CompanionEmptyHint onPick={openCheckinAt} />
            </div>
          )
          : <LingqianBoard sign={sign} question={question} direction={direction} />}
      </div>
      {guardModal}
    </div>
  )
}

// ============ 小六壬 ============

/** 六神顺序：从大安起，顺时针一圈。 */
const XLR_DEITIES = ['大安', '留连', '速喜', '赤口', '小吉', '空亡'] as const

/** 小六壬盘面：六宫横排、落宫高亮，下附三步推演轨迹。 */
function XiaoLiuRenBoard({ result, question, direction, caseParams }: { result: XiaoLiuRenResult; question?: string; direction?: string; caseParams?: Record<string, string> }): ReactElement {
  // 0.25.0 / 0.26.0：生成发给模型的提问文本（含所问/方向），并登记为「占卜问」的最近一次结果
  const askPrompt = xiaoliurenAskPrompt(result, { question, direction })
  useEffect(() => { setLastAskPrompt(askPrompt) }, [askPrompt])
  // 0.28.0：卦例库草稿（只存起课输入参数 + 所问/方向）
  const caseDraft = {
    kind: 'xiaoliuren' as const,
    label: `小六壬 · ${result.result.name}`,
    boardId: xiaoliurenBoardId(result),
    question: question ?? '',
    direction: direction ?? '综合',
    params: caseParams ?? {},
  }
  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {XLR_DEITIES.map(name => {
          const active = name === result.result.name
          return (
            <div
              key={name}
              style={{
                padding: '10px 16px', fontSize: 14,
                borderRadius: 'var(--dsw-radius-sm, 8px)',
                border: '1px solid ' + (active
                  ? 'var(--dsw-alias-brand-primary, #4f6ef7)'
                  : 'var(--dsw-alias-border-l1, rgba(128,128,128,0.2))'),
                background: active
                  ? 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 14%, transparent)'
                  : 'transparent',
                fontWeight: active ? 600 : 400,
                color: 'var(--dsw-alias-label-primary, #1f2328)',
              }}
            >{name}</div>
          )
        })}
      </div>

      <div style={{ fontSize: 18, fontWeight: 600, marginBottom: 6 }}>
        {result.result.name}
        <span style={{ fontSize: 12, fontWeight: 400, marginLeft: 10, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
          {result.result.wuXing} · {result.result.direction} · {result.result.color}
        </span>
      </div>
      <div style={{ fontSize: 13, marginBottom: 10 }}>{result.result.summary}</div>
      <div style={{ fontSize: 12, lineHeight: 1.9, marginBottom: 18, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
        {result.result.verse}
      </div>

      <div style={{
        borderTop: '1px dashed var(--dsw-alias-border-l1, rgba(128,128,128,0.28))',
        paddingTop: 12,
      }}>
        <div style={{ fontSize: 11, marginBottom: 8, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          推演轨迹（可手算复核）
        </div>
        {result.steps.map(step => (
          <div key={step.label} style={{ fontSize: 12, lineHeight: 2 }}>
            <span style={{ color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>{step.label}：</span>
            {step.detail} → {step.to}（第 {step.position} 宫）
          </div>
        ))}
      </div>

      <CompanionSection kind="xiaoliuren" question={question} direction={direction} basePrompt={askPrompt}
        traditionalLines={[`落宫 ${result.result.name}（${result.result.wuXing} · ${result.result.direction}）`, `主旨：${result.result.summary}`, `断语：${result.result.verse}`]} />
      <EvidenceCard card={xiaoliurenEvidenceCard(result)} />
      <ReadingGuide sections={xiaoliurenGuide(result, { question, direction })} extra={<><AskModelButton prompt={askPrompt} /><SaveCaseButton draft={caseDraft} /></>} />
      <div style={{ marginTop: 12, fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
        {result.solarText} · {result.lunarText} · {result.shiChen}
        {result.solarTime !== undefined && result.solarTime.notes.length > 0 && (
          <div>真太阳时：{result.solarTime.notes.join('；')}</div>
        )}
      </div>
    </div>
  )
}

/** 小六壬交互：默认按当前时刻起课，也可指定日期时辰复盘。 */
function XiaoLiuRenPanel({ replay }: { replay?: { nonce: number; params: Record<string, string> } }): ReactElement {
  // 2026-12-31：窄屏容器查询——左栏与结果区上下堆叠
  const rootRef = useRef<HTMLDivElement>(null)
  const narrow = useNarrow(rootRef)
  const [result, setResult] = useState<XiaoLiuRenResult | null>(null)
  const [date, setDate] = useState('')
  const [hour, setHour] = useState('')
  const [longitude, setLongitude] = useState('')
  // 0.26.0：所问之事 + 询问方向（改问题/方向不重起课，只影响解读与提问文本）
  const [question, setQuestion] = useState('')
  const [direction, setDirection] = useState<DivinationDirection>('综合')
  const [hint, setHint] = useState('')
  const { items: recent, remember, forget } = useRecent('xiaoliuren')
  const { guard: guardRepeat, modal: guardModal } = useRepeatInquiryGuard()

  // 起课逻辑抽成带参函数：按钮、示例、点击「最近排过」三条路径共用
  const runCast = (dayRaw: string, hourRaw: string, lngRaw?: string, override?: { question?: string; direction?: DivinationDirection }): void => {
    const day = dayRaw.trim()
    const hourText = hourRaw.trim()
    const hourNum = hourText === '' ? undefined : Number(hourText)
    if (hourNum !== undefined && (!Number.isInteger(hourNum) || hourNum < 0 || hourNum > 23)) {
      setHint('时辰取 0–23 的整数，留空按当前时辰')
      return
    }
    const lngText = (lngRaw ?? longitude).trim()
    const lng = parseLongitude(lngText)
    if (lng.error !== undefined) {
      setHint(lng.error)
      return
    }
    try {
      setHint('')
      const next = buildXiaoLiuRen(
        day === '' ? undefined : day,
        hourNum,
        lng.value === undefined ? undefined : { longitude: lng.value },
      )
      setResult(next)
      setDate(day)
      setHour(hourText)
      setLongitude(lngText)
      const q = (override?.question ?? question).trim()
      const dir = override?.direction ?? direction
      remember({
        key: `${day}|${hourText}|${lngText}`,
        label: `${day === '' ? '此刻' : day} ${hourText === '' ? '' : `${hourText}时`}${lngText === '' ? '' : ` · 经度 ${lngText}`} · ${next.result.name}`,
        params: { date: day, hour: hourText, longitude: lngText, question: q, direction: dir },
      })
      recentInquiryStore.record({
        kind: 'xiaoliuren', question: q, direction: dir,
        label: `小六壬 · ${next.result.name}`,
        summary: `${next.result.summary}｜${next.result.verse}`,
      })
    } catch (error) {
      setHint(error instanceof Error ? error.message : '起课失败')
    }
  }

  const cast = (): void => { guardRepeat(question, direction, () => { runCast(date, hour, longitude) }) }

  // 0.28.0：卦例库「重排」回填（小六壬按时间起课，同参数重算即同一课）
  useEffect(() => {
    if (replay === undefined) return
    const p = replay.params
    const q = p.question ?? ''
    const dir = normalizeDirection(p.direction)
    setQuestion(q)
    setDirection(dir)
    runCast(p.date ?? '', p.hour ?? '', p.longitude ?? '', { question: q, direction: dir })
  }, [replay?.nonce])

  const FIELD: CSSProperties = {
    padding: '8px 10px', fontSize: 12, boxSizing: 'border-box', width: '100%',
    borderRadius: 'var(--dsw-radius-sm, 8px)',
    border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
    background: 'transparent',
    color: 'var(--dsw-alias-label-primary, #1f2328)',
  }

  return (
    <div ref={rootRef} style={{ display: 'flex', flexDirection: narrow ? 'column' : 'row', flex: 1, minHeight: 0 }}>
      <div style={{
        width: narrow ? '100%' : 244, flexShrink: 0, padding: narrow ? '14px 16px' : '20px 18px', overflow: 'auto',
        ...(narrow
          ? { borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }
          : { borderRight: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }),
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        <AskContextFields question={question} onQuestion={setQuestion} direction={direction} onDirection={setDirection} />

        <button
          type="button"
          onClick={cast}
          style={{
            padding: '10px 0', fontSize: 13, fontWeight: 600,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
            background: 'var(--dsw-menu-surface-fill, rgba(128,128,128,0.08))',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
            cursor: 'pointer',
          }}
        >起课</button>

        <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)', textAlign: 'center' }}>
          或在下方指定时刻
        </div>
        <input value={date} onChange={event => { setDate(event.target.value) }} placeholder="日期 2026-12-11" style={FIELD} />
        <input value={hour} onChange={event => { setHour(event.target.value) }} placeholder="时辰 14（0–23）" style={FIELD} />
        <input value={longitude} onChange={event => { setLongitude(event.target.value) }} placeholder="经度 116.4（可选）" style={FIELD} />

        <ExampleButton onClick={() => { runCast('1998-08-23', '14', '') }} />

        {hint !== '' && <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-error, #dc2626)' }}>{hint}</div>}

        <RecentChips
          items={recent}
          onPick={entry => {
            const q = entry.params.question ?? ''
            const dir = normalizeDirection(entry.params.direction)
            setQuestion(q)
            setDirection(dir)
            runCast(entry.params.date ?? '', entry.params.hour ?? '', entry.params.longitude ?? '', { question: q, direction: dir })
          }}
          onClear={forget}
        />

        <div style={{ marginTop: 'auto', fontSize: 11, lineHeight: 1.6, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          正月起大安，月上起日、日上起时，三步顺数到落宫。闰月按本月计。经度仅用于真太阳时校正，不填按钟表时间。
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 0, padding: narrow ? '14px 16px' : '20px 24px', overflow: 'auto' }}>
        {result === null
          ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
              <XiaoLiuRenEmblem />
              <div style={{ fontSize: 13, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
                点「起课」，或指定时刻复盘
              </div>
              <CompanionEmptyHint onPick={openCheckinAt} />
            </div>
          )
          : <XiaoLiuRenBoard result={result} question={question} direction={direction} caseParams={{ date, hour, longitude, question, direction }} />}
      </div>
      {guardModal}
    </div>
  )
}

// ============ 紫微斗数 ============

/**
 * 公历生辰 → 紫微盘（0.11.0 起支持真太阳时）。
 *
 * 紫微以**农历年干支**起（正月初一换年），与八字的立春换年不同，
 * 因此不能复用八字排出的四柱；`buildZiweiAtClock` 内部已处理这个口径，
 * 并在构造农历之前完成经度/夏令时校正——校正跨日时农历日期也要跟着退。
 */
function ziweiFromSolar(date: string, hour: number, longitude?: number, leapRule?: ZiweiLeapMonthRule, gender?: 'male' | 'female', targetYear?: number): ZiweiChart {
  const parts = date.split('-').map(Number)
  if (parts.length !== 3 || parts.some(value => !Number.isFinite(value))) {
    throw new Error('日期格式应为 1998-08-23')
  }
  const [year, month, day] = parts
  return buildZiweiAtClock({
    year,
    month,
    day,
    hour,
    minute: 0,
    ...(longitude === undefined ? {} : { longitude }),
    ...(leapRule === undefined ? {} : { leapMonthRule: leapRule }),
    ...(gender === undefined ? {} : { gender }),
    ...(targetYear === undefined ? {} : { ziweiYear: targetYear }),
  })
}

/** 紫微闰月口径选项（0.14.0）：默认折中法，仅在生月为闰月时生效。 */
const ZIWEI_LEAP_RULES: readonly { value: ZiweiLeapMonthRule; label: string; short: string; hint: string }[] = [
  { value: 'split', label: '折中', short: '折中', hint: '折中法（默认）：初一至十五按本月，十六至三十按下月' },
  { value: 'current', label: '本月', short: '全按本月', hint: '全按本月：整个闰月都按本月排宫' },
  { value: 'next', label: '下月', short: '全按下月', hint: '全按下月：整个闰月都按下月排宫（闰腊月仍按十二月）' },
]

/**
 * 十二宫在地支上的固定位置（传统盘式）。
 *
 * 上排 巳午未申、下排 寅丑子亥，左右两侧是辰酉与卯戌——宫名随命宫变化，
 * 但地支位置永远不变，所以按地支定位而不是按数组顺序铺。
 */
const ZIWEI_POS: Readonly<Record<string, readonly [number, number]>> = {
  巳: [1, 1], 午: [1, 2], 未: [1, 3], 申: [1, 4],
  辰: [2, 1], 酉: [2, 4],
  卯: [3, 1], 戌: [3, 4],
  寅: [4, 1], 丑: [4, 2], 子: [4, 3], 亥: [4, 4],
}

/** 三方四正：命宫、财帛、官禄、迁移四宫（对宫 + 三合两宫），盘面上加淡金底。 */
const SAN_FANG_SI_ZHENG: ReadonlySet<string> = new Set(['命宫', '财帛', '官禄', '迁移'])

/** 回纹角饰：两层 L 形折线，用于紫微盘四角（朱红、低透明）。 */
function CornerMark({ corner }: { corner: 'tl' | 'tr' | 'bl' | 'br' }): ReactElement {
  const rotate = corner === 'tl' ? 0 : corner === 'tr' ? 90 : corner === 'br' ? 180 : 270
  const pos: CSSProperties = corner === 'tl' ? { top: -7, left: -7 }
    : corner === 'tr' ? { top: -7, right: -7 }
      : corner === 'br' ? { bottom: -7, right: -7 }
        : { bottom: -7, left: -7 }
  return (
    <svg
      width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"
      style={{ position: 'absolute', ...pos, transform: `rotate(${rotate}deg)`, pointerEvents: 'none' }}
    >
      <path d="M1 13 V1 H13 M4 10 V4 H10 V7" fill="none" stroke={CINNABAR} strokeWidth="1.2" opacity="0.55" />
    </svg>
  )
}

/** 单宫格：地支 + 宫名 + 星曜（主星大、辅星小，四化用色块徽章）。 */
function ZiweiCell({ palace }: { palace: ZiweiPalace }): ReactElement {
  const isMing = palace.name === '命宫'
  const isSanFang = !isMing && SAN_FANG_SI_ZHENG.has(palace.name)
  return (
    <div style={{
      padding: '7px 8px', minHeight: 96, height: '100%', boxSizing: 'border-box', overflow: 'hidden',
      borderRight: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
      borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
      background: isMing
        ? 'color-mix(in srgb, #b91c1c 7%, transparent)'
        : isSanFang
          ? 'color-mix(in srgb, #b08d3f 6%, transparent)'
          : 'transparent',
      // 命宫用 inset 阴影画 1.5px 朱红框：不占布局，不会把宫格挤歪
      boxShadow: isMing ? 'inset 0 0 0 1.5px #b91c1c' : 'none',
    }}>
      <div style={{ fontSize: 11, marginBottom: 4, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
        {palace.branch} · {palace.name}
      </div>
      {palace.stars.map(star => (
        <div
          key={star.name}
          style={{
            fontSize: star.type === '主星' ? 13 : 11,
            lineHeight: 1.5,
            fontWeight: star.type === '主星' ? 600 : 400,
            color: star.type === '主星'
              ? 'var(--dsw-alias-label-primary, #1f2328)'
              : 'var(--dsw-alias-label-secondary, #6b7280)',
          }}
        >
          {star.name}
          {star.brightness !== undefined && (
            <span style={{ marginLeft: 2, fontSize: 9, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>{star.brightness}</span>
          )}
          {star.hua !== undefined && (
            // 四化从彩色小字改成实底色块：白字 + 3px 圆角，扫一眼就能看出哪宫有四化
            <span style={{
              display: 'inline-block', marginLeft: 3, padding: '0 3px',
              fontSize: 9, lineHeight: '13px', fontWeight: 600, borderRadius: 3,
              background: HUA_COLOR[star.hua] ?? 'rgba(128,128,128,0.5)',
              color: '#fff', verticalAlign: 1,
            }}>{star.hua}</span>
          )}
        </div>
      ))}
      {(palace.daxian !== undefined || palace.changSheng !== undefined || palace.boShi !== undefined || palace.jiangQian !== undefined || palace.suiQian !== undefined) && (
        <div style={{ marginTop: 3, fontSize: 9, lineHeight: 1.45, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          {palace.daxian !== undefined && <span style={{ marginRight: 4 }}>限·{palace.daxian}</span>}
          {palace.changSheng !== undefined && <span style={{ marginRight: 4 }}>长·{palace.changSheng}</span>}
          {palace.boShi !== undefined && <span style={{ marginRight: 4 }}>博·{palace.boShi}</span>}
          {palace.jiangQian !== undefined && <span style={{ marginRight: 4 }}>将·{palace.jiangQian}</span>}
          {palace.suiQian !== undefined && <span>岁·{palace.suiQian}</span>}
        </div>
      )}
      {(palace.selfHua !== undefined || palace.feiHua !== undefined) && (
        <div style={{ marginTop: 2, fontSize: 9, lineHeight: 1.45 }}>
          {palace.selfHua !== undefined && (
            <span style={{ marginRight: 4, color: '#b91c1c' }}>自·{palace.selfHua.join('/')}</span>
          )}
          {palace.feiHua !== undefined && palace.feiHua.map(item => (
            <span key={`${item.hua}-${item.target}`} style={{ marginRight: 4, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>{item.hua}→{item.target}</span>
          ))}
        </div>
      )}
    </div>
  )
}

/** 紫微盘面：4×4 宫格，中宫放五行局与命身主。 */
function ZiweiBoard({ chart, leapCompare, solarCompare, caseParams, narrow }: { chart: ZiweiChart; leapCompare?: ZiweiLeapCompare | null; solarCompare?: ZiweiSolarCompare | null; caseParams?: Record<string, string>; narrow?: boolean }): ReactElement {
  const [showLegend, setShowLegend] = useState(false)
  // 2026-12-31：盘面速览 / 证据卡（带上出生输入与闰月口径）
  const evParams = caseParams ?? {}
  const evidenceCard = ziweiEvidenceCard(chart, {
    ...(evParams.date === undefined ? {} : { date: evParams.date }),
    ...(evParams.hour === undefined ? {} : { hour: evParams.hour }),
    ...(evParams.gender === undefined ? {} : { gender: evParams.gender }),
    ...(evParams.leapRule === undefined ? {} : { leapRule: evParams.leapRule }),
  })
  // 0.25.0：生成发给模型的提问文本，并登记为「占卜问」的最近一次结果
  const askPrompt = ziweiAskPrompt(chart)
  useEffect(() => { setLastAskPrompt(askPrompt) }, [askPrompt])
  // 0.28.0：卦例库草稿（紫微为命盘，只存出生输入与口径参数）
  const caseDraft = {
    kind: 'ziwei' as const,
    label: `紫微 · 命宫${chart.mingGong} · ${chart.wuXingJu}`,
    boardId: ziweiBoardId(chart),
    question: '',
    params: caseParams ?? {},
  }

  // 「要点」摘要：把用户最常问的三件事直接写出来（命宫坐哪、主星是什么、身宫在哪），不做吉凶判断
  const mingPalace = chart.palaces.find(palace => palace.name === '命宫')
  const mingMainStars = (mingPalace?.stars ?? [])
    .filter(star => star.type === '主星')
    .map(star => star.name)
    .join('、')
  const shenPalace = chart.palaces.find(palace => palace.branch === chart.shenGong)
  const shenText = shenPalace === undefined
    ? chart.shenGong
    : `${chart.shenGong}（${shenPalace.name}）`
  const tag: CSSProperties = { color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }

  return (
    <div>
      {/* 要点：一句话摘出命宫/身宫/五行局，不做断语；左侧朱红竖条作标记 */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', gap: '2px 18px', alignItems: 'baseline',
        padding: '10px 14px', marginBottom: 16, maxWidth: 800, boxSizing: 'border-box',
        borderRadius: 'var(--dsw-radius-sm, 8px)',
        border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
        borderLeft: `3px solid ${CINNABAR}`,
        background: 'color-mix(in srgb, #b08d3f 6%, transparent)',
        fontSize: 12, lineHeight: 1.9,
      }}>
        <span style={{ fontWeight: 600 }}>要点</span>
        <span><span style={tag}>命宫　</span>{chart.mingGong} · {mingMainStars === '' ? '无主星' : mingMainStars}</span>
        <span><span style={tag}>身宫　</span>{shenText}</span>
        <span><span style={tag}>五行局　</span>{chart.wuXingJu}</span>
        <span><span style={tag}>命主　</span>{chart.mingZhu}　<span style={tag}>身主　</span>{chart.shenZhu}</span>
        {chart.laiYinGong !== undefined && (
          <span><span style={tag}>来因宫　</span>{chart.laiYinGong}</span>
        )}
        {chart.liuNian !== undefined && (
          <span>
            <span style={tag}>流年　</span>
            {chart.liuNian.year} {chart.liuNian.ganZhi}（虚岁 {chart.liuNian.age}）· 流年命宫 {chart.liuNian.mingGong} · 四化 {chart.liuNian.siHua.lu}禄/{chart.liuNian.siHua.quan}权/{chart.liuNian.siHua.ke}科/{chart.liuNian.siHua.ji}忌
          </span>
        )}
        {chart.xiaoXian !== undefined && (
          <span><span style={tag}>小限　</span>{chart.xiaoXian.age} 岁在 {chart.xiaoXian.branch}</span>
        )}
      </div>

      {/* 盘面外框：外 1px 朱红细线 + 四角回纹，让宫格看起来是一块「盘」而非表格；窄屏时盘面保底 520px 宽、横向滚动 */}
      <div style={{ position: 'relative', maxWidth: 800, overflowX: narrow === true ? 'auto' : 'visible' }}>
        <div style={{
          position: 'absolute', inset: -6, borderRadius: 10, pointerEvents: 'none',
          border: '1px solid color-mix(in srgb, #b91c1c 28%, transparent)',
        }} />
        <CornerMark corner="tl" />
        <CornerMark corner="tr" />
        <CornerMark corner="bl" />
        <CornerMark corner="br" />

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
          gridTemplateRows: 'repeat(4, minmax(96px, auto))',
          minWidth: narrow === true ? 520 : undefined,
          borderTop: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
          borderLeft: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
          borderRadius: 'var(--dsw-radius-sm, 8px)',
          overflow: 'hidden',
        }}>
        {chart.palaces.map((palace, index) => {
          const pos = ZIWEI_POS[palace.branch]
          if (pos === undefined) return null
          return (
            <div key={`${palace.branch}-${String(index)}`} style={{ gridRow: pos[0], gridColumn: pos[1], minWidth: 0 }}>
              <ZiweiCell palace={palace} />
            </div>
          )
        })}

        {/* 中宫：跨 2×2，放全局信息 */}
        <div style={{
          gridRow: '2 / 4', gridColumn: '2 / 4',
          padding: '14px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 6,
          borderRight: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
          borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
        }}>
          <div style={{ fontSize: 15, fontWeight: 600 }}>紫微斗数</div>
          <div style={{ fontSize: 12, lineHeight: 1.9, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
            <div>五行局：{chart.wuXingJu}</div>
            <div>命宫：{chart.mingGong}（{chart.mingGanZhi}）　身宫：{chart.shenGong}</div>
            <div>命主：{chart.mingZhu}　身主：{chart.shenZhu}</div>
          </div>
        </div>
        </div>
      </div>

      <EvidenceCard card={evidenceCard} />
      <ReadingGuide sections={ziweiGuide(chart)} extra={<><AskModelButton prompt={askPrompt} /><SaveCaseButton draft={caseDraft} /></>} />
      <ZiweiComparePanel leap={leapCompare ?? null} solar={solarCompare ?? null} />

      <div style={{ marginTop: 10 }}>
        <button
          type="button"
          onClick={() => { setShowLegend(value => !value) }}
          style={{
            padding: 0, border: 'none', background: 'none', cursor: 'pointer', fontSize: 11,
            color: 'var(--dsw-alias-label-tertiary, #9ca3af)',
          }}
        >{showLegend ? '▾' : '▸'} 显示设置 · 图例</button>
        {showLegend && (
          <div style={{ marginTop: 6, fontSize: 11, lineHeight: 1.9, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
            <div>底色：命宫 朱红边框 + 7% 浅红；三方四正（命宫、财帛、官禄、迁移）6% 淡金</div>
            <div>四化：色块徽章（禄 绿 · 权 蓝 · 科 青 · 忌 红）</div>
            <div>主星标庙旺利陷（庙/旺/得/利/平/不/陷，仅主星）；十二神：长=长生 博=博士 将=将前 岁=岁前（长生/博士顺逆由性别定）；限=大限起止虚岁（顺逆由性别定）。自·禄/权/科/忌=宫干化本宫星（自化）；禄/权/科/忌→宫名=宫干化他宫星（飞化）。流年、小限与来因宫见上方要点；格局未做。</div>
          </div>
        )}
      </div>
    </div>
  )
}

/** 紫微交互：输入公历生辰（日期 + 时辰）。 */
function ZiweiPanel({ replay }: { replay?: { nonce: number; params: Record<string, string> } }): ReactElement {
  // 2026-12-31：窄屏容器查询——左栏与结果区上下堆叠
  const rootRef = useRef<HTMLDivElement>(null)
  const narrow = useNarrow(rootRef)
  const [chart, setChart] = useState<ZiweiChart | null>(null)
  const [date, setDate] = useState('')
  const [hour, setHour] = useState('')
  const [longitude, setLongitude] = useState('')
  const [leapRule, setLeapRule] = useState<ZiweiLeapMonthRule>('split')
  const [gender, setGender] = useState<'male' | 'female'>('male')
  const [liuYear, setLiuYear] = useState('')
  const [hint, setHint] = useState('')
  const { items: recent, remember, forget } = useRecent('ziwei')

  // 排盘逻辑抽成带参函数：按钮、示例、点击「最近排过」三条路径共用
  const runCast = (dayRaw: string, hourRaw: string, lngRaw: string, ruleRaw?: string, genderRaw?: string, yearRaw?: string): void => {
    const day = dayRaw.trim()
    if (day === '') {
      setHint('紫微需要出生日期，格式 1998-08-23')
      return
    }
    const hourText = hourRaw.trim()
    if (hourText === '') {
      setHint('紫微需要出生时辰（0–23），时辰不同命宫位置会变')
      return
    }
    const hourNum = Number(hourText)
    if (!Number.isInteger(hourNum) || hourNum < 0 || hourNum > 23) {
      setHint('时辰取 0–23 的整数')
      return
    }
    // 经度可选：留空按钟表时间，填了就按真太阳时校正（东经正、西经负）
    const lngText = lngRaw.trim()
    const lng = parseLongitude(lngText)
    if (lng.error !== undefined) {
      setHint(lng.error)
      return
    }
    // 闰月口径：split 折中法（默认）/ current 全按本月 / next 全按下月
    const rule: ZiweiLeapMonthRule = ruleRaw === 'current' || ruleRaw === 'next' ? ruleRaw : 'split'
    const ruleShort = ZIWEI_LEAP_RULES.find(option => option.value === rule)?.short ?? '折中'
    // 性别（0.40.0）：长生、博士十二神的顺逆；默认男
    const sex: 'male' | 'female' = genderRaw === 'female' ? 'female' : 'male'
    // 流年（0.40.0）：目标公历年，留空按今年
    const yearText = (yearRaw ?? '').trim()
    const yearNum = yearText === '' ? undefined : Number(yearText)
    if (yearNum !== undefined && (!Number.isInteger(yearNum) || yearNum < 1900 || yearNum > 2200)) {
      setHint('流年取公历年（如 2026），留空按今年')
      return
    }
    try {
      setHint('')
      const next = ziweiFromSolar(day, hourNum, lng.value, rule, sex, yearNum)
      setChart(next)
      setDate(day)
      setHour(hourText)
      setLongitude(lngText)
      setLeapRule(rule)
      setGender(sex)
      setLiuYear(yearText)
      remember({
        key: `${day}|${hourText}|${lngText}|${rule}|${sex}|${yearText}`,
        label: `${day} ${hourText}时${lngText === '' ? '' : ` · 经度 ${lngText}`}${rule === 'split' ? '' : ` · 闰月${ruleShort}`} · ${sex === 'male' ? '男' : '女'}${yearText === '' ? '' : ` · 流年${yearText}`} · ${next.wuXingJu} 命宫${next.mingGong}`,
        params: { date: day, hour: hourText, longitude: lngText, leapRule: rule, gender: sex, liuYear: yearText },
      })
    } catch (error) {
      setHint(error instanceof Error ? error.message : '排盘失败')
    }
  }

  const cast = (): void => { runCast(date, hour, longitude, leapRule, gender, liuYear) }

  // 0.28.0：卦例库「重排」回填（同一出生时间 + 经度 + 闰月口径重算）
  useEffect(() => {
    if (replay === undefined) return
    const p = replay.params
    runCast(p.date ?? '', p.hour ?? '', p.longitude ?? '', p.leapRule, p.gender, p.liuYear)
  }, [replay?.nonce])

  // 0.28.0：紫微口径对照（只列差异，不判哪套更准）——按当前输入现算，不另存
  const leapCompare = useMemo(() => {
    if (chart === null) return null
    const hourNum = Number(hour)
    if (!Number.isFinite(hourNum)) return null
    const lng = parseLongitude(longitude)
    const lngValue = lng.error === undefined ? lng.value : undefined
    return compareZiweiRules({ date, hour: hourNum, longitude: lngValue, currentRule: leapRule })
  }, [chart, date, hour, longitude, leapRule])
  const solarCompare = useMemo(() => {
    if (chart === null) return null
    const hourNum = Number(hour)
    if (!Number.isFinite(hourNum)) return null
    const lng = parseLongitude(longitude)
    if (lng.error !== undefined || lng.value === undefined) return null
    return compareZiweiSolarTime({ date, hour: hourNum, longitude: lng.value, currentRule: leapRule })
  }, [chart, date, hour, longitude, leapRule])

  const FIELD: CSSProperties = {
    padding: '8px 10px', fontSize: 12, boxSizing: 'border-box', width: '100%',
    borderRadius: 'var(--dsw-radius-sm, 8px)',
    border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
    background: 'transparent',
    color: 'var(--dsw-alias-label-primary, #1f2328)',
  }

  return (
    <div ref={rootRef} style={{ display: 'flex', flexDirection: narrow ? 'column' : 'row', flex: 1, minHeight: 0 }}>
      <div style={{
        width: narrow ? '100%' : 244, flexShrink: 0, padding: narrow ? '14px 16px' : '20px 18px', overflow: 'auto',
        ...(narrow
          ? { borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }
          : { borderRight: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))' }),
        display: 'flex', flexDirection: 'column', gap: 12,
      }}>
        <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          出生信息（公历）
        </div>
        <input value={date} onChange={event => { setDate(event.target.value) }} placeholder="1998-08-23" style={FIELD} />
        <input value={hour} onChange={event => { setHour(event.target.value) }} placeholder="出生时辰 14（0–23）" style={FIELD} />
        <input value={longitude} onChange={event => { setLongitude(event.target.value) }} placeholder="经度 116.4（可选）" style={FIELD} />
        <input value={liuYear} onChange={event => { setLiuYear(event.target.value) }} placeholder="流年 2026（可选，默认今年）" style={FIELD} />

        {/* 闰月口径（0.14.0）：三选一，仅生月为闰月时生效；默认折中法 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          <span style={{ flexShrink: 0 }}>闰月</span>
          {ZIWEI_LEAP_RULES.map(option => {
            const active = leapRule === option.value
            return (
              <button
                key={option.value}
                type="button"
                title={option.hint}
                onClick={() => { setLeapRule(option.value) }}
                style={{
                  flex: 1, padding: '4px 0', fontSize: 11, cursor: 'pointer',
                  borderRadius: 'var(--dsw-radius-sm, 8px)',
                  border: `1px solid ${active ? 'var(--dsw-alias-brand-primary, #b4291f)' : 'var(--dsw-alias-border-l2, rgba(128,128,128,0.32))'}`,
                  background: active ? 'color-mix(in srgb, var(--dsw-alias-brand-primary, #b4291f) 10%, transparent)' : 'transparent',
                  color: active ? 'var(--dsw-alias-brand-primary, #b4291f)' : 'var(--dsw-alias-label-secondary, #6b7280)',
                }}
              >{option.label}</button>
            )
          })}
        </div>

        {/* 性别（0.40.0）：长生、博士十二神的顺逆——阳男阴女顺行、阴男阳女逆行 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          <span style={{ flexShrink: 0 }}>性别</span>
          {([['male', '男'], ['female', '女']] as const).map(([value, label]) => {
            const active = gender === value
            return (
              <button
                key={value}
                type="button"
                onClick={() => { setGender(value) }}
                style={{
                  flex: 1, padding: '4px 0', fontSize: 11, cursor: 'pointer',
                  borderRadius: 'var(--dsw-radius-sm, 8px)',
                  border: `1px solid ${active ? 'var(--dsw-alias-brand-primary, #b4291f)' : 'var(--dsw-alias-border-l2, rgba(128,128,128,0.32))'}`,
                  background: active ? 'color-mix(in srgb, var(--dsw-alias-brand-primary, #b4291f) 10%, transparent)' : 'transparent',
                  color: active ? 'var(--dsw-alias-brand-primary, #b4291f)' : 'var(--dsw-alias-label-secondary, #6b7280)',
                }}
              >{label}</button>
            )
          })}
        </div>

        <button
          type="button"
          onClick={cast}
          style={{
            padding: '10px 0', fontSize: 13, fontWeight: 600,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l2, rgba(128,128,128,0.32))',
            background: 'var(--dsw-menu-surface-fill, rgba(128,128,128,0.08))',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
            cursor: 'pointer',
          }}
        >排盘</button>

        <ExampleButton onClick={() => { runCast('1998-08-23', '14', '', 'split', 'male', '2026') }} />

        {hint !== '' && <div style={{ fontSize: 11, color: 'var(--dsw-alias-label-error, #dc2626)' }}>{hint}</div>}

        <RecentChips
          items={recent}
          onPick={entry => { runCast(entry.params.date ?? '', entry.params.hour ?? '', entry.params.longitude ?? '', entry.params.leapRule ?? 'split', entry.params.gender ?? 'male', entry.params.liuYear ?? '') }}
          onClear={forget}
        />

        <div style={{ marginTop: 'auto', fontSize: 11, lineHeight: 1.6, color: 'var(--dsw-alias-label-tertiary, #9ca3af)' }}>
          公历日期按农历年干支起盘。时辰决定命宫与身宫，不能留空；经度仅用于真太阳时校正，不填按钟表时间。闰月口径默认折中法（初一至十五本月、十六至三十下月），可切换为全按本月/下月。性别用于长生、博士十二神顺逆（阳男阴女顺行、阴男阳女逆行）、大限顺逆与小限方向。流年填目标公历年（留空按今年），用于流年命宫、流年四化与小限。
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 0, padding: narrow ? '14px 16px' : '20px 24px', overflow: 'auto' }}>
        {chart === null
          ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 8 }}>
              <ZiweiEmblem />
              <div style={{ fontSize: 13, color: 'var(--dsw-alias-label-secondary, #6b7280)' }}>
                填入出生日期与时辰后排盘
              </div>
            </div>
          )
          : <ZiweiBoard chart={chart} leapCompare={leapCompare} solarCompare={solarCompare} caseParams={{ date, hour, longitude, leapRule, gender, liuYear }} narrow={narrow} />}
      </div>
    </div>
  )
}

/** 占卜视图根组件：方法切换 + 各方法的交互面板。 */
/** 宣纸颗粒：150×150 的灰度噪点（SVG feTurbulence），透明度 4.5%，叠在纸底上避免大块纯色发假。 */
const PAPER_GRAIN = 'url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'150\' height=\'150\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'0.8\' numOctaves=\'2\' stitchTiles=\'stitch\'/><feColorMatrix type=\'saturate\' values=\'0\'/></filter><rect width=\'100%\' height=\'100%\' filter=\'url(%23n)\' opacity=\'0.045\'/></svg>")'

/**
 * 把宿主主题 token 在占卜视图子树内整体改写成纸本配色。
 * 子组件全部用 var(--dsw-*)，所以只要在根节点覆盖变量，整棵子树自动跟着变，
 * 不需要逐个组件改颜色。
 */
function paperVars(paper: PaperTheme): CSSProperties {
  return {
    '--dsw-alias-label-primary': paper.ink,
    '--dsw-alias-label-secondary': paper.ink2,
    '--dsw-alias-label-tertiary': paper.ink3,
    '--dsw-alias-border-l1': paper.line,
    '--dsw-alias-border-l2': paper.line2,
    '--dsw-alias-border-l3': paper.line3,
    '--dsw-alias-brand-primary': paper.red,
    '--dsw-alias-label-error': paper.red,
    '--dsw-alias-state-warn-label': paper.gold,
    '--dsw-alias-success': paper.green,
    '--dsw-menu-surface-fill': paper.surface,
    // 0.27.0：自绘纸本下拉/纸面控件用的实色变量（surface 是半透明的，弹层需要实底）
    '--dsh-almanac-paper-bg': paper.bg,
    '--dsh-almanac-paper-gold': paper.gold,
    '--dsh-almanac-paper-red': paper.red,
    '--dsh-almanac-paper-ink': paper.ink,
  } as CSSProperties
}

// —— 民俗/玄学装饰纹样（0.21.0）：自绘 SVG，随纸本主题换色，无第三方素材 ——

/** 如意云纹角花（自绘 SVG，42×42，可旋转/镜像）。 */
function CloudCorner({ color, style }: { color: string; style?: CSSProperties }): ReactElement {
  return (
    <svg width="42" height="42" viewBox="0 0 48 48" fill="none" aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none', ...style }}>
      <path d="M3 46 V16 C3 8.8 8.8 3 16 3 H46" stroke={color} strokeWidth="1.2" opacity="0.34" />
      <path d="M8 32 C8 24 14 19 21 21 C19 14 23 8 31 8 C29 14 33 18 40 18 C35 23 34 29 28 32 C24 27 14 27 8 32 Z" stroke={color} strokeWidth="1.1" opacity="0.38" />
      <path d="M15 16 C19 13 24 15 24 20 C24 23 21 25 18 24" stroke={color} strokeWidth="0.9" opacity="0.34" />
      <circle cx="10" cy="10" r="1.6" fill={color} opacity="0.3" />
    </svg>
  )
}

/** 星宿连线暗纹：固定坐标的星点与连线（自绘，纯装饰）。 */
const STAR_DOTS: readonly { x: number; y: number; r: number }[] = [
  { x: 520, y: 70, r: 1.6 }, { x: 560, y: 86, r: 1.4 }, { x: 596, y: 74, r: 1.5 },
  { x: 614, y: 104, r: 1.3 }, { x: 588, y: 128, r: 1.6 }, { x: 548, y: 132, r: 1.2 },
  { x: 520, y: 150, r: 1.4 }, { x: 90, y: 60, r: 1.2 }, { x: 120, y: 90, r: 1.0 },
  { x: 74, y: 120, r: 1.3 }, { x: 160, y: 160, r: 1.0 }, { x: 240, y: 70, r: 1.1 },
  { x: 300, y: 130, r: 1.0 }, { x: 360, y: 90, r: 1.2 }, { x: 420, y: 180, r: 1.0 },
  { x: 620, y: 220, r: 1.1 }, { x: 80, y: 300, r: 1.2 }, { x: 150, y: 340, r: 1.0 },
  { x: 300, y: 330, r: 1.1 }, { x: 480, y: 320, r: 1.0 }, { x: 600, y: 360, r: 1.2 },
  { x: 40, y: 220, r: 0.9 }, { x: 660, y: 60, r: 1.0 }, { x: 260, y: 250, r: 0.9 },
]
const STAR_LINES: readonly [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0],
  [7, 8], [8, 9], [7, 10], [11, 12], [12, 13], [13, 14], [15, 20],
  [16, 17], [17, 18], [18, 19], [19, 20], [21, 9], [22, 15],
]

function StarLattice({ color }: { color: string }): ReactElement {
  return (
    <svg aria-hidden="true" viewBox="0 0 680 420" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      {STAR_LINES.map(([a, b], index) => {
        const from = STAR_DOTS[a]!
        const to = STAR_DOTS[b]!
        return <line key={index} x1={from.x} y1={from.y} x2={to.x} y2={to.y} stroke={color} strokeWidth="0.6" opacity="0.16" />
      })}
      {STAR_DOTS.map((dot, index) => <circle key={index} cx={dot.x} cy={dot.y} r={dot.r} fill={color} opacity="0.3" />)}
    </svg>
  )
}

function DivinationView(): ReactElement {
  const [method, setMethod] = useState<DivinationMethod>('liuyao')
  const paper = isDarkTheme() ? PAPER_DARK : PAPER_LIGHT
  const seatsMode = useSyncExternalStore(seatsStore.subscribe, seatsStore.getSnapshot)
  const cases = useSyncExternalStore(caseStore.subscribe, caseStore.getSnapshot)
  const replay = useSyncExternalStore(replayStore.subscribe, replayStore.getSnapshot)
  // 卦例库点「重排」：切到对应面板（面板内用 replay 回填参数）
  useEffect(() => {
    if (replay !== null) setMethod(replay.kind)
  }, [replay?.nonce])

  return (
    <div style={{
      ...paperVars(paper),
      background: paper.bg,
      backgroundImage: PAPER_GRAIN,
      boxSizing: 'border-box', width: '100%', height: '100%',
      display: 'flex', flexDirection: 'column', overflow: 'hidden',
      position: 'relative',
      color: 'var(--dsw-alias-label-primary, #1f2328)',
      fontFamily: 'inherit',
    }}>
      {/* 装饰层（0.21.0）：公版仙山图水印（CC0）+ 星宿连线 + 云纹角花；全部本地资源，无网络请求 */}
      <img
        alt=""
        aria-hidden="true"
        src={ART_IMAGES.mountains}
        style={{
          position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: 'auto',
          opacity: paper === PAPER_DARK ? 0.28 : 0.26,
          filter: paper === PAPER_DARK
            ? 'sepia(0.35) saturate(0.65) brightness(1.5) contrast(0.92)'
            : 'sepia(0.25) saturate(0.85) contrast(0.95)',
          WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.95) 10%, transparent 92%)',
          maskImage: 'linear-gradient(to top, rgba(0,0,0,0.95) 10%, transparent 92%)',
          pointerEvents: 'none', userSelect: 'none',
        }}
      />
      <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        <StarLattice color={paper.gold} />
        <CloudCorner color={paper.gold} style={{ bottom: 2, right: 2, transform: 'scale(-1,-1)' }} />
      </div>
      {/* 方法切换 */}
      <div style={{
        display: 'flex', gap: 4, padding: '10px 20px', flexShrink: 0, flexWrap: 'wrap', alignItems: 'center',
        borderBottom: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.2))',
        position: 'relative', zIndex: 1,
      }}>
        {DIVINATION_METHODS.map(item => (
          <button
            key={item.id}
            type="button"
            onClick={() => { if (item.ready) setMethod(item.id) }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              padding: '5px 12px', fontSize: 12,
              borderRadius: 'var(--dsw-radius-sm, 8px)',
              border: '1px solid ' + (method === item.id
                ? 'var(--dsw-alias-brand-primary, #4f6ef7)'
                : 'transparent'),
              background: method === item.id
                ? 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4f6ef7) 12%, transparent)'
                : 'transparent',
              color: item.ready
                ? 'var(--dsw-alias-label-primary, #1f2328)'
                : 'var(--dsw-alias-label-tertiary, #9ca3af)',
              cursor: item.ready ? 'pointer' : 'not-allowed',
            }}
          >
            <MethodIcon id={item.id} />
            {item.label}{item.ready ? '' : ' · 待'}
          </button>
        ))}
        {/* 卦例库入口（0.28.0）：本机手动存的案例，可标应验/导出 JSONL/重排 */}
        <span style={{ flex: 1 }} />
        <button
          type="button"
          onClick={() => { setCaseLibraryOpen(true) }}
          title="本机卦例库：手动存下的卦例，可标应验、加备注、导出 JSONL、按原参数重排"
          style={{
            alignSelf: 'center', padding: '3px 8px', fontSize: 11, lineHeight: 1.4,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 45%, transparent)',
            background: 'color-mix(in srgb, var(--dsh-almanac-paper-gold, #96762e) 8%, transparent)',
            color: 'var(--dsw-alias-label-primary, #1f2328)',
            cursor: 'pointer', whiteSpace: 'nowrap',
          }}
        >卦例库 {cases.length}</button>
        {/* 对话座位开关（0.26.0）：控制输入框旁「占卜问」chip 的三档状态 */}
        <button
          type="button"
          onClick={() => { setSeatsMode(seatsMode === 'on' ? 'quiet' : seatsMode === 'quiet' ? 'off' : 'on') }}
          title="输入框旁「占卜问」入口：开=显示按钮；静默=不显示按钮但仍可直发；关=不占用输入框槽位（面板内按钮改为复制）。点击切换并记住。"
          style={{
            alignSelf: 'center', padding: '3px 8px', fontSize: 11, lineHeight: 1.4,
            borderRadius: 'var(--dsw-radius-sm, 8px)',
            border: '1px solid var(--dsw-alias-border-l1, rgba(128,128,128,0.22))',
            background: 'transparent',
            color: 'var(--dsw-alias-label-secondary, #6b7280)',
            cursor: 'pointer', whiteSpace: 'nowrap',
          }}
        >{seatsMode === 'on' ? '问模型：开' : seatsMode === 'quiet' ? '问模型：静默' : '问模型：关'}</button>
      </div>

      {/* 主体：按方法渲染对应面板（内容层压在装饰层之上） */}
      <div style={{ position: 'relative', zIndex: 1, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        {method === 'liuyao' && <LiuyaoPanel replay={replay?.kind === 'liuyao' ? replay : undefined} />}
        {method === 'meihua' && <MeihuaPanel replay={replay?.kind === 'meihua' ? replay : undefined} />}
        {method === 'lingqian' && <LingqianPanel replay={replay?.kind === 'lingqian' ? replay : undefined} />}
        {method === 'xiaoliuren' && <XiaoLiuRenPanel replay={replay?.kind === 'xiaoliuren' ? replay : undefined} />}
        {method === 'ziwei' && <ZiweiPanel replay={replay?.kind === 'ziwei' ? replay : undefined} />}
      </div>
      <CaseLibraryModal />
    </div>
  )
}

// —— 客户端入口 ——

let applied = false

export function apply(ctx: ClientCtx): void {
  try {
    applyInner(ctx)
  } catch (error) {
    // 宿主会把激活失败吞成一句 "entry did not activate" 的 warning，不吐堆栈。
    // 这里显式打出来：0.11.0 那次 createRoot 崩溃就是靠它定位的，务必保留。
    console.error('[dsh-almanac] apply failed:', error)
    throw error
  }
}

function applyInner(ctx: ClientCtx): void {
  // 重入守卫：宿主重复调用 apply（禁用后重新启用等）不翻倍 interval、不重复挂根。
  if (applied) return
  applied = true
  ensureOverlayRoot()

  ctx.slots.inject('conversation.input.dock', () => {
    ctx.slots.register({ name: 'conversation.input.dock', id: MARKER_ID, order: 45 }, DockMarker)
  })
  // 0.25.0 / 0.26.0：输入框右侧「占卜问」chip（捕获宿主 inputActions，把最近一次占卜摘要发进对话）。
  // 座位开关为 off 时不注册槽位；旧宿主若无此槽位，面板内「发给模型解读」会退化为复制到剪贴板。
  clientCtx = ctx
  if (seatsStore.getSnapshot() !== 'off') ensureAskSlot()
  ctx.slots.inject('conversation.session.header.actions', () => {
    ctx.slots.register({ name: 'conversation.session.header.actions', id: HEADER_ACTION_ID, order: 45 }, HeaderAction)
  })
  ctx.slots.inject('conversation.view', () => {
    ctx.slots.register({
      name: 'conversation.view',
      id: 'almanac-divination',
      order: 50,
      label: () => '占卜',
    }, DivinationView)
  })
  // 跨天检测：60s 轮询一次日期串，变了就重算当日黄历并广播。
  // interval / 监听 / 观察器统一收口到一个 cleanup：apply 重入时先调旧 cleanup（防跨实例叠加），
  // 宿主支持 ctx.on('dispose') 时挂卸载清理（与 index.ts 服务端调度器的 dispose 写法一致）。
  const win = window as unknown as {
    __dshAlmanacCleanup?: () => void
  }
  win.__dshAlmanacCleanup?.()

  const tickTimer = window.setInterval(() => { almanacStore.tick(); checkDueLettersOnceToday() }, 60_000)

  // 日程与提醒（0.18.0）：记住客户端 ctx 供 RPC 使用；拉取事件列表并启动提醒轮询。
  clientCtx = ctx
  void calendarStore.refresh().then(() => { pollCalendarReminders() })
  // 手账与未来信启动同步一次并做一次到期检查（纯本机 RPC；不触发系统通知）
  void syncJournalFromServer().then(() => { checkDueLettersOnceToday() })
  const calTimer = window.setInterval(() => {
    // 页面可见时每 15s 顺带刷新列表（模型工具/其他窗口可能改过日程；内容没变不会触发重渲染）。
    // 页面隐藏（最小化/关闭到托盘）时跳过本轮 RPC：系统通知由服务端后台调度器负责，
    // 恢复可见时 onCalendarVisible 立即补拉 pending 提醒；本地兜底 lastCheck 未推进也不会漏。
    if (document.visibilityState === 'hidden') return
    void calendarStore.refresh().then(() => { pollCalendarReminders() })
  }, 15_000)
  const onCalendarVisible = (): void => {
    if (document.visibilityState === 'hidden') return
    void calendarStore.refresh().then(() => { pollCalendarReminders() })
  }
  document.addEventListener('visibilitychange', onCalendarVisible)
  window.addEventListener('focus', onCalendarVisible)
  // 主题切换即时重绘：观察宿主 body 的 data-ds-dark-theme 属性（0.4.1 配色按主题分支）。
  let themeObserver: MutationObserver | null = null
  try {
    themeObserver = new MutationObserver(() => { uiStore.set({}, { persist: false }) })
    themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme'] })
  } catch { /* 老宿主无该机制时忽略：主题色随下次交互刷新 */ }

  const cleanup = (): void => {
    window.clearInterval(tickTimer)
    window.clearInterval(calTimer)
    document.removeEventListener('visibilitychange', onCalendarVisible)
    window.removeEventListener('focus', onCalendarVisible)
    themeObserver?.disconnect()
    if (win.__dshAlmanacCleanup === cleanup) delete win.__dshAlmanacCleanup
  }
  win.__dshAlmanacCleanup = cleanup
  try {
    const onDispose = (ctx as unknown as { on?: (event: string, listener: () => void) => unknown }).on
    if (typeof onDispose === 'function') onDispose.call(ctx, 'dispose', cleanup)
  } catch { /* 旧宿主无 dispose 事件：靠重入清理与页面生命周期兜底 */ }
}

export const inject = ['slots']
