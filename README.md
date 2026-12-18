<p align="center">
  <img src="icon.svg" alt="dsh-almanac" width="76" height="76">
</p>

<h1 align="center">dsh-almanac</h1>

<p align="center">
  <b>把手机日历里那行「宜嫁娶 · 忌动土」，搬进 DeepSeek Harness 的对话里</b>
</p>

<p align="center">
  <a href="#安装"><b>安装</b></a>
  &nbsp;·&nbsp;
  <a href="#能算什么"><b>能算什么</b></a>
  &nbsp;·&nbsp;
  <a href="#怎么问"><b>怎么问</b></a>
  &nbsp;·&nbsp;
  <a href="#桌面卡片"><b>桌面卡片</b></a>
  &nbsp;·&nbsp;
  <a href="#已知限制"><b>已知限制</b></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-almanac"><img alt="npm" src="https://img.shields.io/npm/v/dsh-almanac?color=CB3837&logo=npm&logoColor=white"></a>
  <a href="./LICENSE"><img alt="License MIT" src="https://img.shields.io/badge/License-MIT-1F6FEB"></a>
  <img alt="dsh 0.2.x" src="https://img.shields.io/badge/DeepSeek%20Harness-0.2.x-4D6BFE">
  <img alt="Node 24+" src="https://img.shields.io/badge/Node.js-24%2B-3C873A">
</p>

## 这是什么

黄历、八字、紫微、六爻——网上搜得到，但要么满屏广告，要么要注册登录。这个插件把它们做成 DSH 的工具：**问一句就出结果，全部本地算，一个网络请求都不发**。

能算的东西分三类：

| | 有什么 |
|---|---|
| **看日子** | 今日宜忌、十三时辰吉凶、择吉日、节气倒计时、法定节假日与调休、民俗节日 |
| **看命** | 八字（大运/流年/十神/藏干）、紫微斗数、六爻装卦、梅花易数、小六壬、称骨、合婚 |
| **看运** | 观音灵签一百签、每日运势、打卡连击与里程碑 |

历法与八字用 [lunar-javascript](https://github.com/6tail/lunar-javascript)，签文与节假日数据离线内嵌。运行时零网络请求。

## 能算什么

| 工具 | 一句话 |
|---|---|
| `almanac_today` | 单日黄历全集：农历干支、宜忌、冲煞、黄黑道、建除、喜神财神福神方位、纳音、彭祖百忌、二十八宿、吉时格、节假日、民俗节日。带 `event` 可对单件事给五档判定 |
| `almanac_pick_day` | 在一段时间里挑适合某件事的日子，可按生肖避冲、只留周末 |
| `almanac_range` | 一次看连着的 1–7 天，适合"这周哪天好" |
| `bazi_chart` | 四柱八字：干支、五行统计、十神、藏干、纳音、胎元命宫身宫；给性别排大运；可选流年、称骨、合婚、紫微；支持真太阳时（传经度）与 1986–1991 夏令时自动回拨 |
| `fortune_draw` | 观音灵签（100 签离线）与每日运势（黄历因子 + 同日同结果） |
| `xiaoliuren` | 小六壬：按月日时三步顺数六神，输出带可手算复核的推演轨迹 |
| `gua_divine` | 起卦：梅花易数（本卦/互卦/变卦 + 体用）或六爻完整装卦（八宫、纳甲、六亲、世应、六神，变卦并装） |

还带一个技能 `chinese-almanac`，教模型何时用哪个工具、排八字前该问齐哪些信息、晚子时怎么确认。技能与工具在插件页可以分别开关。

## 怎么问

不用记工具名，直接说人话：

> 今天适合签合同吗
> 下个月哪几天适合搬家
> 帮我看看 1998 年 8 月 23 日下午两点生的八字
> 起一卦问问这次面试

也可以走斜杠命令——**命令由插件直接计算，不经过模型**，零 token、零往返：

| 命令 | 例 |
|---|---|
| `/huangli` | `/huangli 2026-12-01` |
| `/bazi` | `/bazi 1998-08-23 14:30 男`、`/bazi 农历 1998年闰7月2日 14点 女`、`/bazi 1998-08-23 14:30 男 流年` |
| `/zeji` | `/zeji 搬家 属马 2026-12-01 2026-12-31` |
| `/lingqian` | `/lingqian 事业` |
| `/liuren` | `/liuren 2026-12-01 14点` |
| `/gua` | `/gua 2026-12-01 14点` |
| `/liuyao` | `/liuyao 9 7 8 6 7 8` |

## 占卜面板

除了在对话里问，桌面端还有一块独立面板：会话标题栏的「占卜」标签。

- **六爻**：点「摇卦」出本卦与变卦，附八宫、纳甲、六亲、世应、六神；也可按手中所摇输入六个 6/7/8/9（`978678` 连写或 `9 7 8 6 7 8` 分隔）
- **梅花**：按当前时刻起卦，或指定日期时辰复盘，出本卦 / 互卦 / 变卦与体用五行
- **灵签**：填所问之事，摇出一支，签文以纸面呈现
- **小六壬**：起课出六宫落位与三步推演轨迹，轨迹可对着掌诀手算复核
- **紫微**：填出生日期时辰，出十二宫盘，主星与四化分色标注；四化为实底小徽章（禄绿、权蓝、科青、忌红）；盘面四角回纹角饰、命宫朱红框、三方四正（命宫、财帛、官禄、迁移）淡金底；盘面上方有「要点」摘要（命宫/身宫/五行局/命主身主），底部图例可折叠

五个面板都带**「看示例」**（一键填入示例并直接排一次）与**「最近排过」**（本机 localStorage 记住上次的输入参数，点一条回填重排；只存输入不存结果，最多 5 条，可清空）。

面板采用**纸本主题**（宣纸黄底 + 墨字 + 朱红点缀 + 极淡纸纹，深浅主题各一套，深色为墨底夜纸）：空状态为太极八卦水印，顶部方法 tab 各有小图标，灵签签文为带纸纹与朱红「签」印的纸面。配色集中在 `PAPER_LIGHT / PAPER_DARK`，通过根节点覆盖 `--dsw-*` 变量实现。

面板调用的计算函数与工具、斜杠命令是同一份，同一个时刻在面板与命令行得到的卦必然一致。

## 安装

```bash
# 从 npm
dsh plugin --profile <profile名> add dsh-almanac --registry=https://registry.npmjs.org

# 从 GitHub
dsh plugin --profile <profile名> add https://github.com/shuxidemosheng/dsh-almanac
```

桌面端装完**完全退出应用（含托盘）再启动**。`--registry` 要带：走镜像源会因元数据缺失触发 `minimumReleaseAge` 拦停，装不上。

> ⚠️ **不要用 `dsh plugin add link:<本地路径>` 指向源码目录**。它会在 profile 里建一条目录联接（junction），以后从 npm 重装同一插件时，包管理器会顺着联接清空那个目录——**源码和 `.git` 会被一起删掉**。本地调试请用 `npm pack` 出的 tgz 安装。

## 桌面卡片

桌面客户端在会话视图挂一张「今日宜忌」浮卡：

- **拖动与缩放**：拽标题栏移动，右下角握把改大小（280×150 起），位置尺寸记在本机
- **三档折叠**：完整 → 仅黄历 → 标题条。`×` 隐藏后，会话标题栏的 🧧 按钮随时召回
- **月视图**：标题栏「月」切到 6×7 月历，公历日 + 农历/节气 + 休班徽标，点格子跳到那天详情，「今」一键回今天
- **节气倒计时**：显示距下一节气几天，三天内用强调色
- **打卡**：卡片底部每日一点，翻开是"签文纸面"运势面（当日等级、宜忌摘要、每日一句古语），连续打卡有 7/30/100 天里程碑
- **开发者视角**：一键把宜忌翻成开发动作（宜嫁娶→合并长分支），纯趣味映射，非工程建议

数据在渲染进程本地算，跨天自动刷新。浮窗与占卜面板同套**纸本主题**（宣纸底 + 墨字 + 朱红/旧金/墨绿点缀，深色切「夜纸」墨底），标题栏「🧧 黄历」再入口也是纸签样式。旧版客户端缺槽位服务时静默跳过，不影响工具。

## 兼容性

`engines.dsh: >=0.2.0-rc.2`（只写下限，不写上界），Node ≥ 24。运行时依赖只有 `lunar-javascript`（纯 JS，无平台二进制）。

## 配置

`cordis.patch.yml` 两行组件都可带 config：

```yaml
- insert:
    - id: almanac
      name: 'dsh-almanac'
      config:
        toolNames:            # 与其他插件工具重名时改名并存
          today: almanac_today
          bazi: bazi_chart
        developerView: false  # 开启后 almanac_today 多一个 devHints 字段
    - id: almanac-skill
      name: 'dsh-almanac/skill'
      config:
        dir: skills/chinese-almanac
```

## 开发

```bash
npm install
npm run build   # tsc 类型检查 + esbuild 打包（lib/ 提交进 git）
npm test        # 构建 + 88 例单测
```

几处数据与脚本：

- `data/guanyin-100.json`：100 签签文，构建期由 `scripts/build-fortune-data.mjs` 从
  [yumi966/guanyin-lingqian](https://github.com/yumi966/guanyin-lingqian)（MIT）提取并繁转简，原样采用不擅自补写
- `icon.svg`：白底红「吉」，字形由 `scripts/build-icon.mjs` 从华文行楷转成矢量路径（SVG 当图片渲染时加载不了外部字体）
- `locale/` 与 `locale-skill/`：插件页显示名的本地化

六爻装卦与紫微斗数的规则都以开源实现为对照逐盘核对过：六爻 64 卦逐爻比对，紫微 348 盘逐宫比对。

## 已知限制

- 宜忌来自 lunar-javascript 的查表（十余年黄历规律），作者自注"可能与其他数据存在出入"
- **法定节假日是内嵌快照**：目前收录 2026–2027 年国务院公告。公告未发布的年份只对元旦/劳动节/国庆节给 `estimated` 粗估（UI 标"预计"），其余节日不猜；超出收录年份显示"安排未收录"。每年公告发布后需更新 `src/festival-data.ts` 并发版
- 观音灵签第 27 签原文未标吉凶，输出为空（数据源如此）
- 每日运势的分数是黄历因子的娱乐化合成，不是命理学结论
- 小六壬按通行本"正月大安起"推演，闰月按本月计；民间另有"寅位起正月"等起法
- **真太阳时需显式传经度**：不传 `longitude` 就按钟表时间排，与多数在线排盘一致；传了才做经度校正。均时差默认不叠加（传统命理多用平太阳时）
- **夏令时只覆盖 1986–1991**：那六年每年 4 月中旬至 9 月中旬钟表快 1 小时，工具自动回拨；民国时期（1940–1949 部分地区）的夏令时未处理。区间按公开记载整理，未核对到国务院原始公告文号
- 六爻与紫微**只给盘面**：装卦、纳甲、六亲、世应、四化都算，但用神取舍、旺衰、应期、格局不做——那是解读，没有唯一答案
- 节气倒计时按本地公历日差算，跨时区不换算

## 免责声明

传统历法、命理与占卜内容仅供娱乐参考，不构成医疗、法律、投资、心理等专业建议。

## 许可

MIT。签文数据来自 [yumi966/guanyin-lingqian](https://github.com/yumi966/guanyin-lingqian)（MIT），历法依赖 [lunar-javascript](https://github.com/6tail/lunar-javascript)（MIT）。
