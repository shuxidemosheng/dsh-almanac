/**
 * dsh-almanac 的技能挂载入口（patch 第二行 @shuxidemosheng/dsh-almanac/skill）。
 *
 * 把 skills/chinese-almanac/SKILL.md 以 runtime skill 注册进 ctx.skills：
 * - 读取包内 SKILL.md，剥离 frontmatter，正文作为 content 直接注册；
 * - frontmatter 极简解析（name/description/when_to_use），格式自控所以不引 yaml 依赖；
 * - resourceBase 指向技能目录，模型需要时可按相对路径读取目录内资源。
 *
 * 纪律：绝不 export default；apply 内全兜底（激活失败 = 会话创建失败，输家优雅退出）。
 */
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
// 类型面：SkillRegistration + ctx.skills 的服务声明。
import type { SkillRegistration } from '@deepseek-ai/dsh-skill'
import type {} from '@deepseek-ai/dsh-skill'

export const name = 'almanac-skill'

/** 宿主服务依赖：skills（注册 runtime skill）。 */
export const inject = ['skills'] as const

/** patch 行 config。 */
export interface SkillEntryConfig {
  /** 技能目录（相对包根，默认 skills/chinese-almanac）。 */
  dir?: string
}

/** 解析 SKILL.md 的极简 frontmatter：仅 name/description/when_to_use 三键。 */
function parseFrontmatter(raw: string): { name?: string; description?: string; whenToUse?: string; body: string } {
  const text = raw.replace(/\r\n/g, '\n')
  const openMatch = text.match(/^---\n/)
  if (!openMatch) return { body: text }
  const closeIndex = text.indexOf('\n---\n', openMatch[0].length)
  if (closeIndex < 0) return { body: text }
  const block = text.slice(openMatch[0].length, closeIndex)
  const body = text.slice(closeIndex + '\n---\n'.length)
  const fields: { name?: string; description?: string; whenToUse?: string } = {}
  for (const line of block.split('\n')) {
    const lineMatch = line.match(/^(name|description|when_to_use):\s*(.*)$/)
    if (!lineMatch) continue
    // 值允许带引号（写 SKILL.md 时可选），取值时剥掉成对引号。
    let value = lineMatch[2].trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (lineMatch[1] === 'when_to_use') {
      fields.whenToUse = value
    } else {
      fields[lineMatch[1] as 'name' | 'description'] = value
    }
  }
  return { ...fields, body }
}

/**
 * 注册 chinese-almanac 技能。由 Cordis Loader 调用。
 * @param ctx - 携带 skills 注册表的 Cordis 上下文。
 * @param config - patch 行里的 config（dir 可覆盖技能目录）。
 */
export function apply(ctx: Context, config: SkillEntryConfig | undefined): void {
  // 配置校验：未知键/空串直接降级，不抛。
  if (config !== undefined) {
    const unknown = Object.keys(config).filter(key => key !== 'dir')
    if (unknown.length > 0) {
      ctx.logger.warn(`almanac-skill disabled: unknown config key(s) ${unknown.join(', ')} — config is { dir? }`)
      return
    }
    if (config.dir !== undefined && config.dir.trim() === '') {
      ctx.logger.warn('almanac-skill disabled: config.dir must be a non-empty string')
      return
    }
  }
  const dirRel = config?.dir?.trim() ?? 'skills/chinese-almanac'

  // 技能目录相对包根解析：本编译产物在 lib/，所以 ../<dir> 就是包内路径。
  const moduleDir = dirname(fileURLToPath(import.meta.url))
  const skillDir = join(moduleDir, '..', dirRel)
  const skillMdPath = join(skillDir, 'SKILL.md')

  try {
    if (!existsSync(skillMdPath)) {
      ctx.logger.warn(`almanac-skill disabled: SKILL.md not found at ${skillMdPath}`)
      return
    }
    const raw = readFileSync(skillMdPath, 'utf8')
    const parsed = parseFrontmatter(raw)
    const name = parsed.name?.trim() ?? ''
    const description = parsed.description?.trim() ?? ''
    if (!name.match(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)) {
      ctx.logger.warn(`almanac-skill disabled: invalid skill name "${name}" in SKILL.md frontmatter`)
      return
    }
    if (description.length === 0) {
      ctx.logger.warn('almanac-skill disabled: SKILL.md frontmatter has no description')
      return
    }

    const registration: SkillRegistration = {
      name,
      description,
      ...(parsed.whenToUse !== undefined && parsed.whenToUse !== '' ? { whenToUse: parsed.whenToUse } : {}),
      source: 'runtime',
      path: skillMdPath,
      resourceBase: { kind: 'directory', path: skillDir },
      content: parsed.body.trimStart(),
    }
    ctx.skills.register(registration)
  } catch (error) {
    // 典型失败：重复注册 / 宿主校验拒绝。降级为 warn，不影响会话创建。
    ctx.logger.warn(
      `almanac-skill not registered — ${error instanceof Error ? error.message : String(error)}`,
    )
  }
}
