# GitHub Pages 发布说明（对外试玩）

> 首次上线：2026-11-29 20:40（lead 操作）· 仓库：https://github.com/2282464537/my-it-shop
> 在线试玩：**https://2282464537.github.io/my-it-shop/**

## 结构

- `master`：源码 + docs + 测试（125 commits，公开）
- `gh-pages`：**只放构建产物**（orphan 分支，dist 内容 + `.nojekyll`）
- GitHub Pages 源：`gh-pages` 分支根目录，build type = legacy

## 根地址行为

- 裸链接 `https://2282464537.github.io/my-it-shop/` 默认进入日循环（开店准备页）。
- `?ui=day` 保持原入口；`?view=hero|gpu|mb|case|stage` 等截图路由仍显示对应视角（不带游戏 UI）。

## 为什么不改 vite.config

`vite.config.ts` 已经是 `base: './'`，所有资源都是相对路径，放在 `/my-it-shop/` 子路径下可直接用；service worker 也是 `register('./sw.js')`，无需改配置。

## 发新版（每次给别人玩之前）

```bash
corepack pnpm test
corepack pnpm build

T=$(mktemp -d)
cp -r dist/. "$T"/
touch "$T"/.nojekyll
git -C "$T" init -q
git -C "$T" checkout -q -b gh-pages
git -C "$T" add -A
git -C "$T" -c user.name=lead -c user.email=dev@local commit -q -m "deploy: GitHub Pages"
git -C "$T" remote add origin https://github.com/2282464537/my-it-shop.git
GIT_TERMINAL_PROMPT=0 git -C "$T" push -f origin gh-pages
```

Pages 会在约 1 分钟内自动重建；打开在线地址按 Ctrl+F5 确认新版（SW 导航已网络优先）。

## 注意

- 仓库是 **public**，源码与 `docs/`（含开发日志与截图）都公开；仓库内没有密钥。以后要放密钥先进 GitHub Secrets，不要提交。
- 本机 Git 凭据存在 Windows Credential Manager（target: `git:https://github.com`），不在仓库里。
- 目前没有加 LICENSE；默认版权保留。要开源协议（MIT 等）需用户拍板后再加。
- GitHub Pages 免费版要求仓库公开；若改私有，Pages 会失效。
