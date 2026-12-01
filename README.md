# dsh-almanac

DeepSeek Harness（dsh）的黄历工具箱插件：**今日黄历（宜忌）、八字排盘、择吉日、观音灵签 + 每日运势、小六壬**。
手机日历上那种"今天宜嫁娶、忌动土"的黄历体验，直接搬进对话里。
另附**称骨算命**（重量表）、**合婚比对**（地支关系 + 五行互补）、**民俗节日**（人日/上巳/中元/寒衣等带习俗说明）、
**梅花易数**（卦象结构与体用）与**六爻**（完整装卦：八宫、纳甲、六亲、世应、六神）、**紫微斗数**（命身宫/十二宫/十四主星/四化/六吉羊陀/火铃空劫天马/命主身主）。

全部计算离线完成（历法/八字用 [lunar-javascript](https://github.com/6tail/lunar-javascript)，签文与法定节假日数据离线内嵌），运行时零网络请求。

## 功能与工具

| 工具 | 功能 | 关键参数 |
|---|---|---|
| `almanac_today` | 单日黄历：农历、干支、节气、宜/忌、冲煞、黄道/黑道、建除十二神、喜神/财神/福神方位、纳音、彭祖百忌、二十八宿、节日、**十三时辰吉时格**、**法定节假日/调休**、民俗节日（人日/上巳/中元/寒衣等带习俗说明）；带 `event` 直接给单事项五档判定（宜/忌/不宜/未明确/未收录，馀事勿取日显式判"不宜"）；开启 `developerView` 后附程序员视角的宜忌翻译 | `date`（YYYY-MM-DD，缺省今天）、`hour`（0-23，附该时辰完整宜忌）、`event`（单事项判定，配合 `hour` 附时辰复核） |
| `almanac_pick_day` | 择吉日：扫描"宜"列表筛出适合某事项的日子；带生肖自动剔除冲煞日、`weekendOnly` 只留周六/日 | `event`（口语词或黄历词条）、`startDate`+`endDate`（≤62 天，**都省略则从今天向后扫，返回前 `limit` 个命中**，默认 5）、`zodiac`（可选生肖过滤）、`weekendOnly`、`limit`（1-10） |
| `almanac_range` | 区间黄历：一次看连续 1–7 天，每日给日期、农历、日干支、宜忌（各前 6 项）、冲煞、黄黑道、法定状态 | `startDate`（缺省今天）、`days`（1-7，默认 5） |
| `bazi_chart` | 八字排盘：四柱干支、五行统计、十神、藏干、纳音、胎元/命宫/身宫；给性别则排大运；可选流年、称骨、合婚、紫微斗数 | 公历/农历输入（农历闰月用负数月份，如 2023 闰二月 → `month: -2`）、`hour`、`gender`、`sect`（晚子时流派）、`liuNian`（需 `gender`）、`boneWeight`、`partner`（合婚对方生辰）、`ziwei` |
| `fortune_draw` | 观音灵签（100 签离线）+ 每日运势（黄道/黑道、建除、冲煞因子 + 同日确定性种子） | `mode: daily/draw`、`zodiac`、`question`、`seed` |
| `xiaoliuren` | 小六壬（马前课）：按农历月/日/时辰三步顺数六神，附**可手算复核的推演轨迹**、六神五行方位与断语 | `date`（缺省今天）、`hour`（0-23，缺省当前；23 点与 0 点同属子时） |
| `gua_divine` | 起卦：`meihua` 梅花易数时间起卦（本卦/互卦/变卦 + 体用五行关系）；`liuyao` 六爻完整装卦（八宫/纳甲/六亲/世应/六神，变卦并装）。**只给盘面，不给断语** | `method`、`date`+`hour`（梅花）、`lines`（六爻六个 6/7/8/9，省略则程序摇卦） |

配套技能 `chinese-almanac`：教模型何时用哪个工具、排八字前如何问齐历法/时辰/性别、
晚子时歧义如何确认，并统一转述免责声明。技能与工具是两行独立组件，可在插件页分别开关。

## 斜杠命令

宿主命令服务可用时自动注册（旧版宿主缺服务则静默跳过）。命令由插件**直接计算展示，不经过模型**——零 token、零往返：

| 命令 | 说明 | 例 |
|---|---|---|
| `/huangli` | 今日（或指定日）黄历 + 吉时 | `/huangli 2026-12-01` |
| `/bazi` | 八字排盘（大运需性别；末尾加"流年"附十年流年） | `/bazi 1998-08-23 14:30 男`、`/bazi 农历 1998年闰7月2日 14点 女`、`/bazi 1998-08-23 14:30 男 流年` |
| `/zeji` | 择吉日（日期省略时从今天向后找前几个好日子；带生肖剔除冲煞） | `/zeji 搬家 属马 2026-12-01 2026-12-31` |
| `/lingqian` | 抽观音灵签 | `/lingqian 事业` |
| `/liuren` | 小六壬起课（日期与小时可省） | `/liuren 2026-12-01 14点` |
| `/gua` | 梅花易数时间起卦 | `/gua 2026-12-01 14点` |
| `/liuyao` | 六爻摇卦（省略爻值则程序摇） | `/liuyao 9 7 8 6 7 8` |

## 桌面端卡片

桌面客户端（web 平台）在会话视图挂一张"今日宜忌"浮动卡片——**可拖动、可改大小**：

- 按住标题栏拖到任意位置；右下角握把调整宽高（280×150 起），位置尺寸记进
  localStorage，下次启动保持
- `▾` 最小化成一条标题条，`×` 隐藏，会话标题栏的 🧧 按钮随时召回
- 初始位置贴对话内容列右缘；内容：宜忌全量、冲煞、吉时/凶时、节日、**法定节假日/调休**、免责声明
- **节气倒计时**：显示"距下一节气 N 天"，三天内用强调色；运势面同步显示
- **月视图**：标题栏「月」切到 6×7 月历（公历日 + 农历/节气 + 休/班徽标 + 今日朱框），
  左右翻月；**点任意格跳到该日完整黄历**，标题栏出现「今」一键回今天（回看历史时不显示打卡区）
- **开发者视角**：一键把宜忌翻成开发动作（宜嫁娶→合并长分支，忌动土→别改 schema），
  趣味映射、非工程建议；开关记在本机
- **复制摘要**：把四行摘要（日期/干支/宜忌/下一节气/法定状态）写进剪贴板
- 数据在渲染进程本地计算（lunar-javascript 打进 client bundle，与工具输出共用
  同一套封装），跨天自动刷新；材质跟随宿主主题 token
- 卡片底部带**每日打卡**：点击翻开"签文纸面"运势面（当日运势等级（黄历因子 + 确定性
  评分，同日同结果）、宜忌摘要与吉时、每日一句公版古语）；再点按钮可单独收起运势面
  （整卡三档折叠：完整 → 仅黄历 → 标题条）；可选设置生肖（记在本机）获得冲煞提示；
  连续打卡计数与 7/30/100 天里程碑彩蛋同存本机（localStorage，仅本机口径）；
  运势面按宿主明暗主题配色（浅色为米白纸底 + 朱红印章字）
- 旧版客户端缺槽位服务时静默跳过，不影响工具

## 安装

```bash
# 方式一：npm 包名（发布后）
dsh plugin --profile <profile名> add dsh-almanac --registry=https://registry.npmjs.org

# 方式二：git 直装
dsh plugin --profile <profile名> add https://github.com/shuxidemosheng/dsh-almanac

# 本地开发迭代
dsh plugin --profile headless add link:D:/AIcoding/dsh-almanac
```

桌面端装完需**完全退出应用（含托盘）再启动**。`--registry` 参数很重要：走镜像源会因
平台包元数据缺失触发 `minimumReleaseAge` 拦停。

## 兼容性

`engines.dsh: >=0.2.0-rc.2 <0.3.0`，peerDependencies 锁同区间（devDependencies 锁 0.2.1-rc.2 实测版本）。
Node ≥ 24。运行时依赖仅 `lunar-javascript`（零依赖纯 JS，无平台二进制）。

## 配置

cordis.patch.yml 两行组件均可带 config：

```yaml
- insert:
    - id: almanac
      name: 'dsh-almanac'
      config:
        toolNames:            # 与其他插件工具重名时改名并存
          today: almanac_today
          pickDay: almanac_pick_day
          bazi: bazi_chart
          fortune: fortune_draw
        developerView: false  # 开启后 almanac_today 多一个 devHints 字段（程序员视角翻译）
    - id: almanac-skill
      name: 'dsh-almanac/skill'
      config:
        dir: skills/chinese-almanac
```

## 开发

```bash
npm install        # 安装依赖（含 devDeps）
npm run build      # tsc 类型检查 + esbuild 打包（lib/ 提交进 git）
npm test           # 构建 + node:test 单测（已知日期/八字命例/节气边界/事项判定/打卡连击/200 条古语池/抽签确定性/节假日/月网格/开发者映射/区间黄历/流年/小六壬/称骨/合婚/民俗节日/梅花/六爻装卦/紫微，84 例）
```

数据与脚本说明：

- `data/guanyin-100.json`：100 签签文（编号/签题/等级/签诗/浅释/象辞/分项断语），构建期由
  `scripts/build-fortune-data.mjs` 从 [yumi966/guanyin-lingqian](https://github.com/yumi966/guanyin-lingqian)
  （MIT）提取并繁转简（opencc-js）。原文为民间流传电子文本，不同庙宇版本存在差异，原样采用、不擅自补写。
- `icon.svg`：插件卡片图标（白底红「吉」）。字形由 `scripts/build-icon.mjs` 从华文行楷字体转成
  矢量路径嵌入——SVG 以图片渲染时加载不了外部字体，转路径才能保证毛笔字效果不依赖系统字体。
  重新生成：`node scripts/build-icon.mjs "C:/Windows/Fonts/STXINGKA.TTF" icon.svg`（需 devDependency `opentype.js`）。
- `locale/`：插件页显示名与描述的本地化（宿主 readPluginMeta 机制，`locale/en.json` 为锚点，
  `zh.json` 提供中文标题「黄历·八字 (dsh-almanac)」）；`locale-skill/` 服务于 skill 子路径组件行
  （经 exports `./skill/locale/*.json` 暴露）。
- `scripts/probe-lunar.mjs`：lunar-javascript API 探测（开发期核对字段名用）。

## 已知限制

- 宜忌数据来自 lunar-javascript 作者整理的查表（十余年黄历规律），作者自注"可能与其他数据
  存在出入"，仅供参考。
- 观音灵签 27 签原文未标吉凶等级（数据源如此），输出显示为空。
- 每日运势的分数是把黄历因子（黄道/黑道、建除、冲煞）娱乐化的粗略合成，非命理学结论。
- **法定节假日是内嵌快照**：目前收录 2026–2027 年国务院公告（国办发明电〔2025〕7 号、
  〔2026〕10 号）。公告未发布的年份只对元旦/劳动节/国庆节给出 `estimated` 粗估（UI 标"预计"），
  春节/清明/端午/中秋不猜；客户端在超出已收录年份时会显示"安排未收录"。
  每年公告发布后需更新 `src/festival-data.ts` 并重新发版。
- **小六壬**按通行本"正月大安起、月上起日、日上起时"推演，闰月按本月计；民间另有"寅位起
  正月"等掌诀起法，断语用字也随抄本不同，输出里已注明。
- 节气倒计时按本地公历日差计算，跨时区不换算；月视图只读，暂不支持点格子跳到某日详情。

## 免责声明

传统历法、命理与占卜内容仅供参考与娱乐，不构成医疗、法律、投资、心理等专业建议。

## 许可

MIT。签文数据整理自 [yumi966/guanyin-lingqian](https://github.com/yumi966/guanyin-lingqian)（MIT），
历法计算依赖 [lunar-javascript](https://github.com/6tail/lunar-javascript)（MIT）。
