// src/skill-entry.ts
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
var name = "almanac-skill";
var inject = ["skills"];
function parseFrontmatter(raw) {
  const text = raw.replace(/\r\n/g, "\n");
  const openMatch = text.match(/^---\n/);
  if (!openMatch) return { body: text };
  const closeIndex = text.indexOf("\n---\n", openMatch[0].length);
  if (closeIndex < 0) return { body: text };
  const block = text.slice(openMatch[0].length, closeIndex);
  const body = text.slice(closeIndex + "\n---\n".length);
  const fields = {};
  for (const line of block.split("\n")) {
    const lineMatch = line.match(/^(name|description|when_to_use):\s*(.*)$/);
    if (!lineMatch) continue;
    let value = lineMatch[2].trim();
    if (value.startsWith('"') && value.endsWith('"') || value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    if (lineMatch[1] === "when_to_use") {
      fields.whenToUse = value;
    } else {
      fields[lineMatch[1]] = value;
    }
  }
  return { ...fields, body };
}
function apply(ctx, config) {
  if (config !== void 0) {
    const unknown = Object.keys(config).filter((key) => key !== "dir");
    if (unknown.length > 0) {
      ctx.logger.warn(`almanac-skill disabled: unknown config key(s) ${unknown.join(", ")} \u2014 config is { dir? }`);
      return;
    }
    if (config.dir !== void 0 && config.dir.trim() === "") {
      ctx.logger.warn("almanac-skill disabled: config.dir must be a non-empty string");
      return;
    }
  }
  const dirRel = config?.dir?.trim() ?? "skills/chinese-almanac";
  const moduleDir = dirname(fileURLToPath(import.meta.url));
  const skillDir = join(moduleDir, "..", dirRel);
  const skillMdPath = join(skillDir, "SKILL.md");
  try {
    if (!existsSync(skillMdPath)) {
      ctx.logger.warn(`almanac-skill disabled: SKILL.md not found at ${skillMdPath}`);
      return;
    }
    const raw = readFileSync(skillMdPath, "utf8");
    const parsed = parseFrontmatter(raw);
    const name2 = parsed.name?.trim() ?? "";
    const description = parsed.description?.trim() ?? "";
    if (!name2.match(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)) {
      ctx.logger.warn(`almanac-skill disabled: invalid skill name "${name2}" in SKILL.md frontmatter`);
      return;
    }
    if (description.length === 0) {
      ctx.logger.warn("almanac-skill disabled: SKILL.md frontmatter has no description");
      return;
    }
    const registration = {
      name: name2,
      description,
      ...parsed.whenToUse !== void 0 && parsed.whenToUse !== "" ? { whenToUse: parsed.whenToUse } : {},
      source: "runtime",
      path: skillMdPath,
      resourceBase: { kind: "directory", path: skillDir },
      content: parsed.body.trimStart()
    };
    ctx.skills.register(registration);
  } catch (error) {
    ctx.logger.warn(
      `almanac-skill not registered \u2014 ${error instanceof Error ? error.message : String(error)}`
    );
  }
}
export {
  apply,
  inject,
  name
};
