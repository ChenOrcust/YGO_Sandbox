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
7. `package.json`：脚本和待重命名字段。

可以直接把下面这段发给新对话：

```text
请继续这个游戏王卡牌沙盘项目。docs/DEVELOPMENT.md 是作者交接文档，请先完整阅读。
当前项目已经完成：卡片摆放/状态/卡背、卡片效果描述编辑、YDK导入与DIY补全、多Combo展开链、SVG展开树。
当前待办：手动清除旧.git、重新git init、重命名项目为 YGO_Combo_Sandbox / ygo-combo-sandbox / YGO Combo Sandbox。
最新布局：额外怪兽区已拆成两个100×122格子，位于怪兽区2和怪兽区4上方。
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
- JSON 保存 / 打开。
- 最近一次构建：`npm run build` 通过，仅有 bundle 体积提示。

### 最近一次功能变更

把原来的单个“额外怪兽区”大区域改成两个：

- `extraMonster`：额外怪兽区1，`x=340, y=18`
- `extraMonster2`：额外怪兽区2，`x=580, y=18`

二者都与主要格子一样大：`100 × 122`，分别位于怪兽区2和怪兽区4上方。

### 当前待办

1. 用户手动删除旧 `.git`。
2. 重新 `git init -b main`。
3. 重命名项目。
4. 更新项目各处名称。
5. 重新构建。
6. 后续可上传到 GitHub。

---

## 3. 推荐命名

推荐采用：

| 用途 | 名称 |
| --- | --- |
| 文件夹 | `YGO_Combo_Sandbox` |
| npm 包名 | `ygo-combo-sandbox` |
| 应用显示名 | `YGO Combo Sandbox` |
| Electron appId | `com.cardsandbox.ygo` |
| GitHub 仓库名 | `ygo-combo-sandbox` |

当前代码中仍是旧名称，重命名时需要同步修改：

- `package.json`
  - `name`: `card-sandbox`
  - `build.appId`: `com.cardsandbox.app`
  - `build.productName`: `Card Sandbox`
- `index.html`
  - `<title>Card Sandbox</title>`
- `electron/main.cjs`
  - `title: 'Card Sandbox'`
- `docs/DEVELOPMENT.md`
  - 标题、路径、当前状态说明
- `README.md`
  - 面向使用者的名称与介绍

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
│  │  ├─ CounterDialog.tsx           # 指示物设置弹窗
│  │  ├─ ExpansionTreeModal.tsx      # SVG 图形化展开树
│  │  ├─ MissingCardsDialog.tsx      # YDK 先行卡/DIY 卡信息补全
│  │  ├─ NodeMenu.tsx                # 节点右键重命名/备注面板
│  │  ├─ SnapshotPanel.tsx           # 侧栏当前 Combo 节点列表
│  │  ├─ Toolbar.tsx                 # 工具栏：导入、添加卡、快照、Combo 管理、保存/打开
│  │  └─ ZoneGridModal.tsx           # 卡组/墓地/除外/叠放卡列表
│  ├─ presets/
│  │  └─ yugioh.ts            # 游戏王场地布局与查询接口配置
│  ├─ store/
│  │  └─ useSandbox.ts        # Zustand 全局状态与所有业务操作
│  └─ utils/
│     ├─ cardLookup.ts        # 在线卡名/效果查询、普通卡图兜底解析
│     ├─ useCardImage.ts      # 卡图主图失败时切换普通版卡图
│     └─ ydk.ts               # YDK 文件解析
├─ docs/
│  └─ DEVELOPMENT.md         # 作者交接文档（原 README.md）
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

- 同一区域内用 `stackIndex` 表示顺序。
- `cardsInZone()` 按 `stackIndex` 升序排序。
- 场上 slot 只显示最上层卡片。
- `ZoneGridModal` 用 `slice().reverse()`，最后放上的卡排在最前。
- 右键叠放卡时，只有当 `cardsInZone(cards, card.zone).length > 1` 才显示“超量素材…”。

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
| `imageUrl` | 远程 URL 或 Data URL |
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
| `selectCard(id)` | 选中卡，可能同步 `activeZone` |
| `setActiveZone(zone)` | 打开区域列表 |
| `setHeldCard(id)` | 拿起卡 |
| `setCounterMode(on)` | 开关指示物模式 |
| `placeCard(id, zone, stackIndex?)` | 放卡到区域，不自动打开列表 |
| `shiftStack(id, direction)` | 调整叠放顺序 |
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
| `importDeck(text)` | 解析 YDK、在线查询（含原版/异画映射）、加入卡片、返回缺失卡密 |
| `toFile()` | 导出 `SandboxFile` |
| `loadFile(file)` | 导入 JSON，兼容旧单树格式；不进入撤销栈 |
| `setFilePath(path)` | 绑定或解除当前沙盘 JSON 路径 |
| `setSnapshotName(name)` | 更新快照名称草稿 |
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

改动入口：

- 新增全局弹窗时，在这里加 state 和渲染。
- 新增右键菜单回调时，在这里传给对应组件。

### `Toolbar.tsx`

职责：

- 添加文字卡 / 图片卡，支持数量，默认加入卡组。
- 导入 YDK。
- 指示物模式。
- 记录快照。
- Combo 新建、重命名、删除、切换、打开展开树。
- 保存 / 打开沙盘 JSON。
- 清空台面：所有卡回到卡组/额外卡组并恢复初始状态，不删除导入卡组和 Combo。
- 清空所有卡：删除场上卡、导入卡组和卡片资料，并重建默认展开。

改动入口：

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
- 叠放顺序调整。

关键行为：

- `list = cardsInZone(cards, activeZone).slice().reverse()`
- 缩略图固定 `90 × 130`，`object-fit: fill`。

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

### 卡图备用逻辑

涉及文件：

- `src/utils/cardLookup.ts`
- `src/utils/useCardImage.ts`
- `src/components/Canvas.tsx`
- `src/components/ZoneGridModal.tsx`
- `src/components/CardDetailModal.tsx`

流程：

1. YDK 导入时，`lookupCards()` 用 YGOCDB `cardset` 批量查询；响应中的 `id` 是原版卡密，`altart` 是异画 ID。
2. `CardInstance.cardId` 保留 YDK 原卡密；`originalCardId` / `altArtId` 记录映射关系。
3. 优先使用 `card.imageUrl`，通常是 `images.ygoprodeck.com/images/cards/<cardId>.jpg`，因此异画卡仍显示自己的卡图。
4. 图片加载失败时，`useCardImage()` 调用 `findNormalCardImage(card.cardId, card.originalCardId)`。
5. `findNormalCardImage()` 优先按 `originalCardId` 查 YGOPRODeck `cardinfo.php?id=<原版卡密>`，再按英文名查普通版本图片。
6. 备用图结果按 `原版ID|卡组ID` 缓存在模块级 `Map` 中，避免重复请求。
7. 如果备用图也失败，Canvas / 列表 / 详情弹窗显示卡名占位，而不是破图。

这条链路用于超框卡、异画卡等“卡片信息能查到，但按卡密直接取图失败”的情况，同时保留对原版卡的定位能力。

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
- 展开名称可在标题输入框直接修改。
- 点击节点调用 `gotoNode` 回到该节点盘面。
- 右键节点打开 `NodeMenu`，重命名节点和编辑备注。
- 文本编辑不进入撤销栈，避免逐字输入占用历史。

### `electron/main.cjs` / `preload.cjs`

`main.cjs`：

- 创建 BrowserWindow。
- 窗口标题。
- `save-json`：传入 `targetPath` 时直接覆盖该文件；否则打开保存对话框。
- `open-json`：Electron 打开对话框，返回数据和 `filePath`。
- `get-autosave-path`：返回临时存档绝对路径。
- `autosave-json`：静默写入项目目录下的 `.sandbox-autosave.json`。
- `load-autosave`：启动时静默读取临时存档。
- `fetch-url`：代理外部请求，规避浏览器 CORS。

`preload.cjs`：

- 暴露 `window.sandboxAPI`：
  - `saveJson`
  - `openJson`
  - `getAutoSavePath`
  - `autoSaveJson`
  - `loadAutoSave`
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
- 卡名、卡图、效果描述。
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

### JSON 格式

```json
{
  "version": "2.2.0",
  "title": "未命名沙盘",
  "presetId": "yugioh",
  "board": {},
  "library": [],
  "cards": [],
  "combos": [],
  "activeComboId": null
}
```

兼容策略：

- `cards` 保存当前盘面；旧 JSON 没有该字段时，会回退到当前展开节点的快照。
- `presetId` 为 `yugioh` 或缺失时，`board` 始终使用当前 `YUGIOH_BOARD`，避免旧存档覆盖新的场地布局。
- 旧版本中的 `nodes` / `currentNodeId` 会被转换成一个名为“默认展开”的 Combo。
- DIY 上传的卡图是 Data URL，JSON 可能较大。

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
2. 输入卡名，数量填 3，点击“添加文字卡”。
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

1. 放两张卡到同一个怪兽区。
2. 确认场上只显示最上层卡。
3. 右键该卡，确认出现“超量素材…”。
4. 打开列表，确认最后放上的卡排在最前。
5. 用 ↑ / ↓ 调整顺序，确认显示变化。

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

### F. 布局

1. 确认两个额外怪兽区分别在怪兽区2和4上方。
2. 确认它们与主要格子一样大。
3. 确认场上卡组/额外卡组显示卡背。
4. 确认打开卡组/额外卡组列表显示正面卡图。
5. 确认墓地/除外不显示卡背。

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

1. **没有真正的“沙盘状态文件夹”**  
   目前是单文件 JSON 保存/打开，不是文件夹同步。

2. **展开树不能拖拽或缩放**  
   目前是 SVG 自动布局 + 滚动查看。

3. **没有自动化测试**  
   目前只验证 `npm run build`。

4. **bundle 体积较大**  
   构建时有 Vite 500 kB 提示，主要来自 Konva/React 等依赖。

5. **DIY 图片让 JSON 变大**  
   图片以 Data URL 存储，多张高清图会明显增加 JSON 体积。

6. **卡图兜底依赖外部 API**  
   普通版卡图通过 YGOPRODeck `cardinfo.php` 查询；断网或接口失败时只能显示卡名占位。

7. **`updateCardInfo()` 对 library 的匹配依赖当前 cards**  
   如果目标卡不在当前盘面、只在 `library` 中，编辑可能不会同步到 library。

8. **YDK 导入是追加，不是替换**  
   多次导入会继续往现有卡组里加卡。

9. **展开树布局假设无环**  
   `layoutTree()` 有 guard，但异常数据可能产生不理想布局。

10. **旧 `.git` 尚未清除**  
    自动删除被环境安全机制拦截，需要用户手动删除。

11. **备用卡图不写入卡片数据**  
    `useCardImage()` 只在显示层替换 URL，不会覆盖用户保存的 `imageUrl`；每次启动会重新查询并依赖缓存/API。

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
npm run dist
```

最近一次验证：`npm run build` 通过，只有 bundle 体积提示。

---

## 17. 手动清除 Git 并重新初始化

关闭 VS Code 后，在 Windows CMD 执行：

```cmd
cd /d "e:\Projects\YGO_notes"
rmdir /s /q ".git"
git init -b main
git status
git remote -v
```

如果 `git init -b main` 不支持：

```cmd
git init
git symbolic-ref HEAD refs/heads/main
```

首次上传 GitHub：

```cmd
git remote add origin https://github.com/你的用户名/仓库名.git
git add .
git commit -m "Initial commit"
git push -u origin main
```

注意：

- 删除 `.git` 不删除项目文件。
- 重命名文件夹后，`.git` 会跟着走。
- 不要在旧 remote 上推送，先确认 `git remote -v` 为空或指向新仓库。

---

## 18. 重命名执行顺序

建议顺序：

1. 用户手动删除 `.git`。
2. 用户或助手执行 `git init -b main`。
3. 关闭 IDE。
4. 重命名文件夹：
   ```text
   e:/Projects/YGO_notes
   → e:/Projects/YGO_Combo_Sandbox
   ```
5. 修改 `package.json`：
   - `name`: `ygo-combo-sandbox`
   - `build.appId`: `com.cardsandbox.ygo`
   - `build.productName`: `YGO Combo Sandbox`
6. 修改 `index.html`：
   - `<title>YGO Combo Sandbox</title>`
7. 修改 `electron/main.cjs`：
   - `title: 'YGO Combo Sandbox'`
8. 更新本 README 的路径和状态。
9. 执行：
   ```bash
   npm run build
   ```
10. 确认无误后再添加 GitHub remote 并推送。

---

## 19. 作者备注

这个项目是围绕“游戏王展开路线可视化”逐步长出来的，不是一开始就完整设计好的。因此：

- `types.ts` 和 `useSandbox.ts` 是事实上的核心。
- `Canvas.tsx` 里的很多细节来自用户实际使用反馈，不要轻易简化。
- 右键优先级、卡片居中、固定缩略图、卡背显示规则都是修过问题的地方。
- Combo 树采用“完整快照”而非 diff，是为了可靠恢复；后续如做 diff，需要保留旧格式兼容。
- 如果后续接入真正的状态文件夹，最好把每个 JSON 文件视为一个沙盘，Combo 仍作为文件内部结构。

如果只改 UI，优先动组件和 `styles.css`；如果改数据，先改 `types.ts` 和 `useSandbox.ts`，再补 UI。这样不容易产生保存/恢复不一致。
