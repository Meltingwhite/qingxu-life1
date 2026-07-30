# 轻序生活 · 完整开发任务记录

> 本文档记录「轻序生活」项目从需求到交付的完整开发过程，便于手机端随时查阅。
> 最后更新：2026-07-30

---

## 一、项目概览

| 项目 | 信息 |
|------|------|
| 项目名 | 轻序生活（QingXu Life） |
| 定位 | 轻量化治愈系 AI 全场景生活管理应用 |
| 技术栈 | UniApp + TypeScript + Vue 3 |
| 端覆盖 | 微信小程序 + H5 双端 |
| 架构 | 纯前端本地缓存架构（无后端） |
| 仓库 | https://gitee.com/meltingwhite1/qingxu-life |
| H5 在线版 | https://qingxu-life.pages.dev （Cloudflare Pages，国内可直接访问，无需 VPN） |

---

## 二、核心需求

### 2.1 产品定位
- 无广告、无弹窗、无强制惩罚打卡
- 主打低压力自律、AI 全自动托管日常
- 适配学生、职场全人群
- 风格温和长效、轻量化零负担

### 2.2 解决痛点
拖延内耗、作息紊乱、日程杂乱、琐事遗忘、消费无序、情绪低落、饮食不规律、运动难坚持、通勤低效浪费

### 2.3 技术规范
- UniApp + TypeScript 最新稳定版
- 标准化模块化工程架构
- 纯前端本地缓存，无需后端
- 完整兼容微信小程序、H5 双端
- 代码命名、组件封装、工程结构统一规范

---

## 三、13 项核心功能清单

| # | 模块 | 核心能力 |
|---|------|----------|
| 1 | AI 智能日程规划 | 碎片化输入、AI 归类、优先级排序、冲突检测 |
| 2 | 作息睡眠管理 | 睡眠记录、日/月统计、熬夜预警、趋势分析 |
| 3 | 智能待办系统 | 自动分类、紧急排序、进度追踪、过期复盘 |
| 4 | 极简智能记账 | 快速收支、消费标签、无效分析、月度复盘 |
| 5 | 情绪管理系统 | 一键记录、情绪日记、AI 疏导、波动统计 |
| 6 | 轻量化习惯打卡 | 无惩罚激励、连续养成、积分累计、自适应优化 |
| 7 | 碎片化时间规划 | 空闲识别、轻任务匹配、通勤碎片利用 |
| 8 | 琐事备忘录 | 快速记录、定时提醒、分类归档、过期复盘 |
| 9 | AI 饮食健康管理 | 三餐记录、营养统计、拍照识物、热量缺口、食谱推荐 |
| 10 | 全场景运动健身 | 多类型记录、卡路里核算、AI 计划、疲劳预警、联动适配 |
| 11 | 通勤智能管理 | 多路线、出门预警、开销同步记账、碎片任务、动态适配 |
| 12 | 全域 AI 月度复盘 | 八大维度汇总、综合评级、问题归因、优化方案 |
| 13 | 全局悬浮 AI 对话助手 | 全局唤起、日程修改、规划优化、情绪疏导、数据咨询 |

---

## 四、工程结构

```
qingxu-life/
├── src/
│   ├── algorithms/          # 核心算法
│   │   ├── schedule.ts      # 日程排序与冲突检测
│   │   ├── habit.ts         # 习惯自适应与积分
│   │   ├── calorie.ts       # 热量缺口计算
│   │   ├── commute.ts       # 通勤智能预判
│   │   └── review.ts        # 全域月度复盘
│   ├── service/             # 业务服务
│   │   ├── sync.ts          # 跨场景数据同步
│   │   ├── reminder.ts      # 提醒服务
│   │   ├── ai.ts            # AI 助手服务
│   │   └── seed.ts          # 数据种子
│   ├── store/               # 数据层
│   │   ├── base.ts          # Repository 基类
│   │   ├── repositories.ts  # 全模块 Repository
│   │   └── init.ts          # Store 初始化
│   ├── types/
│   │   └── index.ts         # 全模块类型定义
│   ├── constants/
│   │   └── index.ts         # 常量定义
│   ├── utils/
│   │   ├── storage.ts       # 本地存储抽象
│   │   ├── bus.ts           # 事件总线
│   │   └── date.ts          # 日期工具
│   ├── components/          # 通用组件
│   │   ├── qx-nav-bar.vue   # 导航栏
│   │   ├── qx-card.vue      # 卡片
│   │   ├── qx-empty.vue     # 空状态
│   │   └── qx-ai-fab.vue    # 悬浮 AI 助手
│   ├── pages/               # 14 个页面
│   │   ├── home/            # 首页总览
│   │   ├── plan/            # AI 规划中心
│   │   ├── schedule/        # 日程待办
│   │   ├── sleep/           # 作息睡眠
│   │   ├── account/         # 极简记账
│   │   ├── emotion/         # 情绪疏导
│   │   ├── habit/           # 习惯打卡
│   │   ├── diet/            # 饮食健康
│   │   ├── sport/           # 运动健身
│   │   ├── commute/         # 通勤管理
│   │   ├── review/          # 月度复盘
│   │   ├── settings/        # 个人设置
│   │   ├── memo/            # 琐事备忘录
│   │   └── fragment/        # 碎片时间
│   ├── App.vue              # 应用入口组件
│   ├── main.ts              # 应用入口
│   ├── manifest.json        # 应用配置
│   ├── pages.json           # 路由配置
│   └── uni.scss             # 全局样式变量
├── index.html               # H5 模板
├── package.json             # 依赖配置
├── tsconfig.json            # TS 配置
├── vite.config.ts           # Vite 配置
├── vercel.json              # Vercel 部署配置
└── README.md                # 项目文档
```

---

## 五、核心数据联动说明

### 5.1 八大维度数据互通
```
作息 ←→ 日程（作息适配日程安排）
日程 ←→ 待办（任务统一管理）
记账 ←→ 通勤（通勤开销自动入账）
情绪 ←→ 作息（作息影响情绪分析）
习惯 ←→ 积分（打卡累计生活积分）
饮食 ←→ 运动（热量缺口双向平衡）
通勤 ←→ 记账（开销自动同步）
全部 → 复盘（月度全域汇总）
```

### 5.2 四大核心闭环
1. **饮食↔运动热量缺口**：饮食摄入 + 运动消耗 → 每日热量缺口 → 纳入月度复盘
2. **通勤→记账同步**：通勤记录自动生成记账条目，纳入消费复盘
3. **作息适配饮食运动**：根据作息规律调整饮食建议和运动强度
4. **月度全域复盘**：八大维度数据汇总 → 综合评级 → 优化方案

---

## 六、开发过程记录

### 阶段 1：项目初始化
- 搭建标准化工程目录
- 配置全局路由（pages.json）
- 定义全模块 TS 类型（types/index.ts）
- 封装本地存储抽象（utils/storage.ts）
- 实现事件总线（utils/bus.ts）

### 阶段 2：核心算法开发
- 智能日程排序与冲突检测（algorithms/schedule.ts）
- 习惯自适应与积分核算（algorithms/habit.ts）
- 饮食运动热量缺口计算（algorithms/calorie.ts）
- 通勤智能预判（algorithms/commute.ts）
- 全域月度复盘（algorithms/review.ts）
- 跨场景数据同步服务（service/sync.ts）

### 阶段 3：通用组件开发
- 导航栏、卡片、空状态、悬浮 AI 助手
- 统一治愈系莫兰迪浅青 + 米白配色

### 阶段 4：14 个页面开发
- 首页总览、AI 规划中心、日程待办、作息睡眠
- 极简记账、情绪疏导、习惯打卡、饮食健康
- 运动健身、通勤管理、月度复盘、个人设置
- 琐事备忘录、碎片时间

### 阶段 5：自测与 Bug 修复
修复的关键问题：
- package.json 依赖版本对齐
- constants 缺失 EVENTS 常量
- BaseRepository 抽象类改为普通类
- Priority 枚举 import type 修正
- MonthlyReview 补 id 字段
- TodoItem dueDate 字段兼容
- awardPoints 补 ts 字段
- 新增 sportWeeklyStat 函数
- completedAt 类型断言
- 悬浮 AI 助手 z-index 提升至 9999
- 全部页面 ref/computed/onMounted 导入修正

### 阶段 6：性能优化与移动端适配
- 移除冲突的 rem 自适应脚本（与 UniApp rpx 系统冲突）
- 加强 viewport 配置（禁用缩放）
- 禁用 iOS 双击放大、多指手势缩放
- 输入框聚焦自动放大修复（font-size: 16px）
- 全局 touch-action: manipulation
- overscroll-behavior: none 防抖动

### 阶段 7：云端部署
- 初次部署到 Vercel（国内访问需 VPN，已弃用）
- 迁移部署到 Cloudflare Pages（国内可直接访问，无需 VPN）
- 代码推送到 Gitee 云端仓库
- 使用 wrangler CLI 完成 38 个静态资源上传与 deployment 创建

---

## 七、验证结果

| 检查项 | 结果 |
|--------|------|
| TypeScript 类型检查 | ✅ 通过（exit 0） |
| H5 构建 | ✅ 成功 |
| 微信小程序构建 | ✅ 成功 |
| 14 个页面渲染 | ✅ 正常 |
| 数据联动核验 | ✅ 全部实现 |
| Cloudflare Pages 部署 | ✅ 在线访问（国内免 VPN） |
| Gitee 代码同步 | ✅ 已推送 |

---

## 八、访问方式汇总

### 8.1 H5 在线版（国内可直接访问，无需 VPN）
```
https://qingxu-life.pages.dev
```
- 部署平台：Cloudflare Pages
- 最新部署 ID：687ea209
- 备用地址：https://687ea209.qingxu-life.pages.dev

### 8.2 源代码仓库
```
https://gitee.com/meltingwhite1/qingxu-life
```

### 8.3 本地开发
```bash
npm install          # 安装依赖
npm run dev:h5       # H5 开发
npm run build:h5     # H5 构建
npm run build:mp-weixin  # 小程序构建
```

### 8.4 重新部署到 Cloudflare Pages
```bash
# 方式一：使用 wrangler（推荐）
$env:CLOUDFLARE_API_TOKEN="你的Token"
$env:CLOUDFLARE_ACCOUNT_ID="995e2ace00e7f72acb8405b79a16b45b"
npm run build:h5
npx wrangler pages deploy "dist\build\h5" --project-name="qingxu-life" --branch=main --commit-dirty=true
```

---

## 九、手机端 Trae 同步方案

### 方式 1：通过 Gitee 查看代码与文档（推荐）
1. 手机浏览器打开 https://gitee.com/meltingwhite1/qingxu-life
2. 或安装 Gitee App，登录后查看仓库
3. 可查看全部源码、本文档、README

### 方式 2：手机 Trae 登录同一账号
1. 手机安装 Trae App
2. 登录与电脑端相同的账号
3. 在「项目」中查看云端同步的工程文件

### 方式 3：继续在手机 Trae 中对话
1. 手机 Trae App 中新建对话
2. 引用 Gitee 仓库或本项目
3. AI 可读取项目文件，继续开发或答疑

### 方式 4：直接访问 H5 在线版
1. 手机浏览器打开 https://qingxu-life.pages.dev
2. 国内可直接访问，无需 VPN
3. 体验完整 13 项功能 + AI 悬浮助手

---

## 十、后续维护

- **更新代码**：本地修改后 `git add . && git commit -m "描述" && git push`
- **重新部署 H5**：`npm run build:h5` 后用 wrangler CLI 重新部署到 Cloudflare Pages
- **发布小程序**：`npm run build:mp-weixin` 后用微信开发者工具上传

---

*本文档由 Trae + GLM-5.2 自动生成，记录「轻序生活」完整开发任务。*
