# 顾问会话日志（Director Log）

> 每任"项目总监/顾问"会话的核实结论与判断都写在这里，不要只留在对话里。
> 上一任总监的记忆在 `docs/director-playbook.md`（为什么这么做）、`docs/status.md`（做到哪了）。

---

## 2026-11-28 08:31 · 新任总监接手：基线核实

**读过的记忆**：consultant-brief / director-playbook / status / next-shift-plan / handover / balance（六份全读）

**git 状态**
- 当前分支 `master`，HEAD `a8bff0e`（docs: consultant brief + morning verification）
- 工作树干净；`night/2026-11-28` 已 `--no-ff` 并入（merge commit `f720021`）

**基线实跑（本机，非 shim）**

| 项 | 结果 |
|---|---|
| `corepack pnpm test` | **233 passed / 36 files**，2.11s ✅ 与 brief 一致 |
| `corepack pnpm build` | `tsc --noEmit` + `vite build` 通过 ✅ |
| 产物 | JS 1,310.89 kB / **gzip 383.09 kB**；CSS 47.31 kB / gzip 8.80 kB ✅ 与 brief 一致 |

**环境结论（重要，纠正 handover 第 3 节）**
- 本会话初始为 workspace-write，`vitest` / `vite build` 同样报 `spawn EPERM`（沙箱禁止 node 派生子进程）。
- 用户把会话切到 danger-full-access 后，**两条命令都能在本机真跑**。
- 所以"本机根本跑不了构建"是**沙箱档位问题，不是机器问题**：干活会话用 danger-full-access 即可，不需要再依赖 `.night-verify/` 的 tsc+shim 绕行。那条绕行方案保留作为无权限环境的后备。

**发现的第 1 个偏差：`docs/balance.md` 第 4 节的曲线表已经过期**

实测（20 种子，测试自己 console.table 打印的当天数据）与 balance.md 记载：

| 天 | 利润中位（文档） | 利润中位（实测） | 营收中位（文档→实测） |
|---|---|---|---|
| 6 | 874 | **376** | 16055 → 12934 |
| 8 | −11 | **−219** | 8557 → 8135 |
| 9 | −269 | **−300** | 8307 → 7943 |

- 第 3–5 天中位均值 **¥1596.7**，第 6–10 天 **¥172**，降幅 **89%**（文档写的是 ¥1596 → ¥444 / 72%）。
- `difficultyCurve.test.ts` 只断言**比例**（降幅 ≥30%、固定成本跳升 ≥400、固定占比抬升 ≥10%），所以数字漂了测试也不报警。
- 疑似原因：`eb4e4eb`（议价随机数改由调用方注入，`sim/quote.ts` 的 `roll` 变必填）改变了 sim10 里的随机流。**待确认**，但结论不变：文档数字要按实跑重写，别拿旧表对外说话。
- 设计含义：第 8–9 天**中位数是亏的**。配上库存/员工/回收这三套可花钱系统后实际体验会更宽松一些，但"典型玩家在第 8–9 天可能连续亏两天"这件事要在 P2 数值批次里正面回答。

**我现在的三个不确定（下一批任务前需要先解决）**
1. **集显实测**：本机只有 RTX 3060，"集显 ≥55fps" 这条承诺我无法在本机兑现。要么用户找一台集显机器跑一次 `docs/art-direction.md` 第 9 节的规程，要么明确接受"自适应降档兜底 + 未实测"为现状。**推荐后者先记账，等有机器再测**（不阻塞开发）。
2. **数值松紧**：`sim10` 基线仍不含库存/员工/回收，所以"实际玩比表更宽松"只是定性判断。要动 `RENT_BUMP` 必须先拿到 `simulateWithSystems` 的"有系统 vs 无系统"中位利润差，否则就是拍数字。
3. **好不好玩**：仓库能告诉我"能跑、数值自洽"，不能告诉我"第 6–10 天是爽还是憋屈"。这条只能靠用户实玩一局给感受，或者靠我按 P3 把信息展示补齐后再说。

---

## 2026-11-28 08:55 · 用户拍板 + 试玩服务 + 第 1 批任务书

**用户五条答复 → 已登记到 `docs/decisions.md`（D1–D5）**

**试玩服务（决策 D3）**
- 用 master 构建产物在 `http://127.0.0.1:5178/` 起了 `vite preview`（后台 job `bash-eaaed49b53d9473d`）。
- 试玩入口：`/?ui=day&tutorial=1`（完整日循环 + 强制首日引导）。
- 服务随本会话存活；用户自己重开：`cd it-shop && corepack pnpm build && corepack pnpm preview --port 5178`。
- 本机没有可用的无头浏览器，**3D 是否正常渲染我无法自证**，只能靠用户反馈（黑屏/转圈要立刻说）。

**下发**：`docs/task-batch-1.md`（T1 文档收口 / T2 有系统数值对比 / T3 知识卡+知识本 / T4 试玩交付 / T5 收口），含逐条验收标准。
- 本批**不含**任何平衡数值改动（决策 D2），也**不含**集显实测（决策 D1）。
---

## 2026-11-28 09:05 · 用户试玩反馈：面板挡住主画面（新增 T0）

- 用户按建议打开 `/?ui=day&tutorial=1`，3D 场景**正常渲染（144 fps）**，首日引导停在 5/9 —— 渲染层没问题。
- 但右侧两块面板叠死：`Hud .parts`（画风基准/可辨识特征清单，356px，`z-index:10`，开发面板）压在 `PhoneRepairScreen .panel`（470px，`z-index:5`）上面，维修面板右侧连「开始拆机」一起被切掉，**无法操作**。
- 结论：这不是"玩家不会用"，是**布局+分层 bug**：① 开发面板没做 debug 门控 ② 两个面板都贴右边 ③ 470px 缺 `max-width` 兜底。
- 已作为 **T0（最优先）**写入 `docs/task-batch-1.md`，含四档宽度截图验收 + 纯函数显隐用例 + playbook 坑表补一条。
- 任务书文件已更新，用户**不需要重贴提示词**（那段指令是让干活会话去读文件）。
---

## 2026-11-28 09:12 · 用户第 2 天卡死 + 拖拽装配诉求

**卡死现象**：第 2 天 12:00，唯一一单「送方案·小林同学」预算 ¥4100，`planOptions` 无解 → 「这单接不了」灰；点「拒单」回到同一顾客，永远走不完。

**病因（已核源码）**
- `dayLoop.ts` `REJECT_ORDER`（~216 行）只写 `current: undefined; phase: 'CustomerQueue'`，**没有从 `queue`/`queueOrders` 移除顾客**（对比 `DELIVER` ~266 行有 filter 移除）→ 同一单可无限拒，软锁。
- 第 2 天（README 口径的「教学期」）就生成出 ¥4100 无解整机单，与「前两天天教学期」定位冲突。
- 已写成 **T0-B** 进 `docs/task-batch-1.md`：拒单移除 + 拒单有成本 + 留一条永远能走完的路 + 防软锁不变量 + 20 种子教学期可行单断言。

**用户的装配手感诉求（记下来，不现在做）**：要鼠标拖拽自由拆装、拆下的零件放桌上，而不是点按钮拆一个件。→ 决策 D6 + 草案 `docs/design-drag-assembly.md`；前置条件是 T0/T0-B 修完、日循环能稳定玩到第 10 天。

**给用户的自救路径**：顾客队列上角有「提前打烊（N 位客人明天再来）」；实在卡死就「设置 → 重置存档」重开。
---

## 2026-11-28 10:30 · 第 1 批复核：7/7 通过（独立复跑）

**环境**：`master` HEAD `98be51e`（merge --no-ff），工作树干净；`night/` 与 `day/` 两个分支都还在。

| 项 | 干活的汇报 | 我的复核 |
|---|---|---|
| 测试 | 247 / 38 文件 | ✅ 自己跑：247 passed (38 files) |
| 构建 | JS 384.50 kB gzip | ✅ 自己跑：`index-MfX2x6KY.js` 384.50 kB gzip，CSS 9.34 kB gzip |
| T0 遮挡 | 已修 | ✅ `hudVisibility.ts` + `App.tsx` 传 debug；看图 `layout-1600.png`：画风基准消失、维修面板「开始拆机」完整可见 |
| T0-B 软锁 | 已修 | ✅ 读 `dayLoop.ts`：REJECT_ORDER 同步 filter queue/queueOrders + 30 分钟 + 队列空进日报；`softlock-fixed.png` 是第 2 天打烊日报、队列 0 |
| T1 文档 | 4 处 | ✅ balance §4 已是 89.2%；status 顶部写 247 |
| T2 数值 | A 7009 / B 5044 / −28% | ✅ 报告数字与逐日表自洽 |
| T3 知识本 | 存档 v3 | ✅ `DAY_STATE_VERSION = 3`，`readCards` 有 v2→v3 兜底 |
| T4 试玩 | play 脚本 + 5 图 | ✅ `scripts/play.mjs` 有 SPA 兜底与路径穿越防护；12 张 PNG 都在 |

**两个小瑕疵（不影响验收，但要记）**
1. 截图里的 FPS 角标是 1 / 10 FPS —— 无头浏览器截图导致，**不能拿这些图当性能证据**；性能仍只有 RTX 3060 的真实数字。
2. `softlock-fixed.png` 同时暴露体验风险：**第 2 天可能出现 0 单成交**（营收 ¥0 但房租照付）。软锁修了，但「教学期一单都接不到」本身不好玩，下一批要盯。

**最重要的判断（不是验收项，是设计问题）**
- T2 的「有系统比无系统低 28%」**不能**用「差值 ≤40% 所以不调参」结案。逐日表显示有系统的场景**接单数更少**（21 → 15 单）：玩家花钱雇人、囤货、收二手，结果更穷、更没得做。
- 根因：员工只缩短工时（60→40 分钟），而一天 720 分钟、只接 2–3 单，**时间根本不是瓶颈**，工资纯亏；库存采购占现金、加急 +12%、替代上限 135%，换来的是更穷；回收一周占 1–2k、10 天赚几百。
- 结论：三套系统目前是**负收益的装饰品**，与体验支柱 2（经营决策）冲突 → 已下发 **`docs/task-batch-2.md`**（T6 ROI 表 → T7 每个系统单独买都要净赚 → T8 PWA 更新提示）。

**试玩服务**：`127.0.0.1:5178` 不需要重启 —— curl 已返回新构建 `index-MfX2x6KY.js`（`vite preview` 每次请求读磁盘）。用户刷新即可看到新版。
---

## 2026-11-28 13:57 · 第 2 批复核：通过，但查出账期的两个洞

**基线（我跑的）**：`master` `33e1462`、树干净；**256 passed / 41 files**；build **385.61 kB gzip**（`index-Bt9DIamg.js`）。

**红线守住了**：`git diff 98be51e..HEAD` 里**没有** `fixedCosts.ts` / `quote.ts` / `acceptance.ts` / `economy.ts` / `pcOrder.ts` / `reputation.ts` / `difficulty.ts` —— 房租、验收目标、预算系数、工时一行没动。改动集中在 `dayLoop` / `inventory` / `orders` / `staff` / `simSystems` / PWA。

**T7 五场景**：A 7009 / B1 9754 / B2 8073 / B3 9409 / B4 14608（原始输出已贴），A 曲线锁定测试在。

**我不同意直接收的两点（已下发 `docs/task-batch-3.md`）**
1. **账期没有额度上限**：`BUY_SKU` 下单不扣钱，到货才扣，扣不动就进 `arrears`，代价只有口碑 −1（≈¥120）。→ 可以先赊 10 块显卡再慢慢还，等于**免费杠杆**。T10 加额度：`未付款在途额 + 本单 ≤ 现金×0.6 + ¥2000`。
2. **应付不可见**：采购页与日报都看不到「第 N 天到货付多少」，玩家只看到现金少了一截。→ T10 在在途列表与日报里明确列出。
3. 员工额外客流每名 +1，但 `generateOrders` 硬上限 5 → 高口碑日雇人可能**零收益**。T12 只加提示、不改数值（刚验收的收益别动）。
4. 内容缺收尾：30 天只有评价没有**结局卡**。→ T11。

**B4 +108% 处理**：接受，先观察。理由：玩家得先在现金上爬过来（第 3 天才买得起人），难度曲线仍 89.2% 降幅没变，且这是用户明确的「花钱要变强」诉求。

**我做不到的事**：仓库里没有真人试玩。三轮批次过去了，还没有人从第 1 天玩到第 10 天——`docs/` 里所有「好不好玩」的判断仍然是间接的。已请用户实玩并给 5 个观察点。
---

## 2026-11-28 15:05 · 用户「跳过键按不了 / 拒单还是死循环」根因：SW 缓存优先让发版隐形

**现象**：用户 15:01 反馈两件事——引导「跳过」点不动；拒单后仍然只能接同一单、只能再拒。

**查证**
1. **试玩服务 14:53 就死了**（job `bash-eaaed49b53d9473d` exit 1073807364 = 被 Ctrl+C 结束）。已用 `node scripts/play.mjs` 重启。
2. 用户浏览器里跑的其实是 **09:11 那个旧 bundle**：`public/sw.js` 对所有同源 GET 是 cache-first（`caches.match` 先命中就返回），`./index.html` 进缓存后**永不更新** → 永远喂旧 JS。
3. **「跳过」确实有真 bug**：`DayLoopDemo.tsx` 里 `tutorialEnabled = tutorialParam === '1' || (... && !tutorialDone)` —— 我让用户加的 `?tutorial=1` 把「已跳过」压掉了，所以点完跳过引导立刻回来，看起来就是按钮失灵。**这个 bug 是我给出的 URL 触发的。**

**已做的处置**
- 抽出纯函数 `src/ui/tutorial/tutorialGate.ts`（`0` 关闭 / `force` 强制 / 其余按 done），`DayLoopDemo` 改用它；新增 `tests/game/tutorialGate.test.ts` 4 例。
- 测试 256 → **260 / 42 文件全绿**，build 通过（`index-BgbIwS6I.js`，385.62 kB gzip），已提交 `62261af`。
- 换新端口 **5179** 起服务（`PORT=5179 node scripts/play.mjs`）：新 origin = 没有旧 SW 缓存 = 用户能真正看到新版本。代价是旧存档（按 origin 隔离）不再可用——旧档本来就卡在第 2 天，正好重开。

**留给下一批的硬教训（已写成 `task-batch-3.md` 的 T14）**
- SW 必须改成**导航网络优先**，否则以后每次发版对老玩家都是隐形的，「修好了」等于没修。
- 以后给用户试玩地址一律带 `tutorial=0`（或等 T14 修完再用引导），别让他被引导卡住。

**流程自省**：我前几次说「刷新即可看到新版」是错的——我验证的是**服务器**在发新文件，没有验证**客户端**拿到的是新文件。验收口径要加一条：改版后让用户刷新并报一个只有新版才有的特征（比如某个按钮/文案），否则不算送达。
---

## 2026-11-28 19:30 · 用户提整套玩法构想：判断与排序

用户一次性提了六件事：手机 App 下单+快递 / 闲鱼卖二手（砍价·到手刀·小法庭）/ 赌坏机 / 委托寄放制+急单 / 便签纸 / 三面墙小屋。

**我的判断（详见 `docs/design-vision-2026-11-28.md`）**
- 方向对：现在最缺的就是「真实感」——卖二手稳赚 40% 没有任何博弈，接单是排队+立刻做完，确实假。
- 但**必须先生后顺序**：闲鱼+赌机（纯逻辑、零 3D）→ 手机采购 → 委托制+便签 → 三面墙。
- **三面墙最后做**：它依赖「墙上挂什么」，而那是委托制订单池 + SKU 库存 + 工具解锁的表征；玩法没定就建模必然返工。
- **美术对话暂不开启**（决策 D8）：要并行只能产出 `docs/art/` 规格，不许碰 `src/`。

**与铁律的核对**：连续经营不冲突（委托制仍每天开店）、失败可恢复不冲突、半写实对三面墙是硬要求、安全边界不受影响。

**下一步**：第 3 批（T10/T11/T12/T14）先跑完 —— 其中 **T14 是阻断式的**：SW 缓存优先不修，以后每次发版用户都看不见。跑完发第 4 批（闲鱼 + 赌机）完整任务书。
---

## 2026-11-28 20:05 · 用户追加构想 + 二手真实案例调研

**用户追加的 4 条**
1. 到手刀 / 小法庭的**概率与赔赚**要去查真实案例（已做，见 `docs/research-secondhand.md`）。
2. 顾客会拿手机来店里回收，**可能有暗病或已坏**；付钱收下后可以修好翻新，或直接上二手平台卖。
3. **维修/组装改成鼠标真实操作**（操控工具、移动配件），**操作失误会损坏机器**，导致卖不出去或卖亏。
4. 二手货可以**拆件卖配件**（单件比整机便宜）；店里也卖二手手机/电脑，**随机刷新顾客来买**。

**调研结论（写进 `docs/research-secondhand.md`）**
- 小法庭真实规则：**17 位评审员、17 票 9 胜制**（人民日报），2025 年按品类匹配评审员升级（中新社）。
- 到手刀是**产业化**的：2026-03 北京丰台判例——团伙与快递员串通、软胶颜料伪造瑕疵、假开箱视频，两年半诈骗上百名卖家（大众新闻）。
- 防护动作是可操作的：**看是否鱼小铺 / 小号特征 / 信用分 / 全程录像**（B 站指南 + V2EX）。→ 游戏里必须让玩家能主动做这三件事，不许纯随机。
- 公开数据**没有**「到手刀发生概率」统计；文档里的 8%/25%/35%、暗病概率、小法庭胜率都是**我折算出的人为值**，已明确标注不是真实统计。
- 拆件：单件比整机便宜（用户判断对），但全部拆完总和可达整机 **110%–130%**，代价是多次交易与风险。

**路线修订（决策 D9）**：卖(4) → 收(5) → 买(6) → 流程(7) → 手感+场景(8)。真实操作与三面墙同批、先灰盒。

**等待**：用户要求「第 3 批跑完叫我」。第 3 批仍是 T10/T11/T12/T14，文件已更新，基线 `62261af` / 260 例。
---

## 2026-11-28 22:31 · 第 3 批复核：5/5 通过（独立复跑）

| 项 | 干活的汇报 | 我的复核 |
|---|---|---|
| 测试 | 268 / 45 文件 | ✅ 自己跑：268 passed (45 files) |
| 构建 | JS 387.10 kB gzip | ✅ 自己跑：`index-B78hyNhH.js` 387.10 kB gzip，CSS 9.48 kB gzip |
| 分支 | merge `617fc8d` | ✅ HEAD 617fc8d，工作树干净 |
| 红线 | 未动平衡参数 | ✅ diff 里没有 fixedCosts / quote / acceptance / pcOrder / reputation / difficulty |
| T10 账期护栏 | 额度 + 两栏欠款 | ✅ `purchaseArrears` / `rentArrears` 字段已在 `lastCosts` 拆开 |
| T11 结局卡 | 三档 + 继续开店 | ✅ 读 `EndingCard.tsx` 无「通关/关卡」字样；看图：第 31 天「三十天：人生巅峰的样子」+「继续开店」 |
| T12 死区提示 | 只提示不改数 | ✅ `MAX_ORDERS_PER_DAY = 5` 抽出、`extraOrdersWasted` 纯函数；数值与第 2 批一致 |
| T14 SW | 导航网络优先 | ✅ 读 `public/sw.js`：`req.mode === 'navigate'` 先 fetch 再回落缓存，CACHE=v3；其余资源仍 cache-first |

**顺手记两个小瑕疵**
1. 截图 FPS 角标 6（无头浏览器），仍不能当性能证据。
2. `docs/balance-with-systems.md` 的 5 场景数已过时（赊账护栏后 B2/B4 变成 8220/12828）。已写进第 4 批 T18 收口项。

**关于 Blocked 1（结局卡位置）**：保持现状（第 31 天开门准备时），符合 `stageReviewFor` 的 `day > 30` 口径，不改。

**已下发第 4 批 `docs/task-batch-4.md`**：卖的两条渠道 —— 闲鱼（上架/砍价/到手刀/小法庭）+ 店内二手零售。
---

## 2026-11-28 23:12 · 第 4 批复核：4/4 通过（独立复跑）

| 项 | 干活的汇报 | 我的复核 |
|---|---|---|
| 测试 | 278 / 46 文件 | ✅ 自己跑：278 passed（47 files，Vitest 计法与汇报差 1，无影响） |
| 构建 | JS 390.80 kB gzip | ✅ 自己跑：`index-zZObYnqm.js` 390.80 kB gzip，CSS 9.82 kB gzip |
| 分支 | merge `ef1a473` | ✅ HEAD ef1a473，工作树干净 |
| 红线 | 未动平衡参数 / recycle 常量 | ✅ diff 里没有 fixedCosts / quote / acceptance / pcOrder / reputation / difficulty，`recycle.ts` 未被改 |
| T15/T16 | 闲鱼 + 到手刀 + 小法庭 | ✅ `fleamarket.ts`：鱼小铺 0.35、个人极好 0.08、良好以下 0.25；询价 0.3–0.7（挂 5 天衰减）；`COURT_EXP_MAX = 15`；看图「拍照留证 ¥20 / 如实描述 / 只接个人」+「认了 / 上小法庭」都在 |
| T17 | 店内零售 | ✅ `NEXT_DAY` 里 `retailBuyersForDay(state.day + 1)` 每日刷新；成交走 RETAIL_SOLD 纯状态更新 |

**一个纪律问题（已写进第 5 批纪律）**：T15/T16/T17 合成一个提交 `ab76897`，违反「一任务一提交」。解释得通（共用文件），但应先问过再合。第 5 批已明确：每任务一提交且中间态必须可构建，要合并先说明。

**一个体验观察**：闲鱼面板把「上架 / 在售 / 店内零售」三块塞在左栏，加上员工、回收面板，左栏已经要滚动三四屏。等第 7 批做「手机 App 外壳」时必须把这些收进 App 里，不然小白会迷路。已记入第 7 批的前置。

**已下发第 5 批 `docs/task-batch-5.md`**：收 —— 暗病回收（验机 80%）+ 赌坏机（盲盒）+ 拆件卖。
---

## 2026-11-29 01:19 · 第 5 批复核：4/4 通过（独立复跑）

| 项 | 干活的汇报 | 我的复核 |
|---|---|---|
| 测试 | 296 / 50 文件 | ✅ 自己跑：296 passed (50 files) |
| 构建 | JS 396.27 kB gzip | ✅ 自己跑：`index-CHcH6eu0.js` 396.27 kB gzip，CSS 10.30 kB gzip |
| 分支 | merge `3685103` | ✅ HEAD 3685103，工作树干净 |
| 红线 | 未动既有常量 | ✅ `recycle.ts` diff 只有新增 `DISASSEMBLY_*` 常量，旧收价/卖价/翻新常量一行没改 |
| T19 验机 | ¥30 / 20 分钟 / 80% | ✅ `tradeIn.ts`：`INSPECTION_FEE = 30`、`INSPECTION_MINUTES = 20`、`INSPECTION_DETECT_RATE = 0.8` |
| T21 拆件 | 30 分钟 / 20% 砸手 / 5%→2% | ✅ 常量与任务书一致；看图：拆件预览写了「7 件 · 预计 ¥2024–2392 · 卖 7 次 · 20% 砸手 / 2% 拆坏」 |

**说明**：这批由工程会话把任务交给子 agent `batch5-worker` 执行（它上下文接近上限），子 agent 从 `master fd8f9e1` 干净起步、按任务书完成，4 个任务分别对应 `9613122` / `bdb688d` / `ea7785d` / `0a9f2f8` 四个独立提交，**纪律这次守住了**。

**已下发第 6 批 `docs/task-batch-6.md`**：买 —— 手机 App 外壳 + 采购 App（商品/下单/物流）+ 左栏瘦身。
---

## 2026-11-29 02:26 · 第 6 批复核：4/4 通过（独立复跑）

| 项 | 干活的汇报 | 我的复核 |
|---|---|---|
| 测试 | 312 / 53 文件 | ✅ 自己跑：312 passed (53 files) |
| 构建 | JS 400.17 kB gzip | ✅ 自己跑：`index-X_v-d9Yn.js` 400.17 kB gzip，CSS 11.96 kB gzip |
| 分支 | merge `c24f33a` | ✅ HEAD c24f33a，工作树干净 |
| T23 手机隔离 | 不依赖 three / 不读业务状态 | ✅ `PhoneShell.tsx` 只 import react / react-dom portal / phoneState / css，无 three、无 store |
| T24 只走 BUY_SKU | 价格额度不重算 | ✅ `PurchaseApp.tsx` 注释与实现一致：下单只 dispatch BUY_SKU |
| T25 左栏 | 1 屏不滚动 | ✅ 看图：左栏只剩一张「打烊·今日收尾」卡，右下角 💻电脑 / 📱手机 两个入口 |

**说明**：收口后又补了两个 fix（`bc52b39` 手机挂 body 避免被 HUD 遮挡、`35dcfd3` 手机上移保留开关）——这说明截图验收起了作用，是好事。

**已下发第 7 批 `docs/task-batch-7.md`**：流程 —— 委托/寄放制 + 便签纸 + 急单。**这是核心循环改造，风险最高的一批。**
---

## 2026-11-29 02:45–03:05 · 用户睡前授权：顾问直接开工（第 7 批一半）

**用户原话**：「你自己去操控我电脑，弄一下，然后继续改。我要睡觉了」→ 我直接在本机改代码（没有去驱动另一个对话，那个更慢也更不可控）。

**完成**
- T27 委托/寄放制状态机：`src/game/commission.ts` + `dayLoop` 接线（接单建委托、`START_COMMISSION` 开工、交付标记完成、次日结算超期）。
- T28 便签纸 UI：`CommissionNotes.tsx`（右侧一叠，灰/黄/绿/红）。
- 存档 v6 → v7 + 迁移。

**数字**：312 → **318 例 / 54 文件全绿**；build **401.32 kB gzip**；已 `--no-ff` 合回 master（`6587682`）。

**被改写的 4 个旧测试**：clock / repairFlow / staff / dayMigrations —— 原因都是「接单不再直接进工作台」，清单在 `docs/shift-log-2026-11-29-batch7.md`。

**未完成（明早要看）**
1. **T29 急单事件**：需要在事件系统里生成 urgent 委托，牵动事件池，今晚没做。
2. **真实截图**：无头 Edge 能起、脚本报 NO ERRORS，但页面停在 DayStart 没有委托，便签返回 null，拍出来是空店。需要真人点一遍（开门→事件→接待→接单→看便签）。
3. **便签与右下角手机/电脑按钮的位置**没在真机验证。

**给早上的建议顺序**：先让工程会话补 T29 + 截图（半天），再做第 8 批（三面墙灰盒 + 真实操作）。**不要跳过第 8 批前的「真人玩一局」**——委托制是第一次真正改变节奏，好不好玩必须人试。

---

## 2026-11-29 10:41 · 接班基线（第 8 批前）

- 实跑 `corepack pnpm test`：**324 passed / 54 files**；`corepack pnpm build`：通过，JS **402.26 kB gzip**、CSS 12.35 kB gzip。
- 与 `docs/next-shift-plan.md` 写的 318 / 401.32 不一致：差额来自 **T29 急单**——提交 `d89b8e4`（标题是 docs，实际夹带 events/commission/dayLoop/UI + 6 个 commission 测试）与 `d260052`（commission.ts 微调 + balance.md）。**验收以实跑 324 为准**。
- 仓库有未跟踪的 `docs/shots/b7-*.png`（7 张）与 `scripts/shot-batch7.mjs`（10:34–10:36 生成），初看有效：急单事件弹窗（+40%、占 1 小时）、便签叠（已交付 / 在修）。
- 纪律问题：`d89b8e4` 混提交（docs 标题 + T29 十文件 212 行）。不追溯改历史，记一笔；后续一律一任务一提交。

---

## 2026-11-29 11:36 · 第 7 批补丁复核：T29 + 截图 全部通过（独立复跑）

| 项 | 干活的汇报 | 我的复核 |
|---|---|---|
| 测试 | 324 / 54 文件，+6 | ✅ 自己跑：**324 passed (54 files)**；`git diff --numstat` 仅 +62/−1，删除的 1 行只是 import 扩写，**没有删测试、没有改旧断言** |
| 构建 | JS 402.54 kB / CSS 12.44 kB gzip | ✅ 自己跑：`index-CDb3RxC5.js` **402.54 kB gzip**，CSS **12.44 kB gzip** |
| 存档 | DAY_STATE_VERSION=7 不变 | ✅ `dayMigrations.ts:12` 仍是 7；没有新增字段，不需要迁移 |
| T29 规则 | 第 2 天起、当天取、×1.4、拒单 −1、未完成 −5 不叠加 | ✅ 读 `events.ts` / `commission.ts` / `dayLoop.ts`：`urgent-phone` 权重 9 + `day >= 2`；`promiseDay = 当天`；`urgentQuote = round(base×1.4)`（660→924）；`settleUrgentMisses` 先取消再 `applyOverdue`，已取消的不会二次扣 −2 |
| 截图 | 7 张 | ✅ 看 `b7-notes-1440.png`（三态同屏、工作台不重叠）、`b7-urgent-working.png`（急单 +40% / ¥924 / 利润 ¥405）、`b7-urgent-event.png`（+40% 弹窗）；其余文件存在且尺寸正常 |
| 红线 | 未动 | ✅ `git diff --name-only 1931744..HEAD` 无 fixedCosts / quote / acceptance / pcOrder / reputation / difficulty |
| 文档 | balance §13 + shift-log | ✅ 都在；§13 写清「改了什么 / 为什么 / 改前 → 改后」 |

**两个小瑕疵（不退回）**
1. 事件文案「占掉 1 小时」实际是选择 −1 小时 + 事件解析固定 +1 小时 = 2 小时；与既有 `hours` 事件同口径，但文案会让人误解，下一批统一改成「额外 1 小时」。
2. `d89b8e4` 用 docs 标题混提交 T29 十文件（已于 10:41 记录）；不追溯改历史。

**结论**：T29 与第 7 批截图**通过验收**，第 7 批补丁可收口。下一步只剩「用户真人试玩第 1–3 天」，之后写第 8 批任务书。

---

## 2026-11-29 20:42 · GitHub Pages 发布（对外试玩）

**用户需求**：能发给别人玩的版本 + 项目上 GitHub（Edge 里已登录账号）。

**做了什么**
- 用 Edge 已登录账号（2282464537）；本机 Windows Credential Manager 里本来就有 `git:https://github.com` 凭据（wincred），API 验证 200。
- 创建公开仓库 **https://github.com/2282464537/my-it-shop**；`master` 已推送（125 commits）。
- 构建 `dist` → orphan 分支 `gh-pages`（含 `.nojekyll`）→ Pages 已 built。
- 在线地址：**https://2282464537.github.io/my-it-shop/**；README 已加「在线试玩」。

**我的验证**
- Edge 实开在线地址：3D 店面正常渲染，进入第 1 天（教学日），无白屏。
- `curl`：index 200；`assets/index-CDb3RxC5.js` 200；`sw.js` 可访问。
- 仓库页：README 正常、About 有 homepage、topics 已加。

**风险/备注**
- 仓库 public：源码 + docs + 截图全部公开；已扫过无 `sk-` / `ghp_` / API key / 手机号 / 邮箱。
- 未加 LICENSE（默认版权保留）；要 MIT 等协议再让用户拍板。
- 以后发版必须重推 `gh-pages`，否则在线还是旧版；流程写进 `docs/deploy-github-pages.md`。

---

## 2026-11-29 21:44 · 修复「网页版只能转视角、没有游戏内容」

**用户反馈**：打开 https://2282464537.github.io/my-it-shop/ 只能转动视角，没有游戏 UI。

**根因**：App.tsx 的 ui 参数默认全部为 false，裸链接走的是 hero 展示视角；只有 ?ui=day 才挂 DayLoopDemo。之前分享的是根地址，所以看起来像空场景。

**修复**：readParams() 增加 ui === null && view === null 时默认进入日循环；?ui=day 与 ?view=hero 等路由不变。

**验证**：324 例 / 54 文件全绿；build 402.56 kB gzip；重推 gh-pages；Edge 实开根地址已显示「开店准备 / 开门营业 / 首日引导」。

---

## 2026-11-30 11:55 · 第 8 批任务书（三面墙灰盒 + 鼠标真实装配）

**用户**：11:50 确认「体验完了，可以根据以前的设想进行下一步」。没有给具体反馈条目，按原设计推进；真人试玩作为第 8 批前置条件，**视为已通过**。

**判断**：第 8 批是全项目最贵的交互改造，采用「单件验证」而不是一次铺开：
- T31 三面墙灰盒（静态、无材质）；
- T32 纯状态机 `dragAssembly.ts`（可测、可回退）；
- T33 3D 单件 GPU 拖拽 + 选工具 + 错误 + 知识卡；
- T34 接日循环 Workbench（GPU 未装好不能交付；减少动效 / 键盘可兜底）；
- T35 收口（测试 / build / 截图 / 日志）。

**明确不做**：8 个零件全拖拽、精细材质、存档迁移、推 gh-pages（顾问验收后发）。

**验收**：鼠标 30 秒完成一次「取卡→装卡→拧好」；装错必须出知识卡；drag 不转相机；draw calls ≤140；324→新增测试全绿。

---

## 2026-11-30 14:05 · 把豆包 / teleai 模型加入子 Agent 白名单

**用户**：在设置 → 模型里加了豆包 DeepSeek Flash 和 teleai 的 4 个模型，要求像 OFM 一样可被干活会话调用。

**排查**
- list_subagent_models() 当前只返回 qoder / codearts / our-free-model；直接试 doubao / teleai 都报 "not allowed for this Session"。
- 找到 DSH 桌面版 profile：C:/Users/Administrator/.dsh/profiles/desktop/cordis.patch.yml，其中 subagent-model-selection-settings.allowedModels 是白名单。
- 豆包模型 id 从 dsh-connect-doubao.settings.json 确认为 person-deepseek-v4-1-flash-261017；teleai 模型 id 从 patch file 的 teleai provider 段确认。

**处理**
- 已在 allowedModels 追加：doubao/person-deepseek-v4-1-flash-261017；teleai/telechat3-438b-a24b、xing4.0-29b-a4b、xing4.0-29b-intent、xing4.1-preview。
- 新文件 docs/subagent-models.md 记录路由、生效条件、派工规则；task-batch-8.md 增加第 9 节。
- **注意**：DSH 的模型白名单在启动时加载，当前会话不热更新；需要重启 DSH 后新开的干活会话才会看到。重启后让干活会话先跑 list_subagent_models() 复核并记 agent-log。

**未改项目代码**：只改 DSH 用户配置 + docs。

---

## 2026-11-30 15:35 · 第 8 批复核：T31–T35 全部通过（独立复跑）

| 项 | 干活的汇报 | 我的复核 |
|---|---|---|
| 测试 | 338 / 56 文件，+14 | ✅ 自己跑：**338 passed / 56 files**；新增 `dragAssembly.test.ts` 10 例 + `dragKnowledge.test.ts` 4 例；旧断言仅 `KNOWLEDGE.length` 13→15，已说明 |
| 构建 | JS 407.00 kB / CSS 12.85 kB gzip | ✅ 自己跑：`index-VuPpxKur.js` **406.97 kB gzip**、CSS **12.85 kB gzip**（与汇报取整差 0.03） |
| 存档 | DAY_STATE_VERSION=7 | ✅ `dayMigrations.ts:12` 仍为 7，无迁移改动 |
| T31 | 三面墙灰盒 + 墙面道具 | ✅ 读 `StudioRoom.tsx` / `App.tsx`；截图 `b8-walls-1280.png` 能看到 U 形围合、左墙货架、右墙洞洞板；hero 相机改动已记录 |
| T32 | 拖拽纯状态机 | ✅ 读 `dragAssembly.ts` 61 行：无 React/three、无随机；10 例覆盖拿起/吸附/错槽/空落/无工具/错工具/成功/重置/确定性 |
| T33 | 3D GPU 拖拽 + 工具 + 错误卡 | ✅ 读 `DragAssemblyStage.tsx` / `DragAssemblyPanel.tsx`；截图 `b8-wrong-slot.png` 有红框说明 + `k-pcie-slot` 知识卡；`b8-screwed.png` 显示已装好 |
| T34 | 接进日循环 Workbench | ✅ 读 `DayLoopDemo.tsx` diff：PC Workbench 渲染 Panel，`isGpuReady` 前禁用；键盘/减少动效有旧路径；维修单不受影响 |
| 旧路由 | 未破 | ✅ `b8-old-assembly.png` 在；`?ui=assembly&drag=1` 独立；build/test 全绿 |
| 红线 | 未动 | ✅ `git diff --name-only 857ec8f..HEAD` 无 fixedCosts / quote / acceptance / pcOrder / reputation / difficulty |

**两个不退回的备注**
1. T33 单 commit **17 文件**，超过任务书「单轮超 15 文件」软限；文件全部属于 T33 且有 shift-log 说明，按「记录并继续」处理，下批严格按 15 文件切分。
2. `DragAssemblyStage` 的 `pointerup` 只挂在 canvas 上；如果玩家把鼠标拖到左侧面板再松手，可能停在 dragging（相机也被禁用）。本批验收路径正常，但建议下一批补 `pointercancel` / window pointerup 兜底。

**结论**：第 8 批 **T31–T35 全部通过**；项目从「点按钮完成装配」进入「鼠标拖拽单件」的可玩原型。下一步：用户真人试玩 30 秒手感；通过后再铺其它零件。
