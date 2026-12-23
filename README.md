# YGO Combo Sandbox

[![Build](https://github.com/ChenOrcust/YGO_Sandbox/actions/workflows/ci.yml/badge.svg)](https://github.com/ChenOrcust/YGO_Sandbox/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ChenOrcust/YGO_Sandbox)](https://github.com/ChenOrcust/YGO_Sandbox/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/ChenOrcust/YGO_Sandbox/total)](https://github.com/ChenOrcust/YGO_Sandbox/releases)
[![License: MIT](https://img.shields.io/badge/code%20license-MIT-blue.svg)](LICENSE)

**[English](README_EN.md)** · **[下载安装](https://github.com/ChenOrcust/YGO_Sandbox/releases/latest)** · [使用文档](#使用流程) · [交流讨论](https://github.com/ChenOrcust/YGO_Sandbox/discussions) · [问题反馈](https://github.com/ChenOrcust/YGO_Sandbox/issues)

一个本地运行的游戏王 Combo 推演沙盘：导入 YDK、自由摆卡，记录每一步盘面，并用展开树比较不同路线。它专注于手动练习和复盘，让你保存思路并随时回到分支；不提供自动规则判定或在线对战。

![软件截图：黑铁主题下的场地和展开路线](docs/screenshot.png)

## 下载安装包

Windows x64 用户可以直接从 [GitHub Releases](https://github.com/ChenOrcust/YGO_Sandbox/releases) 下载 `YGO-Combo-Sandbox-Setup-<版本>.exe` 安装包。安装包已内置 Electron 运行时和前端依赖，用户电脑不需要安装 Node.js/npm 或其他运行环境。首次运行如果弹出 Windows SmartScreen 提示，请选择“更多信息”后继续运行；当前安装包尚未进行代码签名。

也可以按下面的说明从源码运行或自行打包。

## 主要特点

- **场地推演**：提供怪兽区、魔陷区、额外怪兽区、场地魔法、手牌、主卡组、副卡组、额外卡组、墓地与除外区。
- **卡片操作**：点击卡片拿起，点击目标区域放下；右键卡片可切换攻守/表里、设置指示物、查看或编辑资料。
- **卡组导入**：支持 `.ydk` 文件的主卡组、额外卡组与 `side` 副卡组，再次导入会默认替换当前卡组。桌面版会自动查询卡名、卡图和效果文本；异画/超框卡会保留卡组中的卡密，并自动定位对应原版卡；YGOPro2 `expansions` 目录中的先行卡资料和卡图也能自动读取，查不到的 DIY 卡可以手动补全。
- **卡片检索**：默认从完整中文卡池（百鸽 YGOCDB）检索卡名、效果文本或卡密，关键词按完整短语匹配，不再命中只包含单个字的卡；也可切换英文卡池（YGOPRODeck）或本地 YGOPRO 卡池（`cards.cdb`，含 `expansions`）。检索结果可多选后批量加入，也可右键单张直接加入主卡组或副卡组。
- **区域列表**：点击主卡组、副卡组、墓地等区域可分别查看卡片，右键快捷移动，主卡组支持复制卡片。
- **自适应场地**：场地随窗口大小等比缩放，保持区域和卡片比例不变。
- **卡图来源可选**：可使用远程图库，也可指定 YGOPro / YGOPro2 目录直接读取本地卡图；目录设置只保存在本机。
- **快照与展开树**：记录快照保存当前盘面；点击历史节点回到该盘面；从节点继续摆卡即可派生新分支。
- **多路线管理**：可新建、重命名、删除展开，也可在展开树中修剪节点及后续分支。
- **本地存档**：支持新建、打开、保存与另存 JSON；运行中会自动保存临时存档，下次打开自动恢复。打开或另存 JSON 后，工具栏中的沙盘标题会自动跟随文件名。
- **自由练习**：支持洗牌、抽卡、恢复排序、衍生物、指示物和自定义图标标记。
- **界面风格**：提供黑铁、羊皮纸和 Kenney 科幻主题，支持自定义场地背景。
- **菜单与工具面板**：顶部“文件 / 编辑 / 展开 / 视图”菜单集中管理各类操作；下方工具区按卡片库、台面操作、快照、展开路线分组并用颜色区分，窗口缩小时会自动换行。

## 快速开始

### 桌面版（推荐）

先安装 Node.js 与 npm，然后在项目目录执行：

```bash
npm install
npm start
```

`npm start` 会同时启动本地网页服务和 Electron 窗口。启动后即可导入卡组或添加卡片。

运行自动测试与构建检查：

```bash
npm test
npm run build
```

生成 Windows 安装包：

```bash
npm ci
npm run dist
```

产物位于 `release/` 目录，文件名为 `YGO-Combo-Sandbox-Setup-<版本>.exe`。

### 仅浏览器调试

```bash
npm install
npm run dev
```

然后打开 `http://127.0.0.1:5173`。

> 浏览器调试模式下不会启用在线卡名查询，自动保存改用浏览器本地存储。导入 YDK 建议使用桌面版。

## 使用流程

### 1. 准备卡片

- 在「文件」菜单中选择「导入 YDK 文件」或「粘贴 YDK 文本」。导入会替换当前卡组并重置展开；存在未保存的沙盘内容时会提示先保存。
- 在「视图 → 界面与卡图设置」中选择远程图库或本地 YGOPro / YGOPro2 目录，也可以更换场地风格。
- 在「卡片库」点击「自定义」，输入卡名和效果并按需上传卡图，保存后加入主卡组。
- 点击「检索卡片」默认从完整中文卡池按卡名、效果文本或卡密搜索，也可切换英文卡池或本地 YGOPRO 卡池；搜索结果可多选后加入主卡组/副卡组，也可右键单张结果直接加入。弹窗会保持打开，方便连续加入多张。
- 如果某张卡只显示卡密，右键该卡 →「查看描述…」，手动填写卡名、效果文本或替换卡图。

### 2. 摆卡与调整状态

- 左键点击场上卡片：拿起该卡。
- 左键点击目标区域或该区域内已有的卡：把拿起的卡放到该区域；放到已有卡的格子时会叠在最上层。
- 未拿卡时左键点击区域：打开该区域的卡片列表。
- 同一格子里后放上的卡会显示在最上层；右键该卡选择「超量素材…」可打开这个格子的卡片列表。
- 在卡片列表中可以直接拖动卡片调整叠放顺序，不需要编号或上下按钮。
- 右键场上卡片：可切换攻击/守备、表侧/里侧，设置指示物，或删除该卡。
- 右键卡片可选择目标区域；场上卡片还可设置指示物或添加自定义标记。拿起卡片后右键可取消。
- 顶部「卡组操作」提供洗牌、抽卡和恢复排序；恢复排序不会把其他区域的卡收回。

主卡组和额外卡组在场上显示卡背；各区域分别打开列表，列表中的卡片显示正面。

### 3. 记录展开

1. 摆好某一步后，在「快照名称」中输入名称，点击「记录快照」。
2. 右侧节点会平铺列出；点击节点回到该步盘面。
3. 右键节点可重命名或添加备注；展开名称可在「展开路线」面板或右侧标题处输入。按 `Enter` 或点击「重命名」会修改当前展开；输入名称后直接点击「新建」则会用这个名字创建新展开。
4. 从历史节点继续摆卡并再次记录，会自动产生新分支。
5. 点击「展开路线」面板中的「展开树」可查看整棵树、切换展开、进入节点、新建分支或修剪节点；右键节点也能重命名和编辑备注，下方放大后的快照预览区可直接修改备注。
   也可以在右侧面板点击「剪枝当前节点及后续」，无需打开展开树。
6. 在展开树中选择节点，勾选需要显示的场上、手牌、墓地和除外区，再导出为 PNG 长图或 PDF。导出包含从起点到所选节点的路径；PDF 每个快照一页。

「新建展开」会以当前盘面作为新路线的起点。「删除展开」会删除该路线并把当前卡片送回原区域，不会删除卡组资料；如需彻底清空卡片资料，请使用「清空所有卡」。

### 4. 保存、撤销与恢复

- **新建沙盘**：清空当前沙盘、解除已绑定的 JSON 文件，标题恢复为“未命名沙盘”；已保存的 JSON 文件不会被删除。
- `Ctrl+S`：保存当前沙盘。若沙盘来自某个 JSON 文件，会直接覆盖该文件；首次从临时沙盘保存时才会选择保存位置。保存后工具栏标题会更新为实际 JSON 文件名，并同步写回 JSON 的 `title` 字段。
- **另存沙盘**：无论当前是否已绑定文件，都会选择新的保存位置；原 JSON 文件和它的 `.assets` 目录保持不变，新文件会复制 DIY 卡图素材。
- `Ctrl+Shift+S`：记录当前快照。
- `Ctrl+Z`：撤销上一步操作。输入框内的 `Ctrl+Z` 仍用于撤销文字输入。
- 桌面版会自动保存沙盘并在下次启动时恢复；开发模式保存在项目目录，安装版保存在应用的用户数据目录。
- 浏览器调试模式使用浏览器本地存储做自动保存。
- 顶部「文件」菜单中的「新建沙盘」「保存沙盘」「另存沙盘」「打开沙盘」可以完成对应的文件操作。

导出的 JSON 会包含当前盘面、卡组资料、所有展开和展开树。普通卡的卡图不再写入 URL，打开时会按本机卡图设置重新读取；DIY / 自定义上传的卡图会保存在 JSON 同名的 `.assets` 素材目录中。分享沙盘时请同时复制 JSON 文件和它的 `.assets` 目录，这样在另一台电脑上也能无损恢复。

## 常见问题

**YDK 导入后卡名显示为数字？**
桌面版会在线查询卡名；如果网络不可用，或是在浏览器调试模式下导入，可以右键卡片手动补全。

**卡图没有显示？**
先在「卡图设置」里确认来源是本地还是远程。本地模式要指向正确的 YGOPro / YGOPro2 目录；如果是本地缺失的卡或自行制作的 DIY 卡，右键卡片 →「查看描述…」→「替换卡图」上传图片即可。

**切换展开或进入节点后卡不见了？**
每个节点保存的是当时的完整盘面。进入旧节点会恢复旧盘面；如需把卡收回卡组，点击「清空台面」。

**自动存档文件在哪里？**
开发模式位于项目根目录的 `.sandbox-autosave.json`；安装版位于 Electron 的用户数据目录。

## 发行文件

- `package.json`：应用名称、版本、electron-builder 与 Windows NSIS 配置。
- `.github/workflows/release.yml`：推送 `v*` 标签后自动构建并上传到 GitHub Release。
- `CHANGELOG.md`：版本发布说明，同时作为 GitHub Release 正文。
- `docs/RELEASE.md`：版本发布、校验与故障排查说明。
- `release/`：本地打包产物目录，已加入 `.gitignore`，不会提交到仓库。

发布新版本时更新版本号和 `CHANGELOG.md`，提交后推送对应标签即可触发自动发布。

## 开发者

如需了解项目结构、数据模型、IPC 协议和手动验收清单，请阅读 [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)。

## 第三方素材

项目代码采用 [MIT License](LICENSE)。以下第三方素材分别采用其列出的许可；游戏王相关名称与素材不属于本项目的 MIT 授权范围。

- **UI Pack 2.0**：由 [Kenney](https://kenney.nl/assets/ui-pack) 制作，采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)；使用了按钮、部分标记及字体。[许可文件](public/licenses/kenney-ui-pack.txt)
- **UI Pack: Sci-Fi 2.0**：由 [Kenney](https://kenney.nl/assets/ui-pack-sci-fi) 制作，采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)，用于科幻主题。[许可文件](public/licenses/kenney-ui-pack-scifi.txt)
- **Fantasy UI Kit**：由 [vinish.dev](https://vinish.dev/free-2d-game-assets/fantasy-ui) 制作，采用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。面板和按钮经过九宫格缩放，面板边框用于深色背景。[素材署名](public/licenses/vinish-fantasy-ui.txt)
- **Dark Fantasy UI & HUD Kit**：由 [AnnoMotion](https://annomotion.studio/packs/dark-fantasy-ui-hud-kit) 制作，采用 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)。从原始 PSD 合成图中裁切面板与按钮并进行九宫格缩放。[许可文件](public/licenses/annomotion-dark-fantasy.txt)
- **游戏图标**：火焰、水流、旋风、岩石、光芒、月影和闪电图标由 [Lorc](https://game-icons.net/) 制作，采用 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)。项目移除了原图的黑色背景，并加入彩色圆形底徽。[素材署名](public/licenses/game-icons-attribution.txt) · [许可文件](public/licenses/game-icons-cc-by-3.0.txt)

上述授权仅适用于列出的第三方素材，不代表游戏王名称、卡图或其他内容获得授权。
