/**
 * 时间线 / 即将到来的**纯展示组件**（0.46.0）。
 *
 * 和 companion-ui.tsx 同一思路：不 import client.tsx、不碰 window/document/localStorage，
 * 数据全部由 props 传入（timeline-core / upcoming-core 的纯函数结果），所以可以用
 * react-dom/server 的 renderToStaticMarkup 在 Node 里直接渲染并断言（UI 冒烟测试）。
 */
import type { CSSProperties, ReactElement } from 'react'
import type { TimelineDay } from './timeline-core.js'
import type { UpcomingItem } from './upcoming-core.js'
import { daysFromLabel } from './upcoming-core.js'
import { CASE_KIND_LABELS, CASE_STATUS_LABELS } from './case-core.js'

/** 纸本色板里这些组件真正用到的字段（client 的 Palette 结构兼容，可直接传）。 */
export interface UiPalette {
  yi: string
  ji: string
  seal: string
  revealBg: string
  revealBorder: string
  ink: string
  gold: string
}

const SECONDARY = 'var(--dsw-alias-label-secondary, #6b7280)'

function SectionTitle({ palette, children }: { palette: UiPalette; children: string }): ReactElement {
  return (
    <div style={{ fontSize: 10, color: palette.gold, letterSpacing: 0.5, marginBottom: 2 }}>{children}</div>
  )
}

/**
 * 「某一天」的统一视图卡（P0-1）：一屏看完这一天的黄历摘要 + 打卡 + 日程 + 手账 + 卦例 + 未来信 + 生日。
 * 没有任何记录的日子不假装热闹，只给一句「这一天没有留下记录」。
 */
export function TimelineDayCard({ palette, day }: { palette: UiPalette; day: TimelineDay }): ReactElement {
  const sectionStyle: CSSProperties = {
    marginTop: 6, paddingTop: 6, borderTop: `1px dashed ${palette.revealBorder}`,
  }
  const festivals = [...day.festivals, ...(day.jieQi !== '' ? [`节气 · ${day.jieQi}`] : [])]
  return (
    <div id="almanac-timeline-day" style={{
      marginTop: 8, padding: '8px 10px', borderRadius: 10,
      border: `1px solid ${palette.revealBorder}`,
      background: `color-mix(in srgb, ${palette.revealBg} 55%, transparent)`,
    }}>
      {/* 头部：日期 + 星期 + 农历 + 干支 */}
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: palette.ink }}>{day.date}</span>
        <span style={{ fontSize: 11, color: SECONDARY }}>{day.weekday}</span>
        {day.isToday && <span style={{ fontSize: 10, color: palette.gold }}>今天</span>}
        <span style={{ flex: 1 }} />
        <span style={{ fontSize: 10, color: SECONDARY }}>{day.lunarText}</span>
      </div>
      <div style={{ fontSize: 10, color: SECONDARY, marginTop: 2 }}>
        {day.ganzhi.year}年 {day.ganzhi.month}月 {day.ganzhi.day}日
        {festivals.length > 0 ? ` · ${festivals.join(' · ')}` : ''}
      </div>

      {!day.hasAny && (
        <div style={{ marginTop: 6, fontSize: 10, color: SECONDARY }}>
          这一天没有留下记录（日程、手账、卦例、未来信、打卡都没有）。空白也是可以的。
        </div>
      )}

      {day.checked && (
        <div style={{ marginTop: 6, fontSize: 10, color: palette.gold }}>✓ 这一天打过卡</div>
      )}

      {day.events.length > 0 && (
        <div style={sectionStyle}>
          <SectionTitle palette={palette}>日程</SectionTitle>
          {day.events.map(event => (
            <div key={event.id} style={{ fontSize: 11, lineHeight: 1.7, color: palette.ink }}>
              · {event.time ?? '全天'} {event.title}
              {event.note !== undefined && event.note !== '' ? `（${event.note}）` : ''}
            </div>
          ))}
        </div>
      )}

      {day.journal !== null && (
        <div style={sectionStyle}>
          <SectionTitle palette={palette}>手账</SectionTitle>
          {day.journal.mood.length > 0 && (
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 3 }}>
              {day.journal.mood.map(tag => (
                <span key={tag} style={{
                  fontSize: 9, padding: '1px 6px', borderRadius: 9,
                  border: `1px solid ${palette.revealBorder}`, color: SECONDARY,
                }}>{tag}</span>
              ))}
            </div>
          )}
          {day.journal.event !== '' && (
            <div style={{ fontSize: 11, lineHeight: 1.75, color: palette.ink, whiteSpace: 'pre-wrap' }}>{day.journal.event}</div>
          )}
          {day.journal.need !== undefined && day.journal.need !== '' && (
            <div style={{ fontSize: 10, color: SECONDARY, marginTop: 3 }}>那时最需要：{day.journal.need}</div>
          )}
        </div>
      )}

      {day.cases.length > 0 && (
        <div style={sectionStyle}>
          <SectionTitle palette={palette}>卦例</SectionTitle>
          {day.cases.map(item => (
            <div key={item.id} style={{ fontSize: 11, lineHeight: 1.7, color: palette.ink }}>
              · {CASE_KIND_LABELS[item.kind]} · {item.label}
              <span style={{ color: SECONDARY }}>（{CASE_STATUS_LABELS[item.status]}）</span>
              {item.question !== '' && <span style={{ color: SECONDARY }}> — {item.question}</span>}
            </div>
          ))}
        </div>
      )}

      {day.letters.length > 0 && (
        <div style={sectionStyle}>
          <SectionTitle palette={palette}>未来信</SectionTitle>
          {day.letters.map(letter => (
            <div key={letter.id} style={{ fontSize: 11, lineHeight: 1.7, color: palette.ink }}>
              · {letter.openedAt !== undefined ? '已拆开' : letter.due ? '该拆了' : '封存中'}
              {letter.preview !== '' ? `：${letter.preview}` : ''}
            </div>
          ))}
        </div>
      )}

      {day.birthdays.length > 0 && (
        <div style={sectionStyle}>
          <SectionTitle palette={palette}>生日</SectionTitle>
          {day.birthdays.map(item => (
            <div key={`${item.relation}-${item.label}`} style={{ fontSize: 11, lineHeight: 1.7, color: palette.ink }}>· {item.label}</div>
          ))}
        </div>
      )}
    </div>
  )
}

/**
 * 「即将到来」清单（P0-2）：未来 N 天的日程 / 生日 / 未来信 / 节气，按日期升序。
 * 空清单返回一行说明（不返回 null，避免调用方还要再判一次）。
 */
export function UpcomingList({ palette, items }: { palette: UiPalette; items: readonly UpcomingItem[] }): ReactElement {
  if (items.length === 0) {
    return (
      <div id="almanac-upcoming" style={{ fontSize: 10, color: SECONDARY, lineHeight: 1.7 }}>
        未来这段时间没有日程、生日或节气。可以在下面添加一条。
      </div>
    )
  }
  return (
    <div id="almanac-upcoming">
      {items.map(item => (
        <div key={`${item.date}-${item.kind}-${item.label}`} style={{
          display: 'flex', alignItems: 'baseline', gap: 6, fontSize: 11, lineHeight: 1.75, color: palette.ink,
        }}>
          <span style={{ fontSize: 10, color: SECONDARY, minWidth: 52 }}>{item.date.slice(5)}</span>
          <span style={{ fontSize: 10, color: palette.gold, minWidth: 44 }}>{daysFromLabel(item.daysFrom)}</span>
          <span style={{ flex: 1 }}>
            {item.label}
            {item.detail !== undefined ? <span style={{ color: SECONDARY }}> · {item.detail}</span> : null}
          </span>
        </div>
      ))}
    </div>
  )
}
