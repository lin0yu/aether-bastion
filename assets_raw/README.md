# 原始素材（不入库）

将原始大图放在这里，运行 `npm run slice` 会生成 `assets/atlas/*.webp` 与 `assets/bg/*.jpg`。

需要的文件（命名尽量保持一致）：

| 文件 | 内容 |
|---|---|
| `units_raw.png`（或根目录 `生成图片的副本.png`） | 6×4 单位图集：4 英雄 + 2 核心 + 18 塔 |
| `enemies_raw.png` | 6×4 敌人图集（24 种） |
| `bosses_raw.png` | 3×2 BOSS 图集（5 BOSS + 裂隙门） |
| `icons_raw.png`（或 `生成图片 (1)的副本2.png`） | 6×5 图标 / 底座 / 机关 |
| `vfx_raw.png`（或 `生成图片的副本2.png`） | 5×4 黑底特效图集 |
| `desert.png` / `ice.png` / `lava.png` / `cyber.png` / `void.png` | 5 张章节底图 |

原始图片体积很大，已被 `.gitignore` 排除。最终发布的整包约 2.5 MB（切图后）。
