/**
 * 后台提醒调度器（0.30.0，服务端）：运行在宿主 Node 进程里，不依赖渲染页面。
 *
 * 为什么能覆盖「窗口关闭 / 跨天」：
 * - 桌面端点关闭只是把窗口隐藏到托盘，宿主 Node 进程继续运行；插件服务端代码随之存活；
 * - 调度器每 20s 检查一次日程文件（$DSH_HOME/almanac-calendar.json），跨午夜照常运行；
 * - 到点后：入 pending 队列（供客户端开窗后显示卡片横幅）+ 弹系统通知（notifyOs）；
 * - 状态落盘 $DSH_HOME/almanac-reminders.json（lastCheck / notified / pending），重启后不重复提醒，
 *   错过的 24 小时内提醒在下次启动时补一次并标「补提醒」。
 *
 * 边界：彻底退出应用（托盘退出）后宿主进程结束，不再提醒；重新打开时按 24 小时回看补提醒。
 */
import { randomUUID } from 'node:crypto'
import { calendarFilePath, listCalendarEvents } from './calendar-store.js'
import { collectDueReminders, computeSinceMs, trimNotified } from './reminder-core.js'
import { addPending, loadReminderState, reminderStatePath, saveReminderState, type ReminderState } from './reminder-store.js'
import { notifyOs } from './notify.js'

export interface ReminderSchedulerDeps {
  calendarFile?: string
  stateFile?: string
  now?: () => number
  notify?: (title: string, body: string) => void | Promise<unknown>
  logger?: { warn(...args: unknown[]): void }
}

export interface ReminderTickResult {
  fired: number
  pending: number
}

/** 执行一轮检查（纯文件 I/O + 注入时钟/通知，便于单测）。 */
export function runReminderTick(deps: ReminderSchedulerDeps = {}): ReminderTickResult {
  const nowMs = deps.now !== undefined ? deps.now() : Date.now()
  const calendarFile = deps.calendarFile ?? calendarFilePath()
  const stateFile = deps.stateFile ?? reminderStatePath()
  const state = loadReminderState(stateFile)
  const events = listCalendarEvents(calendarFile)
  const sinceMs = computeSinceMs(nowMs, state.lastCheck)
  const { fires, notified } = collectDueReminders(events, { sinceMs, nowMs, notified: state.notified })
  let next: ReminderState = { ...state, notified: trimNotified(notified), lastCheck: nowMs }
  if (fires.length > 0) {
    next = addPending(
      next,
      fires.map(fire => ({ id: randomUUID(), at: new Date(nowMs).toISOString(), text: fire.text })),
      nowMs,
    )
    saveReminderState(next, stateFile)
    const notify = deps.notify ?? ((title: string, body: string): void => {
      void notifyOs(title, body).then(result => {
        if (!result.ok) deps.logger?.warn(`dsh-almanac: reminder notification failed — ${result.error ?? result.channel}`)
      })
    })
    for (const fire of fires) {
      try {
        const maybe = notify('黄历日程', fire.text)
        if (maybe !== undefined && typeof (maybe as Promise<unknown>).catch === 'function') {
          void (maybe as Promise<unknown>).catch(error => {
            deps.logger?.warn(`dsh-almanac: reminder notification failed — ${error instanceof Error ? error.message : String(error)}`)
          })
        }
      } catch (error) {
        deps.logger?.warn(`dsh-almanac: reminder notification failed — ${error instanceof Error ? error.message : String(error)}`)
      }
    }
  } else if (state.lastCheck === null || nowMs - state.lastCheck >= 60_000) {
    // 无新提醒时 lastCheck 最多每 60s 落盘一次，减少无谓写入
    saveReminderState(next, stateFile)
  }
  return { fired: fires.length, pending: next.pending.length }
}

/** 启动后台调度器：立即检查一次，之后每 intervalMs（默认 20s）检查；返回停止函数。 */
export function startReminderScheduler(deps: ReminderSchedulerDeps & { intervalMs?: number } = {}): () => void {
  const intervalMs = deps.intervalMs ?? 20_000
  const tick = (): void => {
    try {
      runReminderTick(deps)
    } catch (error) {
      deps.logger?.warn(`dsh-almanac: reminder tick failed — ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  tick()
  const timer = setInterval(tick, intervalMs)
  // 不阻止宿主进程退出（托盘常驻由宿主自己保活）
  if (typeof timer.unref === 'function') timer.unref()
  return () => { clearInterval(timer) }
}
