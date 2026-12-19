/**
 * 系统通知（0.30.0，服务端）：宿主 Node 进程没有 Electron Notification，
 * 用各平台系统命令弹通知，不引入第三方依赖：
 * - Windows：PowerShell + WinForms NotifyIcon 气泡（Win10/11 显示为系统通知）；
 * - macOS：osascript display notification；
 * - Linux：notify-send。
 *
 * 所有文本经 base64 / 参数传递，不拼 shell 字符串，避免注入与中文乱码。
 */
import { execFile } from 'node:child_process'

export interface NotifyCommand {
  command: string
  args: string[]
}

export interface NotifyResult {
  ok: boolean
  channel: string
  error?: string
}

/** 构造平台通知命令（纯函数，便于单测；不支持平台返回 null）。 */
export function buildNotifyCommand(platform: NodeJS.Platform, title: string, body: string): NotifyCommand | null {
  if (platform === 'win32') {
    const titleB64 = Buffer.from(title, 'utf8').toString('base64')
    const bodyB64 = Buffer.from(body, 'utf8').toString('base64')
    const script = [
      "$ErrorActionPreference = 'SilentlyContinue'",
      'Add-Type -AssemblyName System.Windows.Forms',
      'Add-Type -AssemblyName System.Drawing',
      `$title = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${titleB64}'))`,
      `$body = [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String('${bodyB64}'))`,
      '$n = New-Object System.Windows.Forms.NotifyIcon',
      '$n.Icon = [System.Drawing.SystemIcons]::Information',
      '$n.Visible = $true',
      '$n.ShowBalloonTip(8000, $title, $body, [System.Windows.Forms.ToolTipIcon]::Info)',
      'Start-Sleep -Milliseconds 9000',
      '$n.Dispose()',
    ].join('; ')
    const encoded = Buffer.from(script, 'utf16le').toString('base64')
    return {
      command: 'powershell.exe',
      args: ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded],
    }
  }
  if (platform === 'darwin') {
    const esc = (text: string): string => text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
    return {
      command: 'osascript',
      args: ['-e', `display notification "${esc(body)}" with title "${esc(title)}"`],
    }
  }
  if (platform === 'linux') {
    return { command: 'notify-send', args: [title, body] }
  }
  return null
}

/** 弹系统通知（异步、不抛错；失败返回 ok:false，由调用方记日志/忽略）。 */
export function notifyOs(title: string, body: string, platform: NodeJS.Platform = process.platform): Promise<NotifyResult> {
  const command = buildNotifyCommand(platform, title, body)
  if (command === null) return Promise.resolve({ ok: false, channel: String(platform), error: 'unsupported platform' })
  const channel = platform === 'win32' ? 'powershell-balloon' : platform === 'darwin' ? 'osascript' : 'notify-send'
  return new Promise(resolve => {
    try {
      execFile(command.command, command.args, { windowsHide: true, timeout: 15_000 }, error => {
        if (error !== null) resolve({ ok: false, channel, error: error.message })
        else resolve({ ok: true, channel })
      })
    } catch (error) {
      resolve({ ok: false, channel, error: error instanceof Error ? error.message : String(error) })
    }
  })
}
