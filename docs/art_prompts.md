# 星穹防线 · 缺失美术生成提示词

现有素材已经覆盖：4 张章节战场底图、24 格单位图集（4 英雄 + 2 基地核心 + 18 防御塔）、  
30 格图标图集、20 格特效图集。

**唯一缺口：敌人 + Boss 精灵图。**

推荐拆成 2 张生成（比一张 6×5=30 格成功率高，单格更清晰）：

| 文件                           | 网格               | 建议尺寸å          | 内容                    |
| ---------------------------- | ---------------- | -------------- | --------------------- |
| `assets_raw/enemies_raw.png` | 6 列 × 4 行 = 24 格 | 2496×1664（3:2） | 24 种普通/精英敌人           |
| `assets_raw/bosses_raw.png`  | 3 列 × 2 行 = 6 格  | 2496×1664（3:2） | 5 位章节 Boss + 1 个刷怪裂隙门 |

> 生成后直接把文件放进 `assets_raw/`，名字保持一致即可，我会自动切图、去底、接入游戏。  
> 如果只想要一张图，也可以生成 6×5=30 格存成 `assets_raw/enemies_raw.png`，我也支持。

---

## 1. 普通敌人图集（6×4 = 24 格）

### 中文提示词（即梦 / 豆包 / 可灵）

```
一张干净的 6 列 × 4 行（共 24 格）2.5D 俯视 45° 科幻奇幻塔防游戏敌人精灵图集，游戏《星穹防线》，统一手绘厚涂游戏画风，剪影清晰、适合小尺寸辨识，统一左上方打光，所有角色朝向画面右下方，无文字、无数字、无网格线、无水印，每个角色独立均匀分布在纯深灰蓝色背景（#141824）上，角色之间留出充足空隙、阴影不越格。

第 1 行（锈铁荒原系）：
(1) 废土拾荒斥候，破布斗篷、手持锈蚀步枪；
(2) 沙漠摩托暴徒，尖刺摩托与护目镜骑手；
(3) 重装铁盾蛮兵，巨大铆钉铁盾、厚重护甲；
(4) 自爆工程兵，橙色发光炸药包、背带工装；
(5) 黄色悬浮侦察无人机，单个镜头眼、天线；
(6) 沙暴掘地巨虫，分节甲壳、环形口器、破土而出。

第 2 行（永冬冰原 + 熔核裂谷系）：
(1) 极地雪狼，冰蓝毛发、奔跑姿态；
(2) 冰霜巨像，半透明冰晶躯体、巨拳；
(3) 寒风翼龙，冰翼展开、空中飞行；
(4) 冰晶分裂体，半透明蓝色冰史莱姆晶体；
(5) 熔岩爬行甲虫，龟裂熔岩背甲、火星；
(6) 黑曜石重锤巨魔，黑曜石护甲、双手巨锤。

第 3 行（熔核 + 赛博主敌系）：
(1) 炽焰治疗飞蛾，发光火焰翅膀、空中；
(2) 炎魔萨满，兜帽、火焰法杖、漂浮火符；
(3) 电磁隐身忍者，半透明青色赛博忍者、双短刃；
(4) 合金机甲兵，霓虹装甲、重型机甲步兵；
(5) 双旋翼磁轨轰炸艇，悬浮炮艇、双旋翼、磁轨炮；
(6) 黑客干扰战车，轮式装甲车、雷达天线、紫色电磁脉冲。

第 4 行（星穹虚空系）：
(1) 虚空潜行者，暗紫色残影、闪烁短刃；
(2) 裂隙吞噬者，多眼虚空巨兽、张开的裂口巨口；
(3) 暗影浮游炮，悬浮的暗紫色能量球炮台；
(4) 虚空审判官，厚重紫黑骑士甲、虚空长戟；
(5) 星蚀祭司，悬浮、日蚀光环、虚空法袍；
(6) 终末破城锤，超重型装甲攻城槌步行机、巨型撞锤。

整体要求：钢蓝 / 冰青 / 熔岩橙 / 霓虹紫 / 虚空紫五种属性色区分明显；行与行、列与列严格等距；不要透视变形，不要跨格重叠。
```

### English Prompt（Midjourney / Gemini / 通用）

```
A clean, neatly aligned 6 columns by 4 rows (24 cells) 2.5D top-down 3/4 isometric enemy sprite sheet for the sci-fi fantasy tower defense game "Aether Bastion". Stylized hand-painted game art, bold readable silhouettes, consistent top-left lighting, all characters facing bottom-right, zero text, zero numbers, zero grid lines, zero watermarks. Isolated evenly spaced sprites on a solid flat dark neutral background (#141824), generous margins, no shadows bleeding between cells.

Row 1 (wasteland): (1) scrap-cloaked wasteland raider scout with rusty rifle, (2) spiked desert motorcycle rider with goggles, (3) heavy iron riot-shield brute in riveted armor, (4) suicide sapper in work overalls carrying a glowing orange bomb pack, (5) hovering yellow recon drone with one camera eye and antenna, (6) armored sand-burrowing giant worm with segmented shell and ring mouth.

Row 2 (frost + magma): (1) swift frost-furred arctic wolf running, (2) massive translucent ice-crystal golem with huge fists, (3) winged frost wyvern flying, (4) translucent blue splitting ice-slime crystal, (5) fiery lava beetle crawler with cracked magma carapace, (6) obsidian hammer juggernaut in black volcanic armor.

Row 3 (magma + cyber): (1) glowing flame healer moth flying, (2) hooded magma shaman with fire staff and floating runes, (3) translucent cyan stealth cyber-ninja with twin blades, (4) heavy neon-armored alloy mech trooper, (5) hovering twin-rotor railgun bomber ship, (6) wheeled cyber hacker EMP truck with radar dish and purple pulse.

Row 4 (void): (1) shadowy purple void blink-stalker with twin daggers, (2) multi-eyed void devourer beast with a gaping rift mouth, (3) floating dark-purple orb turret, (4) heavily armored void inquisitor knight with void halberd, (5) levitating eclipse void priest with halo, (6) colossal armored battering-ram siege walker.

Requirements: five clear attribute color families (steel blue / ice cyan / magma orange / neon purple / void violet); strict even grid spacing; no perspective distortion; no overlapping cells.
```

---

## 2. 章节 Boss 图集（3×2 = 6 格）

### 中文提示词

```
一张干净的 3 列 × 2 行（共 6 格）2.5D 俯视 45° 科幻奇幻塔防游戏 Boss 精灵图集，游戏《星穹防线》，统一手绘厚涂游戏画风，史诗级压迫感、剪影极具辨识度、统一左上方打光，无文字、无数字、无网格线、无水印，每个 Boss 独立均匀分布在纯深灰蓝色背景（#141824）上，阴影不越格。

第 1 行：
(1) 钢铁巨蝎·沙皇：巨型机械蝎子 Boss，锈铁装甲、巨大双钳、高翘尾针、背部沙尘排气管；
(2) 永冬冰龙·弗罗斯特：巨型冰霜巨龙 Boss，展翼飞行、冰晶鳞片、口部寒气；
(3) 熔核领主·伊格尼斯：高耸熔岩恶魔领主 Boss，黑曜石甲、岩浆裂纹、火焰巨冠。

第 2 行：
(1) 矩阵母舰·欧米茄：巨型赛博母舰 Boss，六边形装甲、悬浮引擎、青色能量核心、空投舱；
(2) 虚空织梦者·零号裂隙：宇宙虚空最终 Boss，漂浮的虚空织法者、多重旋转星环、紫黑触须、中心裂隙之眼；
(3) 虚空刷怪裂隙门：漩涡状紫色空间传送门，石质门框、发光紫电、无角色。

整体要求：Boss 体型明显大于普通单位，五章主题色区分明显（锈橙 / 冰蓝 / 熔岩红 / 赛博青 / 虚空紫），3 列宽度一致，2 行高度一致。
```

### English Prompt

```
A clean, neatly aligned 3 columns by 2 rows (6 cells) 2.5D top-down 3/4 isometric boss sprite sheet for the sci-fi fantasy tower defense game "Aether Bastion". Stylized hand-painted game art, epic intimidating scale, iconic silhouettes, consistent top-left lighting, zero text, zero numbers, zero grid lines, zero watermarks. Isolated evenly spaced sprites on a solid flat dark neutral background (#141824), generous margins, no shadows bleeding between cells.

Row 1: (1) "Iron Scorpion Emperor" colossal mechanical scorpion boss with rusted armor, giant pincers, raised stinger tail and sand exhaust pipes; (2) "Frost Dragon" giant ice dragon boss flying with spread wings, crystal scales and freezing breath; (3) "Magma Lord Ignis" towering molten demon lord boss with obsidian armor, lava cracks and a fiery crown.

Row 2: (1) "Matrix Mothership Omega" massive cyber dreadnought boss with hexagonal armor, floating engines, cyan energy core and drop pods; (2) "Void Dreamweaver" final cosmic void boss, floating eldritch weaver with multiple rotating star rings, violet-black tentacles and a central rift eye; (3) a swirling purple dimensional spawn rift portal with a stone frame and glowing violet lightning, no character.

Requirements: bosses clearly larger than normal units; five chapter color themes (rust orange / ice blue / magma red / cyber cyan / void violet); equal column widths and row heights; crisp edges.
```

---

## 3. 可选加分项（有就更好，没有也能跑）

### 标题 Logo / 主菜单主视觉（16:9）

```
科幻奇幻塔防游戏主菜单主视觉，16:9 横版，画面中央是一座悬浮在星穹虚空中的巨大蓝金色水晶核心「星穹核心」，四周环绕六座不同属性的防御塔剪影（钢蓝脉冲、熔岩橙火炮、冰青棱塔、电紫线圈、毒绿喷塔、辉金奥术），背景是深紫星云与破碎浮空岛，紫色空间裂隙在远处张开，电影级体积光，暗色调、高对比、中心留出标题文字空间，无文字、无水印、无 UI。
```

文件名建议：`assets_raw/title_raw.png`

---

## 4. 生成后的检查清单

- [ ] 网格数量正确：普通敌人 6×4，Boss 3×2。
- [ ] 每格角色完整，没有被裁切、没有跨格。
- [ ] 背景是均匀纯色（越均匀，去底越干净）。
- [ ] 没有文字、数字、网格线、水印。
- [ ] 文件为 PNG，放到 `assets_raw/` 下并使用上面的固定文件名。

放好后告诉我一声，我会自动切图、抠底、生成图集并接入游戏；  
代码里已经预留了「无图时程序化绘制虚空能量体」的降级方案，所以你找图期间游戏也能正常开发与试玩。
