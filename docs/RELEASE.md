# 发行说明

本文说明如何构建 Windows 安装包并发布到 GitHub Release。  
仓库地址：`https://github.com/ChenOrcust/YGO_Sandbox`

## 发布方式

发布由 GitHub Actions 自动完成。推送 `v*` 标签后，工作流会：

1. 检出仓库并安装依赖。
2. 执行 `npm run build`。
3. 使用 electron-builder 生成 Windows x64 NSIS 安装包。
4. 为安装包生成 `.sha256` 校验文件。
5. 创建或更新同名 GitHub Release，并上传安装包与校验文件。

工作流文件：`.github/workflows/release.yml`。

## 发布前检查

1. 更新 `package.json` 与 `package-lock.json` 中的 `version`。
2. 更新 `CHANGELOG.md`，把本次内容放到对应版本标题下。
3. 本地执行：

   ```bash
   npm ci
   npm run build
   ```

4. 建议本地打包一次确认安装包可运行：

   ```bash
   npm run dist
   ```

   产物位于 `release/`，默认文件名为 `YGO-Combo-Sandbox-Setup-<version>.exe`。

5. 确认仓库 Actions 已启用，且当前账号有 `contents: write` 权限。

## 发布步骤

在仓库根目录执行：

```bash
git add .
git commit -m "Release v0.2.1"
git tag v0.2.1
git push origin main
git push origin v0.2.1
```

推送标签后，打开：

`https://github.com/ChenOrcust/YGO_Sandbox/actions`

等待 `Release Windows Installer` 工作流完成。完成后在 Release 页面确认：

`https://github.com/ChenOrcust/YGO_Sandbox/releases`

应包含：

- `YGO-Combo-Sandbox-Setup-<version>.exe`
- `YGO-Combo-Sandbox-Setup-<version>.exe.sha256`

## 本地打包

不发布到 GitHub，仅在本地生成安装包：

```bash
npm ci
npm run dist
```

安装包位于 `release/`。`release/` 已加入 `.gitignore`，不会被提交到仓库。

## 校验安装包

Windows PowerShell：

```powershell
Get-FileHash .\YGO-Combo-Sandbox-Setup-0.2.1.exe -Algorithm SHA256
```

把输出与 Release 中 `.sha256` 文件记录的哈希值对比，一致即说明文件未被篡改。

## 常见问题

**推送标签后没有 Release？**  
检查 Actions 是否失败、仓库是否启用了 Actions，以及 Settings → Actions → General → Workflow permissions 是否允许读写权限。

**`npm ci` 失败？**  
通常是 `package.json` 与 `package-lock.json` 的版本或依赖不一致。先执行 `npm install` 同步 lockfile，再重新提交。

**标签已经存在？**  
删除本地与远端标签后重新推送，或改用新版本号：

```bash
git tag -d v0.2.1
git push origin :refs/tags/v0.2.1
```

**本地打包卡在下载 Electron / electron-builder 二进制？**  
可同时设置两个镜像后重试：

```powershell
$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR='https://npmmirror.com/mirrors/electron-builder-binaries/'
npm run dist
```

GitHub Actions 工作流已经在 `.github/workflows/release.yml` 中配置了这两个镜像。

**安装包被 Windows Defender 拦截？**  
Electron 应用未做代码签名时可能出现 SmartScreen 提示。可选择“更多信息”后继续运行。后续如需消除提示，需要购买代码签名证书并在工作流中配置签名。

## 当前限制

- 仅构建 Windows x64 安装包。
- 未配置代码签名。
- macOS / Linux 版本未配置。
