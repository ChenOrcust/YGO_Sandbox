# YGO Combo Sandbox（暂定名）

> 作者交接文档 / 当前状态快照：2026-12-08  
> 当前目录：`e:/Projects/YGO_Sandbox`  
> 当前 Git：`main` 分支，origin 指向 `YGO_Sandbox.git`。  
> 这份文档的目标：即使开启全新对话，也能在 5 分钟内理解项目并继续开发。  
> 面向使用者的项目介绍见项目根目录的 `README.md`。

---

## 0. 快速接手提示

如果你是新开对话接手这个项目，请按这个顺序读：

1. 本文第 1～3 节：项目是什么、当前状态、接下来要做什么。
2. `src/types.ts`：所有数据模型。
3. `src/store/useSandbox.ts`：全部业务状态和状态变更。
4. `src/components/Canvas.tsx`：场地交互和卡片渲染。
5. `src/components/ExpansionTreeModal.tsx`：展开树图形界面。
6. `src/presets/yugioh.ts`：场地布局。
7. `package.json` / `.github/workflows/release.yml`：脚本、产品元数据与发布流程。

可以直接把下面这段发给新对话：

```text
请继续这个游戏王卡牌沙盘项目。docs/DEVELOPMENT.md 是作者交接文档，请先完整阅读。
当前项目已经完成：卡片摆放/状态/卡背、卡片效果描述编辑、YDK导入与DIY补全、多Combo展开链、SVG展开树、本地/远程卡图、JSON+.assets存档、Master Duel风格UI、Windows安装包与GitHub Release工作流。
当前待办：确认 CHANGELOG 与版本一致，提交代码并推送 v<version> 标签触发自动发布。
项目显示名已统一为 YGO Combo Sandbox，npm 包名为 ygo-combo-sandbox。
```

---

## 1. 项目定位

这是一个游戏王卡牌沙盘 / Combo 推演工具，主要用途：

- 在虚拟桌面上摆放、移动、叠放卡片。
- 修改卡片状态：攻击/守备、表侧/里侧、指示物、效果是否发动。
- 导入卡组并自动查询卡名、卡图、效果描述。
- 为先行卡 / DIY 卡手动补充卡名、卡图、效果文本。
- 将多个 Combo / 展开链分别命名并独立保存。
- 用图形化展开树查看、切换、分支、修剪推导路线。
- 将完整沙盘状态保存为 JSON，并从 JSON 恢复。

项目不是卡牌数据库，也不是对战模拟器；它更像是“可视化推演白板 + 展开路线管理工具”。

---

## 2. 当前状态与最近一次变更

### 已完成

- React + TypeScript + Vite + Electron 基础工程。
- Konva 场地渲染与卡片交互。
- 卡片右键菜单。
- 卡背图支持。
- 卡组 / 额外卡组 / 墓地 / 除外 / 超量素材列表。
- 卡片详情查看与编辑。
- YDK 导入与缺失卡补全。
- 多 Combo 数据模型。
- SVG 展开树弹窗。
- JSON 保存 / 打开 / 新建 / 另存。
- 本地 / 远程卡图来源、异画原版定位与 `expansions` 先行卡读取。
- Master Duel 风格 UI。
- Windows NSIS 安装包配置与 GitHub Actions 自动发布工作流。
- 最近一次构建：`npm run build` 通过，仅有 bundle 体积提示。

### 最近一次功能变更

把原来的单个“额外怪兽区”大区域改成两个：

- `extraMonster`：额外怪兽区1，`x=340, y=18`
- `extraMonster2`：额外怪兽区2，`x=580, y=18`

二者都与主要格子一样大：`100 × 122`，分别位于怪兽区2和怪兽区4上方。

### 最新界面与标题变更

- 工具栏新增「新建沙盘」与「另存沙盘」。
  - 新建会清空卡片/Combo、标题重置为“未命名沙盘”、解除 `filePath`；已保存的 JSON 不受影响。
  - 另存会强制走保存对话框，写入新 JSON 和同名 `.assets`；原文件不覆盖，当前 `filePath` 切换到新路径。
- 打开 JSON 后，工具栏中主标题下方会显示文件名（去掉扩展名），不再固定显示“未命名沙盘”。
- 首次保存或另存为后，同样会更新标题，并把新标题写回 JSON 的 `title` 字段。
- `setTitle()` 使用 `rawSet()`，标题变化不进入撤销栈。
- 浏览器调试模式从 `<input type="file">` 导入 JSON 时，也会按文件名更新标题。
- 全站 UI 已切换为参考 Master Duel 氛围的深蓝紫 / 金色 / 蓝色配色；CSS 颜色集中在 `src/styles.css` 的 `--md-*` 变量中，Konva 画布颜色集中在 `src/components/Canvas.tsx` 的 `THEME` 常量中。
- 场上叠放：后放的卡位于顶层；手持卡点击已有卡片可直接叠放；右键任意卡都可打开所在区域的卡片列表。
- 项目显示名已统一为 `YGO Combo Sandbox`，npm 包名为 `ygo-combo-sandbox`。
- 顶部新增 `文件 / 编辑 / 展开 / 视图` 菜单；文件操作集中在「文件」菜单，卡图设置放在「视图」菜单。
- 工具栏改为四个彩色分组面板：`卡片库`（蓝）、`台面操作`（灰蓝）、`快照`（绿）、`展开路线`（金）。窄窗口下按面板整体换行，避免单个按钮散乱排列。
- 新增卡片检索：默认走百鸽 YGOCDB `https://ygocdb.com/api/v0/?search=` 的完整中文卡池，可搜索卡名、效果文本和卡密；可切换 YGOPRODeck 英文卡池或本地 YGOPRO 卡池。关键词按完整短语过滤，不再命中只包含单个字的卡。结果可多选批量加入，也可右键加入主卡组/副卡组。
- 本地 YGOPRO 卡池通过 Electron `node:sqlite` 读取游戏目录下的 `cards.cdb` 以及 `expansions` 中的 `.cdb` 文件；不再读取本地 JSON 或当前沙盘资料作为检索来源。
- 新增副卡组：标准场地增加 `sideDeck` 区域；YDK 的 `side` 段落会导入副卡组；主卡组与副卡组在同一管理窗口分区显示，支持跨区拖动。

### 发行配置

- `package.json` 配置 Windows x64 NSIS 安装包，产物名为 `YGO-Combo-Sandbox-Setup-<version>.exe`。
- 安装包内置 Electron 35 运行时和 Vite 构建后的前端资源，目标电脑无需 Node.js / npm。
- `.github/workflows/release.yml` 在推送 `v*` 标签时自动构建并上传到 GitHub Release。
- `CHANGELOG.md` 作为 Release 正文；`docs/RELEASE.md` 记录完整发布流程。

### 当前待办

1. 确认 `CHANGELOG.md` 的版本内容与 `package.json` 一致。
2. 提交代码并推送 `v<version>` 标签触发自动发布。
3. 在 GitHub Release 页面确认安装包和 SHA256 校验文件。
4. 后续可补充代码签名和 macOS / Linux 构建。

---

## 3. 推荐命名

当前采用：

| 用途 | 名称 |
| --- | --- |
| 本地文件夹 | `YGO_Sandbox`（历史目录名，暂不强制修改） |
| npm 包名 | `ygo-combo-sandbox` |
| 应用显示名 | `YGO Combo Sandbox` |
| Electron appId | `com.cardsandbox.ygo` |
| GitHub 仓库名 | `YGO_Sandbox` |

已同步到：

- `package.json` / `package-lock.json`
- `index.html`
- `electron/main.cjs`
- `README.md`
- `docs/DEVELOPMENT.md`
- Windows 安装包文件名与快捷方式名称

---

## 4. 技术栈

- React 19
- TypeScript 5
- Vite 6
- Zustand 5：全局状态管理
- react-konva / Konva 9：场地 Canvas 渲染
- Electron 35：桌面应用壳
- electron-builder：Windows 打包
- 外部接口：
  - 卡名 / 效果查询：`https://ygocdb.com/api/v0/cardset`
  - 卡图：`https://images.ygoprodeck.com/images/cards/${passcode}.jpg`

---

## 5. 目录结构

```text
YGO_Sandbox/
├─ .github/
│  └─ workflows/
│     └─ release.yml        # 推送 v* 标签后构建并发布 GitHub Release
├─ electron/
│  ├─ main.cjs               # Electron 主进程：窗口、JSON 文件对话框、fetch 代理
│  └─ preload.cjs            # contextBridge：sandboxAPI.saveJson/openJson/getAutoSavePath/autoSaveJson/loadAutoSave/fetchUrl
├─ public/
│  └─ card-back.jpg          # Web 运行时使用的卡背图
├─ assets/
│  └─ card-back.jpg          # 卡背图备份
├─ examples/
│  └─ sample.ydk             # YDK 示例
├─ src/
│  ├─ App.tsx                # 应用入口，组装 Canvas、Toolbar、侧栏、所有弹窗
│  ├─ main.tsx               # React 挂载入口
│  ├─ global.d.ts            # window.sandboxAPI 类型声明
│  ├─ styles.css             # 全局样式、工具栏、弹窗、卡片列表、展开树
│  ├─ types.ts               # 核心类型定义
│  ├─ components/
│  │  ├─ Canvas.tsx                  # Konva 场地、区域、卡片渲染和交互
│  │  ├─ CardContextMenu.tsx         # 场上卡片右键菜单
│  │  ├─ CardDetailModal.tsx         # 卡图/卡名/效果描述查看与编辑
│  │  ├─ CardSearchModal.tsx          # 卡名/关键词/卡密检索与多张加入
│  │  ├─ CounterDialog.tsx           # 指示物设置弹窗
│  │  ├─ ExpansionTreeModal.tsx      # SVG 图形化展开树
│  │  ├─ MissingCardsDialog.tsx      # YDK 先行卡/DIY 卡信息补全
│  │  ├─ NodeMenu.tsx                # 节点右键重命名/备注面板
│  │  ├─ SettingsModal.tsx           # 卡图来源与游戏目录设置
│  │  ├─ SnapshotPanel.tsx           # 侧栏当前 Combo 节点列表
│  │  ├─ Toolbar.tsx                 # 工具栏：导入、添加卡、快照、Combo 管理、保存/打开
│  │  └─ ZoneGridModal.tsx           # 卡组/副卡组/墓地/除外/叠放卡列表
│  ├─ presets/
│  │  └─ yugioh.ts            # 游戏王场地布局与查询接口配置
│  ├─ store/
│  │  └─ useSandbox.ts        # Zustand 全局状态与所有业务操作
│  └─ utils/
│     ├─ cardLookup.ts        # 在线卡名/效果查询、原版定位、本地/远程卡图解析
│     ├─ cardSearch.ts        # 完整卡池检索（YGOCDB 中文 / YGOPRODeck 英文 / YGOPRO cdb）
│     ├─ sandboxBundle.ts     # JSON 与 DIY 素材的打包/还原
│     ├─ useCardImage.ts      # 按来源解析并加载卡图
│     └─ ydk.ts               # YDK 文件解析
├─ docs/
│  ├─ DEVELOPMENT.md         # 作者交接文档
│  └─ RELEASE.md             # 发行与故障排查说明
├─ CHANGELOG.md              # 版本发布说明
├─ package.json
├─ package-lock.json
├─ tsconfig.json
├─ vite.config.ts
└─ README.md                 # 面向使用者的项目介绍
```

`scripts/` 当前为空。

---

## 6. 需求演进与设计决策

理解这些决策后，能避免推翻已有实现。

### 6.1 卡片状态

最初只需要摆卡，后来加入了：

- 守备表示：横放。
- 里侧表示：正面朝下。
- 指示物。
- 效果是否发动。

实现选择：

- 用 `faceUp: boolean` 表示表侧 / 里侧。
- 用 `defense: boolean` 表示攻击 / 守备。
- 守备表示不是改变卡片尺寸，而是 Konva 旋转 90 度。
- 为了避免横放偏移，Group 使用 `offsetX=CARD_W/2`、`offsetY=CARD_H/2`。
- 状态放在 `CardInstance.state` 中，随快照一起复制。

### 6.2 卡背

用户明确纠正过：

- 打开的卡组 / 额外卡组列表显示卡图正面。
- 场上的 `deck` / `extraDeck` 区域用卡背代表。
- 墓地和除外不使用卡背。
- 里侧表示的卡片显示卡背。

实现选择：

- `public/card-back.jpg` 是运行时资源。
- `Canvas.tsx` 中 `BACK_ZONES = new Set(['deck', 'extraDeck'])`。
- `ZoneBackMark` 只在场地区域绘制卡背标记。
- 卡背按 `400/580` 比例缩放，避免被压扁。
- `ZoneGridModal` 永远显示卡图正面，不显示卡背。

### 6.3 右键菜单优先级

用户反馈过：手持卡时右键场上卡片，会先触发“放回原位”，导致卡片菜单出不来。

实现选择：

- 卡片 Group 设置 `name="card"`。
- Stage 的 `onContextMenu` 检查 target 或祖先节点是否有 `name="card"`。
- 如果点到卡片，Stage 不做取消手持的逻辑，让卡片自己的菜单处理。
- 右键空白区域才 `setHeldCard(null)` 和 `setActiveZone(null)`。
- 右键菜单动作统一走 `act()`，先清手持卡再执行动作，避免“改状态后卡还在手上”。

### 6.4 叠放与超量素材

实现选择：

- 同一区域内用 `stackIndex` 表示顺序，数值越大越靠上。
- `cardsInZone()` 按 `stackIndex` 升序排序；`placeCard()` 会先规范化区域内序号，再把放入的卡放到目标位置，默认追加到最上层。
- 场上 slot 只显示 `stackIndex` 最大的那张卡，不依赖传入数组顺序。
- 手持卡时点击区域内已有卡片，会视为点击该区域并放置手持卡，而不是重新拿起目标卡；这样可以直接叠到已有卡的格子里。
- `ZoneGridModal` 按 `stackIndex` 降序显示，最上层卡排在最前。
- 右键任意卡都会显示“超量素材…”，点击后打开该卡所在区域的卡片列表；不再要求区域内已有两张以上卡。

### 6.5 快照树

最早只有一棵树：

```ts
nodes: SnapshotNode[];
currentNodeId: string | null;
```

后来改为多 Combo：

```ts
combos: Combo[];
activeComboId: string | null;
```

实现选择：

- 每个 Combo 有独立 `nodes` 和 `currentNodeId`。
- 快照保存完整盘面，而不是 diff。
- 这样恢复节点时只需要 `cloneCards(node.cards)`，简单可靠。
- `parentId` 形成树结构。
- 从历史节点继续摆卡并“记录快照”，自然产生新分支。
- JSON 版本升级到 `2.2.0`，导入旧格式时自动转成“默认展开”。

### 6.6 图形化展开树

实现选择：

- 用原生 SVG，不引入额外图库。
- `layoutTree()` 做从左到右布局：
  - 深度决定 x。
  - 叶子节点按行分配 y。
  - 内部节点 y 取子节点首尾平均值。
- 单击选择节点。
- 双击节点进入盘面。
- “从这里新建枝”会直接复制所选节点盘面并创建子节点。
- “修剪该节点及后续”会删除节点和全部后代。

这是最轻量的实现方式，后续如果要拖拽/缩放，可以再替换布局或加 transform。

### 6.7 DIY 与在线查询

实现选择：

- 在线查询是 best-effort，不阻塞导入。
- 查不到的卡密进入 `MissingCardsDialog`，让用户填卡名、效果、卡图。
- 上传的卡图用 Data URL，直接存在 `imageUrl` 里。
- 卡片详情弹窗也能编辑所有卡片，不只 DIY 卡。
- 效果文本来自 API 的 `text.types` + `text.desc`。

---

## 7. 核心数据模型

定义在 `src/types.ts`。

### `CardState`

```ts
interface CardState {
  effectUsed: boolean;
  counters: number;
  custom: Record<string, string | number | boolean>;
}
```

### `CardInstance`

```ts
interface CardInstance {
  instanceId: string;
  cardId: string;
  originalCardId?: string;
  altArtId?: string;
  name: string;
  imageUrl: string;
  customImageRef?: string;
  fallbackText: string;
  description: string;
  zone: string;
  stackIndex: number;
  rotation: number;
  scale: number;
  faceUp: boolean;
  defense: boolean;
  homeZone?: string;
  homeIndex?: number;
  state: CardState;
}
```

字段说明：

| 字段 | 说明 |
| --- | --- |
| `instanceId` | 场上实例唯一 ID |
| `cardId` | YDK 中的卡密或逻辑卡 ID；DIY 卡可用自定义值 |
| `originalCardId` | YGOCDB 映射出的原版卡密；异画卡时与 `cardId` 不同 |
| `altArtId` | 异画版本 ID；通常等于 `cardId` |
| `name` | 卡名 |
| `imageUrl` | 运行时卡图地址；保存 JSON 时普通卡会置空，DIY 图会拆到素材目录 |
| `customImageRef` | DIY 卡图在 `.assets` 目录中的相对文件名 |
| `fallbackText` | 无卡图时的显示文本 |
| `description` | 效果描述 |
| `zone` | 区域 ID，对应 `Board.regions[].id` |
| `stackIndex` | 同区域叠放顺序，越大越靠上 |
| `rotation` | 预留字段；当前横放主要靠 `defense` |
| `scale` | 预留字段 |
| `faceUp` | 是否表侧 |
| `defense` | 是否守备表示 |
| `homeZone` | 初始区域，清空台面时回到这里；旧文件缺失时回退为 `deck` |
| `homeIndex` | 初始区域顺序，清空台面时恢复；旧文件缺失时保留当前 `stackIndex` |
| `state` | 状态、指示物、自定义状态 |

### `SnapshotNode`

```ts
interface SnapshotNode {
  id: string;
  parentId: string | null;
  name: string;
  note: string;
  cards: CardInstance[];
}
```

### `Combo`

```ts
interface Combo {
  id: string;
  name: string;
  nodes: SnapshotNode[];
  currentNodeId: string | null;
}
```

### `SandboxFile`

```ts
interface SandboxFile {
  version: string;
  title: string;
  presetId: string;
  board: Board;
  library: CardInstance[];
  cards?: CardInstance[];
  combos: Combo[];
  activeComboId: string | null;
}
```

### `Board` / `Region`

```ts
type RegionKind = 'list' | 'slot' | 'hand';

interface Region {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color?: string;
  kind: RegionKind;
}
```

---

## 8. 全局状态与主要操作

定义在 `src/store/useSandbox.ts`。

### 8.1 核心状态

| 状态 | 说明 |
| --- | --- |
| `title` | 沙盘标题 |
| `presetId` | 当前规则/场地预设 |
| `board` | 当前场地布局 |
| `library` | 所有已知卡片资料，保存 DIY / 导入卡信息 |
| `cards` | 当前盘面卡片实例 |
| `combos` | 所有 Combo / 展开链 |
| `activeComboId` | 当前激活 Combo |
| `selectedId` | 当前选中卡 |
| `activeZone` | 当前打开的区域列表 |
| `heldCardId` | 当前手持卡 |
| `counterMode` | 指示物设置模式 |
| `filePath` | 已绑定的沙盘 JSON 路径；`null` 表示临时沙盘 |
| `snapshotName` | 工具栏快照名称草稿 |
| `comboNameDraft` | 工具栏与右侧栏共享的展开名称草稿 |
| `undoStack` | 最多 50 条可撤销状态快照 |

### 8.2 辅助函数

- `uid(prefix)`：生成短 ID。
- `cloneCards(cards)`：JSON 深拷贝，用于快照和恢复。
- `cloneHistory(state)`：深拷贝持久化字段，用于撤销栈。
- `makeCard(init, zone, index)`：构造卡片实例，带默认状态。
- `makeCombo(name, cards)`：新建 Combo，并以当前盘面作为根节点。
- `getActiveCombo(s)`：取当前 Combo，找不到时回退到第一个。
- `descendantIds(nodes, rootId)`：迭代求节点及全部后代 ID。
- `cardsInZone(cards, zone)`：按 `stackIndex` 升序返回某区域卡片。

### 8.3 卡片操作

| 操作 | 说明 |
| --- | --- |
| `addCard(init?)` | 默认加入 `deck` |
| `addCards(templates, zone, count)` | 批量加入检索结果；库去重 |
| `selectCard(id)` | 选中卡，可能同步 `activeZone` |
| `setActiveZone(zone)` | 打开区域列表 |
| `setHeldCard(id)` | 拿起卡 |
| `setCounterMode(on)` | 开关指示物模式 |
| `placeCard(id, zone, stackIndex?)` | 放卡到区域，不自动打开列表 |
| `moveCard(id, zone, stackIndex?)` | 跨区移动；移动到卡组区域时同步更新 `homeZone/homeIndex` |
| `shiftStack(id, direction)` | 调整叠放顺序（兼容旧调用） |
| `reorderCard(id, targetId)` | 拖动排序：把卡片放到目标卡片位置 |
| `removeSelected()` | 删除选中卡 |
| `toggleFaceUp(id)` | 表侧/里侧切换 |
| `toggleDefense(id)` | 攻击/守备切换 |
| `setCounter(id, counters)` | 设置指示物 |
| `toggleEffectUsed(id)` | 切换效果已发动状态 |
| `updateCardInfo(id, info)` | 编辑卡名/卡图/效果 |

### 8.4 快照与 Combo 操作

| 操作 | 说明 |
| --- | --- |
| `addSnapshot(name, note?)` | 在当前 Combo 当前节点下新增子节点 |
| `gotoNode(id)` | 加载节点盘面并更新当前节点 |
| `createCombo(name)` | 新建 Combo，以当前盘面为根节点 |
| `renameCombo(id, name)` | 重命名 Combo |
| `renameNode(id, name)` | 重命名当前 Combo 的节点；不进入撤销栈 |
| `setNodeNote(id, note)` | 修改当前 Combo 节点备注；不进入撤销栈 |
| `switchCombo(id)` | 切换 Combo 并加载其当前节点 |
| `deleteCombo(id)` | 删除 Combo；删到最后一个会自动创建“默认展开” |
| `branchFromNode(comboId, nodeId, name?)` | 从节点复制盘面并新建子分支 |
| `pruneNode(comboId, nodeId)` | 删除节点及全部后代；当前节点被删时回退祖先 |

### 8.5 导入与文件

| 操作 | 说明 |
| --- | --- |
| `importDeck(text)` | 解析 YDK 的 `main` / `extra` / `side`、在线查询（含原版/异画映射）、替换当前卡组、返回缺失卡密 |
| `toFile()` | 导出 `SandboxFile` |
| `loadFile(file)` | 导入 JSON，兼容旧单树格式；不进入撤销栈 |
| `setFilePath(path)` | 绑定或解除当前沙盘 JSON 路径 |
| `setTitle(title)` | 更新沙盘标题；不进入撤销栈 |
| `setSnapshotName(name)` | 更新快照名称草稿 |
| `setComboNameDraft(name)` | 更新共享展开名称草稿，不进入撤销栈 |
| `undo()` | 恢复撤销栈顶部的持久化状态；UI 临时状态一并清空 |
| `clearBoard()` | 清空台面：所有卡回到 `homeZone`，恢复初始状态和顺序，保留 `library` 和 Combo |
| `clearAll()` | 清空所有卡：清空 `cards`、`library`、Combo，并创建默认展开 |
| `reset()` | `clearAll()` 的兼容别名 |

---

## 9. 组件说明与改动入口

### `App.tsx`

职责：

- 组装 `Toolbar`、`Canvas`、`SnapshotPanel`。
- 管理弹窗状态：
  - 指示物目标
  - 右键菜单位置
  - 卡片详情目标
  - 缺失卡列表
  - 展开树开关
  - 卡图设置开关
- 加载本机卡图设置。
- 新建沙盘：清空状态、重置标题、解除文件绑定。
- 保存 / 另存 / 打开沙盘，并通过 `titleFromPath()` 让标题跟随文件名；首次保存后会把新标题二次写回 JSON。
- `persistSandbox(saveAs)` 统一普通保存与另存：普通保存使用当前 `filePath`，另存始终传空 `targetPath` 让主进程弹出保存对话框。

改动入口：

- 新增全局弹窗时，在这里加 state 和渲染。
- 新增右键菜单回调时，在这里传给对应组件。

### `Toolbar.tsx`

职责：

- 渲染顶部菜单：`文件`（新建/打开/保存/另存/导入）、`编辑`（撤销/清空）、`展开`（新建/重命名/树/删除）、`视图`（卡图设置）。
- 菜单采用点击展开、悬停切换、点击外部或 `Esc` 关闭。
- 渲染四个彩色工具面板：卡片库、台面操作、快照、展开路线。
- 添加文字卡 / 图片卡，每次加入一张，默认加入卡组。
- 导入 YDK；浏览器模式下可通过「文件 → 导入 JSON」读取沙盘。
- 指示物模式、撤销、清空台面。
- 记录快照。
- Combo 新建、重命名、删除、切换、打开展开树；展开名称使用 store 中的共享草稿 `comboNameDraft`，与右侧标题输入框同步，新建后自动聚焦并全选。
- 清空所有卡：删除场上卡、导入卡组和卡片资料，并重建默认展开。

改动入口：

- 新增菜单项时，在 `renderMenu()` 对应分支添加，并统一用 `runMenuAction()` 关闭菜单。
- 新增工具分组时，添加 `.tool-panel` 并定义 `--panel-accent` / `--panel-tint`。
- 新增导入方式、快照命名规则、Combo 管理按钮。

### `Canvas.tsx`

职责：

- Konva Stage / Layer。
- 区域渲染。
- 卡片渲染。
- 手持卡跟随鼠标。
- 右键优先级处理。
- 监听容器尺寸，按场地原始比例等比缩放 Stage；指针坐标同步换算回场地坐标。

关键常量：

```ts
const CARD_W = 68;
const CARD_H = 96;
const CARD_BACK = './card-back.jpg';
const BACK_RATIO = 400 / 580;
const BACK_ZONES = new Set(['deck', 'extraDeck']);
const THEME = { stage, region, regionBorder, regionActive, label, card, cardText, cardBorder, cardSelected, shadow, effect, counter };
```

改动入口：

- 卡片尺寸。
- 卡背逻辑。
- 区域绘制。
- 右键行为。
- 卡片状态显示。

注意：

- 区域绘制顺序取决于 `board.regions` 数组顺序，后绘制的可能覆盖前面的重叠区域。
- `slot` 只显示最上层卡。
- `list` 显示卡背标记或区域标签。
- `hand` 显示最多 20 张卡。

### `CardContextMenu.tsx`

右键菜单项：

- 查看描述…
- 攻击表示 / 守备表示
- 变为里侧表示 / 变为表侧表示
- 超量素材…
- 设置指示物…
- 删除卡片

改动入口：

- 新增菜单项时，务必调用 `act(fn)`，它会先清手持卡再执行动作。

### `ZoneGridModal.tsx`

职责：

- 卡组 / 额外卡组 / 墓地 / 除外 / 叠放卡列表。
- 缩略图右键查看详情。
- 拖动卡片调整叠放顺序。

关键行为：

- `list = cards.filter((card) => card.zone === activeZone).sort((a, b) => b.stackIndex - a.stackIndex)`
- 不再显示编号、上移/下移按钮。
- 拖放时调用 `reorderCard(draggingId, targetId)`，按可视化顺序重新分配 `stackIndex`。
- 缩略图固定 `90 × 130`，`object-fit: contain`。

改动入口：

- 缩略图尺寸在 `styles.css` 的 `.thumb-img` / `.thumb-img img`。
- 列表排序在这里。

### `CardDetailModal.tsx`

职责：

- 左侧显示卡图，可替换 / 清除。
- 右侧编辑卡名和效果描述。
- 只读展示卡组卡密；异画卡额外展示映射到的原版卡密。
- 保存调用 `updateCardInfo`。

改动入口：

- 增加卡字段时，需要在这里加输入控件。

### `MissingCardsDialog.tsx`

职责：

- YDK 导入后补全查不到的卡。
- 支持卡名、效果、上传卡图。

改动入口：

- 缺失卡提示文案、批量补全逻辑。

### 卡图解析逻辑

涉及文件：

- `src/utils/cardLookup.ts`
- `src/utils/useCardImage.ts`
- `src/components/SettingsModal.tsx`
- `electron/main.cjs`

流程：

1. YDK 导入时，`lookupCards()` 用 YGOCDB `cardset` 批量查询；响应中的 `id` 是原版卡密，`altart` 是异画 ID。
2. `CardInstance.cardId` 保留 YDK 原卡密；`originalCardId` / `altArtId` 记录映射关系。
3. `resolveCardImage()` 根据本机设置选择来源：
   - `remote`：使用 `images.ygoprodeck.com/images/cards/<cardId>.jpg`。
   - `local`：通过 IPC 在 YGOPro / YGOPro2 目录里查找本地卡图。
   - DIY Data URL 始终优先。
4. 本地目录候选：`picture/card`、`pics`、`picture`、`expansions/pics`、目录本身；ID 候选：异画 ID、卡组 ID、原版 ID；扩展名候选：`.jpg`、`.png`、`.jpeg`、`.webp`、`.gif`。
5. 远程图片加载失败时，再调用 `findNormalCardImage(card.cardId, card.originalCardId)` 按原版 ID / 英文名查普通卡图。
6. 本地结果和远程兜底结果都缓存在模块级 `Map` 中，避免重复请求。
7. 如果都失败，Canvas / 列表 / 详情弹窗显示卡名占位，而不是破图。

这条链路兼顾异画卡原版定位、本地 YGOPro 卡图复用和 DIY 卡图保留。

### `ExpansionTreeModal.tsx`

职责：

- SVG 展开树。
- 节点选择 / 进入沙盘。
- 新建分支。
- 修剪节点及后代。
- 节点右键重命名和编辑备注。
- 放大后的节点快照预览，预览区顶部可直接修改选中节点备注。

关键函数：

- `layoutTree(nodes)`：计算节点坐标。
- `shortName(name, max)`：节点名称截断。
- `SnapshotPreview`：按 `PREVIEW_SCALE` 绘制预览。

改动入口：

- 树布局方向、节点尺寸、连线样式、节点操作按钮。
- `PREVIEW_SCALE` 控制快照预览大小。

### `SnapshotPanel.tsx`

职责：

- 右侧栏平铺显示当前 Combo 节点列表，不再按 `parentId` 缩进。
- 展开名称输入框与工具栏共用 `comboNameDraft`；按 `Enter` 才提交为当前展开的新名称，失焦不会误改旧展开。输入名称后直接点击工具栏「新建」会用该名称创建新展开。
- 点击节点调用 `gotoNode` 回到该节点盘面。
- 右键节点打开 `NodeMenu`，重命名节点和编辑备注。
- 文本编辑不进入撤销栈，避免逐字输入占用历史。

### `electron/main.cjs` / `preload.cjs`

`main.cjs`：

- 创建 BrowserWindow。
- 窗口标题。
- `save-json`：传入 `targetPath` 时直接覆盖该文件；否则打开保存对话框。写入 JSON 后同步把 `assets` 写入 `<filePath>.assets/`。
- `open-json`：Electron 打开对话框，返回数据、`filePath` 和同目录素材。
- `get-autosave-path`：返回临时存档绝对路径。
- `autosave-json`：静默写入项目目录下的 `.sandbox-autosave.json`。
- `load-autosave`：启动时静默读取临时存档。
- `load-settings` / `save-settings`：本机卡图来源设置，不写入沙盘 JSON。
- `choose-directory`：选择游戏目录或卡图目录。
- `read-expansion-cards`：从 `expansions` 下的 `test-release-v2.json`、`test-release.json`、`pre-release-code2name.json` 提取先行卡资料。
- `read-local-card-image`：按 ID 候选从本地目录读取卡图并返回 Data URL。
- `search-local-card-pool`：扫描游戏目录及 `expansions` 下的 `.cdb` 文件，用 `node:sqlite` 检索卡名/效果/卡密。
- `fetch-url`：代理外部请求，规避浏览器 CORS。

`preload.cjs`：

- 暴露 `window.sandboxAPI`：
  - `saveJson`
  - `openJson`
  - `getAutoSavePath`
  - `autoSaveJson`
  - `loadAutoSave`
  - `loadSettings` / `saveSettings`
  - `chooseDirectory`
  - `readExpansionCards`
  - `readLocalCardImage`
  - `fetchUrl`

注意：

- `App.tsx` 负责保存/打开与文件绑定：从临时沙盘首次保存才弹目录；之后写回绑定的 JSON 文件。
- 打开临时存档本身会解除文件绑定；浏览器环境下仍回退到 `<input type="file">` 与 Blob 下载。
- 快捷键：`Ctrl+S` 保存沙盘，`Ctrl+Shift+S` 记录快照，`Ctrl+Z` 撤销。输入框内 `Ctrl+Z` 保留原生文本撤销。

---

## 10. 游戏王场地布局

定义在 `src/presets/yugioh.ts`。

画布：`1100 × 720`。  
主要格子：`100 × 122`；除外区横放为 `122 × 100`。  
左右侧区与怪兽/魔陷区边界保持 `20px` 间隔，与怪兽区之间的间隔一致。

区域清单：

| ID | 名称 | 坐标 | 尺寸 | 类型 |
| --- | --- | --- | --- | --- |
| `extraMonster` | 额外怪兽区1 | `340,18` | `100×122` | slot |
| `extraMonster2` | 额外怪兽区2 | `580,18` | `100×122` | slot |
| `banished` | 除外 | `809,29` | `122×100` | list |
| `field` | 场地魔法 | `100,148` | `100×122` | slot |
| `monster1`~`monster5` | 怪兽区1~5 | `220+i*120,148` | `100×122` | slot |
| `gy` | 墓地 | `820,148` | `100×122` | list |
| `extraDeck` | 额外卡组 | `100,296` | `100×122` | list |
| `spell1`~`spell5` | 魔陷区1~5 | `220+i*120,296` | `100×122` | slot |
| `deck` | 卡组 | `820,296` | `100×122` | list |
| `hand` | 手牌 | `175,480` | `750×116` | hand |

规则：

- 场上 `deck` / `extraDeck` 显示卡背。
- 打开的列表显示卡图正面。
- `banished` / `gy` 不使用卡背。
- `extraMonster` / `extraMonster2` 是普通 slot，不使用卡背标记。

---

## 11. 状态持久化规则

### 会进入快照 / JSON 的内容

- 所有 `CardInstance` 字段。
- 卡片位置：`zone`、`stackIndex`。
- 卡片状态：`faceUp`、`defense`、`state.effectUsed`、`state.counters`。
- 卡名、效果描述；DIY 卡图写入素材目录并以 `customImageRef` 引用。
- 所有 Combo。
- 每个 Combo 的节点树和当前节点。
- 当前激活 Combo。
- `library`。

### 不进入快照的内容

- `selectedId`
- `activeZone`
- `heldCardId`
- `counterMode`

这些是临时 UI 状态，不需要恢复。

### 存档格式

桌面版保存结果为两个对象：

- `sandbox.json`：盘面、卡组、Combo、卡片元数据。
- `sandbox.json.assets/`：DIY / 自定义上传的卡图文件。

```json
{
  "version": "2.3.0",
  "title": "未命名沙盘",
  "presetId": "yugioh",
  "board": {},
  "library": [],
  "cards": [],
  "combos": [],
  "activeComboId": null
}
```

`createBundle()` 会：

- 清空普通卡的 `imageUrl`，不在 JSON 中固化远程 URL 或本机路径。
- 把 Data URL 写入 `.assets/`，并在卡片上记录 `customImageRef`。
- `hydrateBundle()` 在打开时把素材还原到 `imageUrl`。

兼容策略：

- `cards` 保存当前盘面；旧 JSON 没有该字段时，会回退到当前展开节点的快照。
- 旧 JSON 中的 Data URL 会原样保留；保存为新版本时会拆到 `.assets/`。
- 浏览器调试模式没有文件系统，仍把 Data URL 内联在 JSON 中。
- `presetId` 为 `yugioh` 或缺失时，`board` 始终使用当前 `YUGIOH_BOARD`，避免旧存档覆盖新的场地布局。
- 旧版本中的 `nodes` / `currentNodeId` 会被转换成一个名为“默认展开”的 Combo。

---

## 12. 实现不变量

这些规则不要轻易破坏：

1. **快照必须深拷贝卡片**  
   使用 `cloneCards()`，避免节点之间共享引用。

2. **切换 Combo 必须加载该 Combo 当前节点盘面**  
   `switchCombo()` 会设置 `cards`。

3. **进入节点会更新当前 Combo 的当前节点**  
   `gotoNode()` 同时更新 `currentNodeId`。

4. **放卡不自动打开区域列表**  
   `placeCard()` 不改 `activeZone`。

5. **右键菜单动作先清手持卡**  
   `CardContextMenu.act()` 必须先 `setHeldCard(null)`。

6. **列表顺序是“最后放上的在最前”**  
   `ZoneGridModal` 必须 reverse。

7. **卡背只用于特定区域和里侧卡**  
   不要给墓地 / 除外加卡背。

8. **卡片状态属于卡片，不属于节点**  
   状态变化后需要通过 `addSnapshot()` 才会进入新快照。

9. **DIY 图片以 Data URL 存在卡片上**  
   不要把上传图片转成外部文件路径。

10. **导入旧 JSON 不能丢节点**  
   `loadFile()` 的兼容逻辑要保留。

11. **清空台面不能删除 `library` 和 Combo**  
   `clearBoard()` 只把卡送回 `homeZone`，并重置状态。

12. **清空所有卡必须同时清空 `library`**  
   否则“清空导入卡组”不完整。

13. **卡图兜底只替换显示 URL，不覆盖用户保存的 `imageUrl`**  
   备用图由 `useCardImage()` 临时解析，不写回卡片数据。

---

## 13. 常见修改路线

### 增加一个卡片字段

需要改：

1. `src/types.ts`：`CardInstance`
2. `src/store/useSandbox.ts`：`makeCard()` 默认值
3. `src/store/useSandbox.ts`：`updateCardInfo()` 类型和更新逻辑
4. `src/components/CardDetailModal.tsx`：编辑输入
5. `src/components/MissingCardsDialog.tsx`：如果 DIY 也要填
6. `src/components/ZoneGridModal.tsx` / `Canvas.tsx`：如果需要显示

快照会自动包含新字段，因为快照保存完整 `CardInstance`。

### 增加一个场地区域

需要改：

1. `src/presets/yugioh.ts`：新增 `Region`
2. 如果需要卡背标记，在 `Canvas.tsx` 的 `BACK_ZONES` 加 ID
3. 如果区域需要特殊渲染，在 `RegionView` 分支处理

### 修改卡片尺寸

需要改：

- `Canvas.tsx`：`CARD_W` / `CARD_H`
- `styles.css`：`.thumb-img` 和 `.thumb-img img`

二者是独立尺寸，不联动。

### 修改右键菜单

需要改：

- `CardContextMenu.tsx`
- 如果需要 App 级状态，`App.tsx` 加 state 和回调
- 新动作调用 `act()`

### 修改 Combo 行为

需要改：

- `src/store/useSandbox.ts`
- `SnapshotPanel.tsx`：侧栏显示
- `ExpansionTreeModal.tsx`：图形操作

### 修改在线查询

需要改：

- `src/presets/yugioh.ts`：`cardNameApi` / `cardImageUrl`
- `src/utils/cardLookup.ts`：解析 API 响应

### 修改保存格式

需要改：

- `src/types.ts`：`SandboxFile`
- `useSandbox.ts`：`toFile()`、`loadFile()`
- 版本号
- 兼容旧格式的迁移逻辑

---

## 14. 手动验收清单

新对话接手后，建议按下面流程验证。

### A. 卡片基础

1. 启动 `npm run dev` 或 `npm start`。
2. 输入卡名，点击三次“文字卡”。
3. 打开卡组列表，确认出现 3 张卡。
4. 右键其中一张，打开详情，修改卡名和效果并保存。
5. 重新打开详情，确认修改保留。

### B. 状态

1. 从卡组拿一张卡放到怪兽区。
2. 右键卡片，切换到守备表示。
3. 确认卡片横放且居中。
4. 右键切回攻击表示。
5. 右键变里侧，确认显示卡背。
6. 右键变表侧。
7. 设置指示物，确认卡面显示数量。
8. 记录快照，保存 JSON，重新打开，确认状态保留。

### C. 叠放

1. 拿起一张卡后点击另一个已有卡的怪兽区卡片，确认手持卡成功叠放到该格子，并显示在新顶层。
2. 右键该卡，确认出现“超量素材…”，点击后打开该格子的卡片列表。
3. 确认列表中最后放上的卡排在最前。
4. 直接拖动卡片列表调整顺序，确认场上显示的顶层卡随之变化。
5. 对只有一张卡的格子右键，也确认能看到“超量素材…”并打开列表。

### D. Combo 与展开树

1. 摆好初始盘面。
2. 新建 Combo，输入名称。
3. 记录快照。
4. 改变盘面，再记录快照。
5. 回到第一个节点。
6. 改变盘面，记录快照，确认产生分支。
7. 打开“展开树”。
8. 单击节点，再点“进入沙盘”，确认加载对应盘面。
9. 从某个节点“新建枝”，确认树中新增节点。
10. 选择某节点并“修剪该节点及后续”，确认后代消失。
11. 保存 JSON，清空，再打开 JSON，确认所有 Combo 恢复。

### E. YDK 与 DIY

1. 导入 `examples/sample.ydk`。
2. 查看是否能查到卡名和效果。
3. 手动构造一个不存在的卡密导入。
4. 确认弹出补全窗口。
5. 填卡名、效果、上传卡图并保存。
6. 右键该卡查看详情，确认信息保留。
7. 导入异画卡密 `46986415`，确认卡名为「黑魔术师」，详情显示卡组卡密 `46986415` 和原版卡密 `46986414`。
8. 打开「卡图设置」，切到本地模式并选择 YGOPro2 根目录，确认卡图能从 `picture/card` 读取，且 `expansions` 中的先行卡资料能被 YDK 导入识别。
9. 给一张 DIY 卡上传卡图，保存沙盘后确认出现同名 `.assets` 目录；复制 JSON 与 `.assets` 到另一处再打开，确认卡图恢复。
10. 导入含 `side` 段的 YDK，确认导入提示包含副卡数量，场上有副卡组区域。
11. 打开主卡组或副卡组，确认同一窗口内分栏显示；拖动一张卡跨区移动，确认卡组和 `homeZone` 都更新。
12. 打开「检索卡片」，搜索「青眼」，确认不会命中只包含“眼”或“龙”等单字的无关卡；再切换到本地 YGOPRO 卡池搜索同一关键词，确认能从 `cards.cdb` 返回结果。

### F. 布局

1. 确认两个额外怪兽区分别在怪兽区2和4上方。
2. 确认它们与主要格子一样大。
3. 确认场上主卡组/副卡组/额外卡组显示卡背。
4. 确认打开卡组/额外卡组列表显示正面卡图。
5. 确认墓地/除外不显示卡背。
6. 确认工具栏、区域、弹窗、展开树均为深蓝紫 / 金色 / 蓝色主题，选中和悬停有明确反馈。
7. 打开一个 JSON，确认主标题下方显示该文件名；另存为新文件名后，确认标题和 JSON 内 `title` 都同步更新。
8. 点击「新建沙盘」，确认卡片、Combo 被清空，标题变为“未命名沙盘”，文件绑定解除。
9. 打开已有 JSON 后从「文件 → 另存沙盘」，确认弹出保存对话框，原文件保留，新文件及其 `.assets` 目录生成成功。
10. 依次打开 `文件 / 编辑 / 展开 / 视图` 菜单，确认菜单能展开、悬停可切换、点击外部或 `Esc` 可关闭。
11. 确认工具区按卡片库、台面操作、快照、展开路线四个面板显示，且颜色区分明确。
12. 缩小窗口宽度，确认工具面板整体换行，按钮不会散乱挤压。

### G. 清空操作

1. 导入一套卡组，放几张卡到场上并修改状态。
2. 点击“清空台面”。
3. 确认所有卡回到卡组/额外卡组。
4. 确认指示物、里侧、守备、效果发动状态全部重置。
5. 确认卡组卡片数量和顺序恢复到刚导入状态。
6. 确认 Combo 和卡片资料仍在。
7. 点击“清空所有卡”。
8. 确认场上、卡组、额外卡组、墓地、除外都为空。
9. 确认 Combo 只剩默认展开。
10. 打开区域列表，确认卡片资料库已清空。

### H. 超框卡/异画卡卡图兜底

1. 构造或导入一张卡片信息能查到、但按卡密图片地址加载失败的卡。
2. 确认卡组列表、场上、详情弹窗不会显示破图。
3. 确认会自动显示同卡普通版本卡图。
4. 如果普通版本也查不到，确认显示卡名占位。

---

## 15. 已知限制与坑

1. **没有云同步或文件夹同步**  
   目前是 JSON 文件加同级 `.assets` 目录，不提供自动云同步。

2. **展开树不能拖拽或缩放**  
   目前是 SVG 自动布局 + 滚动查看。

3. **没有自动化测试**  
   目前只验证 `npm run build`。

4. **bundle 体积较大**  
   构建时有 Vite 500 kB 提示，主要来自 Konva/React 等依赖。

5. **DIY 图片依赖同级素材目录**  
   分享时只复制 JSON 会丢失 DIY 卡图；需要同时复制 `<文件名>.json.assets/` 目录。

6. **卡图兜底依赖外部 API**  
   普通版卡图通过 YGOPRODeck `cardinfo.php` 查询；断网或接口失败时只能显示卡名占位。

7. **`updateCardInfo()` 对 library 的匹配依赖当前 cards**  
   如果目标卡不在当前盘面、只在 `library` 中，编辑可能不会同步到 library。

8. **YDK 导入会替换当前卡组**  
   再次导入不会累加，但历史快照仍保留当时的卡片。

9. **展开树布局假设无环**  
   `layoutTree()` 有 guard，但异常数据可能产生不理想布局。

10. **Windows 安装包未代码签名**  
    首次运行可能触发 SmartScreen 提示，需要用户手动选择继续运行。

11. **备用卡图不写入卡片数据**  
    `useCardImage()` 只在显示层替换 URL，不会覆盖用户保存的 `imageUrl`；每次启动会重新查询并依赖缓存/API。

12. **本地卡池检索依赖 Electron 的 node:sqlite**  
    选择「本地 YGOPRO 卡池」时会读取游戏目录下的 `.cdb` 文件；浏览器调试模式没有该能力，只能使用远程卡池。

---

## 16. 运行与构建

```bash
npm install
npm run dev
```

启动 Electron 开发模式：

```bash
npm start
```

类型检查 + Web 构建：

```bash
npm run build
```

Windows 打包：

```bash
npm ci
npm run dist
```

产物：`release/YGO-Combo-Sandbox-Setup-<version>.exe`。

发布到 GitHub Release：更新版本与 `CHANGELOG.md`，提交后推送 `v<version>` 标签。完整步骤见 `docs/RELEASE.md`。

最近一次验证：`npm run build` 通过，只有 bundle 体积提示。

---

## 17. GitHub Release 发布

完整发布说明见 `docs/RELEASE.md`。简要流程：

1. 更新 `package.json` / `package-lock.json` 的版本。
2. 更新 `CHANGELOG.md`。
3. 本地执行 `npm ci && npm run build`，必要时执行 `npm run dist` 验证安装包。
4. 提交代码。
5. 创建并推送标签：

   ```bash
   git tag v0.1.2
   git push origin v0.1.2
   ```

6. 等待 `.github/workflows/release.yml` 完成。
7. 在 GitHub Release 页面确认 `.exe` 与 `.sha256` 文件。

注意：

- 发布由标签触发，普通 `git push` 不会创建 Release。
- 工作流需要 `contents: write` 权限。
- `release/` 已被 `.gitignore` 忽略，本地安装包不会进入仓库。

---

## 18. 作者备注

这个项目是围绕“游戏王展开路线可视化”逐步长出来的，不是一开始就完整设计好的。因此：

- `types.ts` 和 `useSandbox.ts` 是事实上的核心。
- `Canvas.tsx` 里的很多细节来自用户实际使用反馈，不要轻易简化。
- 右键优先级、卡片居中、固定缩略图、卡背显示规则都是修过问题的地方。
- Combo 树采用“完整快照”而非 diff，是为了可靠恢复；后续如做 diff，需要保留旧格式兼容。
- 如果后续接入真正的状态文件夹，最好把每个 JSON 文件视为一个沙盘，Combo 仍作为文件内部结构。

如果只改 UI，优先动组件和 `styles.css`；如果改数据，先改 `types.ts` 和 `useSandbox.ts`，再补 UI。这样不容易产生保存/恢复不一致。
