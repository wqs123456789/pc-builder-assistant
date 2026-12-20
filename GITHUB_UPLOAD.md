# GitHub 上传与 Pages 部署指引（新手版）

这份文档手把手带你把项目传到 GitHub，并变成一个可以用网址访问的网站。全程只需要复制粘贴命令。

---

## 第 0 步：准备

- 本机已安装 Git（本环境已安装，版本 2.55）
- 有一个 GitHub 账号（没有的话去 <https://github.com> 注册，免费）
- 项目文件夹：`pc-builder-assistant`

> 说明：本环境未安装 `gh` 命令行工具，但用下面的“网页建仓库 + 命令行推送”方式完全够用，不需要 `gh`。

---

## 第 1 步：在 GitHub 网页上创建仓库

1. 打开 <https://github.com>，登录
2. 点右上角 **`+`** → **New repository**
3. 填写：
   - **Repository name**：`pc-builder-assistant`（或你喜欢的名字，记住它）
   - **Description**（可选）：`组装电脑选购助手 - 低代码开发实践结课作品`
   - 勾选 **Public**（公开，GitHub Pages 免费版需要公开仓库）
   - **不要**勾选 “Add a README file / .gitignore / license”（我们本地已经有了，避免冲突）
4. 点 **Create repository**
5. 创建后会看到一段带 `git remote add origin ...` 的提示页面，先留着，下一步要用

---

## 第 2 步：配置 Git 身份（首次使用才需要）

打开终端（Windows 用 Git Bash 或 PowerShell），执行（把引号里的内容换成你自己的）：

```bash
git config --global user.name "你的GitHub用户名"
git config --global user.email "你的GitHub注册邮箱"
```

---

## 第 2.5 步：配置凭证管理器（已帮你配置好）

本机已启用 Git Credential Manager，它会调用浏览器完成 GitHub 登录并记住凭据：

```bash
git config --global credential.helper manager
```

以后第一次推送时会自动弹出 GitHub 登录窗口（你已在浏览器登录，通常点确认即可），成功后凭据会被保存，以后推送不用再登录。

> 如果你更习惯手动方式，也可以改用 `git config --global credential.helper wincred`（Windows 凭据管理器），推送时用户名填 GitHub 用户名、密码填 Personal Access Token（生成方法见第 5 步）。

---

## 第 3 步：进入项目目录并初始化仓库

```bash
cd "C:\Users\93230\WorkBuddy\2026-12-20-17-04-51\output\pc-builder-assistant"
git init
```

---

## 第 4 步：添加文件并首次提交

```bash
git add .
git commit -m "Initial commit: PC builder price assistant"
```

如果提示 `git add` 忽略了一些文件，属正常现象（`.gitignore` 里配置的）。

---

## 第 5 步：连接远程仓库并推送

把下面地址里的 `你的用户名` 换成你自己的 GitHub 用户名，然后执行：

```bash
git branch -M main
git remote add origin https://github.com/你的用户名/pc-builder-assistant.git
git push -u origin main
```

执行 `git push` 时：

- 已配置凭证管理器（第 2.5 步）：会自动弹出 GitHub 登录窗口，用你已登录的账号确认即可，之后不再询问。
- 若改用手动输入：用户名填 GitHub 用户名，密码**不是 GitHub 登录密码**，而是 Personal Access Token（个人访问令牌）。

### 如何生成 Personal Access Token（PAT）

1. GitHub 右上角头像 → **Settings** → 左侧最下 **Developer settings**
2. **Personal access tokens** → **Tokens (classic)** → **Generate new token (classic)**
3. Note 填 `git-push`，Expiration 选 `90 days`
4. 勾选 **`repo`**（仓库权限，勾了它下面子项会自动勾上）
5. 点 **Generate token**，**立刻复制**生成的字符串（只显示一次）
6. 回到终端，把它当作密码粘贴进去

> 推送成功后，刷新 GitHub 仓库页面，就能看到项目文件了。

---

## 第 6 步：开启 GitHub Pages（变成网站）

1. 在 GitHub 仓库页面，点上方 **Settings**
2. 左侧找到 **Pages**
3. **Build and deployment** 区域：
   - **Source** 选择 **Deploy from a branch**
   - **Branch** 选择 `main`，目录选 **/(root)**
   - 点 **Save**
4. 等 30 秒～2 分钟，页面顶部会出现你的网站地址，形如：

```
https://你的用户名.github.io/pc-builder-assistant/
```

打开它，就能看到和本地一样的应用了。把这个链接写进结课报告的“访问地址”一栏即可。

---

## 常用后续命令

```bash
# 修改文件后重新提交并推送
git add .
git commit -m "更新说明：修复XX问题"
git push

# 查看当前状态
git status

# 查看远程仓库地址
git remote -v
```

---

## 常见问题

| 问题 | 解决 |
| --- | --- |
| `git push` 提示 Authentication failed | 密码要用 Personal Access Token，不是登录密码 |
| 仓库是 Private，Pages 打不开 | 把仓库改成 Public（Settings → General → 最下方 Change visibility） |
| Pages 页面 404 | 确认分支和目录是 `main` / `root`，并等待部署完成 |
| 页面样式错乱 | 确认 `css/`、`js/` 文件夹都上传了，且链接是相对路径 |
| 中文文件名乱码 | 建议保持英文目录名，本项目目录已是英文 |

---

## 附：本环境的实际状态

- Git：已安装（2.55.0.windows.3）
- `gh` 命令行：未安装（不影响，按上文网页建仓库 + 命令行推送即可）
- 凭证管理器：已配置 `credential.helper = manager`（Git Credential Manager 2.9）
- 本地仓库：已初始化，已有两次提交（`Initial commit` 与本次功能更新）
- 本地预览：<http://localhost:8899/>（由本地服务器提供，仅用于你查看效果）
