# 视觉素材与许可（0.21.0）

本目录图片全部来自 **Cleveland Museum of Art Open Access**（克利夫兰艺术博物馆开放获取项目），
API 元数据中的 `share_license_status` 均为 **CC0**（CC0 1.0 Universal，公共领域贡献）：
可自由复制、修改、再分发，无需署名。本文件仍记录完整出处以便核对。

| 文件 | 作品 | 作者 / 年代 | 馆藏号 | 来源 | 许可 |
|---|---|---|---|---|---|
| `art/art-mountains.webp` | Mountains of the Immortals（仙山图） | Chen Ruyan（c. 1331–1371）; Ni Zan（1301–1374），1300–1370 | 1997.95 | https://clevelandart.org/art/1997.95 | CC0 |
| `art/art-deities.webp` | Album of Daoist and Buddhist Themes: Procession of Daoist Deities: Leaf 21（道释题材册页·道仙行列 第 21 开） | 佚名，1200s | 2004.1.21 | https://clevelandart.org/art/2004.1.21 | CC0 |
| `art/art-landscape.webp` | Paintings after Ancient Masters: Daoist and Crane in Autumn Landscape（仿古山水·道人与鹤） | Chen Hongshou（陈洪绶，1598/99–1652） | 1979.27.1.7 | https://clevelandart.org/art/1979.27.1.7 | CC0 |

- 机器可读的来源与许可证据：`assets/art/SOURCES.json`（2026-12-18 从 `openaccess-api.clevelandart.org` 核验）
- 处理说明：仅裁去装裱边/灰边、缩放并转 WebP（quality 66 / 70 / 60），未改动画面内容；
  再以 base64 data URI 内联进 `lib/client.js`（`src/art-assets.ts`），运行时不发起任何网络请求。
- 其余装饰（云纹角花、星宿连线、回纹、太极水印等）均为插件自绘 SVG，无第三方素材。
- 卡片标题栏与会话再入口的「黄历」图标（0.36.1）：插件自绘内联 SVG（太极阴阳鱼），无第三方素材、无许可义务。
