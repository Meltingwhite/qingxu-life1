# 轻序生活 - 治愈系 AI 全场景生活管理

> 轻量化治愈系 AI 全场景生活管理微信小程序 + H5，无广告、无弹窗、无强制惩罚打卡，主打低压力自律、AI 全自动托管日常。

## 一、项目概览

- **技术栈**：UniApp + TypeScript + Vue 3 + Sass
- **架构**：纯前端本地缓存架构，无需后端服务器
- **兼容**：微信小程序 + H5 双端
- **主色调**：莫兰迪浅青 (#6E9B8F) + 米白 (#F4F8F8)

## 二、快速开始

### 环境要求
- Node.js >= 18
- npm >= 9

### 安装依赖
```bash
npm install
```

### 开发模式
```bash
# H5 开发
npm run dev:h5

# 微信小程序开发
npm run dev:mp-weixin
```

### 构建打包
```bash
# H5 打包
npm run build:h5

# 微信小程序打包
npm run build:mp-weixin
```

### 类型检查
```bash
npm run type-check
```

## 三、功能使用手册

### 1. 首页数据总览
- 展示今日积分、日程、习惯、情绪、饮食、运动等核心数据卡片
- 今日热量闭环：摄入 vs 消耗 vs 目标
- 快捷入口跳转各功能模块

### 2. AI 智能规划中心
- 碎片化输入事项，AI 自动归类整理
- 智能权重优先级排序
- 时间冲突检测与自动规避
- 一键智能优化今日日程

### 3. 日程待办管理
- 日程列表按时间排序，支持完成/跳过状态
- 待办事项紧急度智能排序
- 进度实时追踪，过期事项提醒

### 4. 作息睡眠管理
- 手动/自动记录睡眠时长
- 日/月作息数据统计
- 熬夜早起智能预警
- 作息趋势可视化分析

### 5. 极简智能记账
- 快速收支录入，自定义消费标签
- 日/月度消费统计
- 无效消费智能分析
- 通勤支出自动同步

### 6. 情绪 AI 疏导
- 一键记录每日情绪
- 撰写情绪日记
- AI 专属心理疏导答疑
- 情绪波动趋势统计

### 7. 轻量化习惯打卡
- 自定义生活/学习/工作/健康习惯
- 无惩罚正向激励，连续养成记录
- 生活积分累计
- 每日成长小结

### 8. AI 饮食健康管理
- 手动/文字记录饮食，内置食物营养数据库
- 自动统计日/周热量摄入与营养配比
- AI 拍照识别食物（小程序端）
- 个性化三餐食谱推荐
- 定时饮水打卡提醒
- 联动运动模块计算热量缺口

### 9. 全场景运动健身管理
- 多运动类型记录（跑步/步行/骑行/拉伸/居家/通勤）
- 精准核算运动时长与卡路里消耗
- AI 个性化日/周轻运动计划
- 运动疲劳度智能预警
- 联动饮食作息适配强度

### 10. 通勤智能管理
- 自定义多条通勤路线
- AI 智能记忆通勤时段，提前推送出门提醒
- 通勤耗时与交通开销自动同步记账
- 通勤碎片化时间智能规划
- 通勤效率与成本优化报告

### 11. 全域 AI 月度复盘
- 自动汇总八大维度全量数据
- 生活状态综合评级（S/A/B/C/D）
- 数据趋势对比与问题归因
- 针对性优化建议与下月方案

### 12. 琐事备忘录
- 生活临时杂事快速记录
- 精准定时提醒
- 事项分类归档
- 过期事项复盘管理

### 13. 碎片化时间规划
- 智能识别空闲时段
- 精准匹配轻量化适配任务
- 联动通勤碎片时间分配任务

### 14. 全局悬浮 AI 对话助手
- 任意页面右下角悬浮按钮唤起
- 支持生活问答、日程修改、规划优化
- 情绪安抚疏导、事项纠错调整
- 场景数据咨询

## 四、双端打包部署教程

### H5 在线访问
- **在线地址**：https://qingxu-life.pages.dev
- **部署平台**：Cloudflare Pages（国内可直接访问，无需 VPN）
- **最新部署 ID**：687ea209

### H5 部署
1. 执行 `npm run build:h5`
2. 产物位于 `dist/build/h5/`
3. 将产物上传至任意静态服务器（Nginx/Apache/对象存储/uniCloud 前端网页托管）
4. Nginx 配置示例：
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist/build/h5;
    index index.html;
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 重新部署到 Cloudflare Pages
```bash
# Windows PowerShell
$env:CLOUDFLARE_API_TOKEN="你的Token"
$env:CLOUDFLARE_ACCOUNT_ID="995e2ace00e7f72acb8405b79a16b45b"
npm run build:h5
npx wrangler@3.99.0 pages deploy "dist\build\h5" --project-name="qingxu-life" --branch=main --commit-dirty=true
```

### 微信小程序部署
1. 执行 `npm run build:mp-weixin`
2. 产物位于 `dist/build/mp-weixin/`
3. 打开「微信开发者工具」
4. 选择「导入项目」，目录指向 `dist/build/mp-weixin/`
5. 填入小程序 AppID
6. 点击「上传」提交审核

### Trae 云端运行
1. 在 Trae Work Code 模式打开本项目
2. 终端执行 `npm install` 安装依赖
3. 执行 `npm run dev:h5` 启动开发服务器
4. 点击预览链接即可在浏览器中查看
5. 开发完成后执行 `npm run build:h5` 或 `npm run build:mp-weixin` 打包

## 五、工程结构

```
src/
├── algorithms/          # 核心算法
│   ├── schedule.ts      # 智能日程排序 + 冲突检测
│   ├── habit.ts         # 习惯自适应 + 积分激励
│   ├── calorie.ts       # 热量缺口 + 饮食运动统计
│   ├── commute.ts       # 通勤预判 + 记账同步
│   └── review.ts        # 全域月度复盘
├── components/          # 通用组件
│   ├── qx-nav-bar.vue   # 导航栏
│   ├── qx-card.vue      # 卡片
│   ├── qx-empty.vue     # 空状态
│   └── qx-ai-fab.vue    # 全局悬浮 AI 助手
├── constants/           # 全局常量
├── pages/               # 页面（14 个独立页面）
├── service/             # 服务层
│   ├── ai.ts            # AI 助手服务
│   ├── sync.ts          # 跨场景数据同步
│   ├── reminder.ts      # 提醒服务
│   └── seed.ts          # 数据种子
├── store/               # 数据层
│   ├── base.ts          # 通用 Repository 基类
│   ├── repositories.ts  # 全模块 Repository 实例
│   └── init.ts          # Store 初始化
├── types/               # TypeScript 类型定义
├── utils/               # 工具函数
│   ├── storage.ts       # 本地存储抽象
│   ├── bus.ts           # 事件总线
│   └── date.ts          # 日期时间工具
├── App.vue              # 应用入口
├── main.ts              # 主入口
├── manifest.json        # 应用配置
├── pages.json           # 路由配置
└── uni.scss             # 全局样式变量
```

## 六、核心数据联动说明

### 通勤 → 记账同步
通勤记录产生时，`logCommute()` 自动调用 `accountRepo.add()` 添加一条 `source: 'commute'` 的交通支出记录。

### 饮食 ↔ 运动热量缺口
`calorieGap()` 同时读取 `dietDailyStat()`（摄入）和 `sportDailyStat()`（消耗），计算 `缺口 = 目标 - 摄入 + 消耗`。

### 通勤 → 日程同步
`CrossSync` 监听通勤记录事件，自动生成 `source: 'commute'` 的日程事项。

### 全域月度复盘
`generateMonthlyReview()` 汇总作息、日程、待办、消费、情绪、习惯、饮食、运动、通勤九大维度数据，生成综合评级与优化建议。

### 积分激励联动
各模块完成动作时通过 `awardPoints()` 记录积分，积分数据纳入月度复盘。

## 七、上线验收清单

### 页面完整性（14 页）
- [x] 首页数据可视化总览
- [x] AI 智能规划中心
- [x] 日程待办管理页
- [x] 作息睡眠管理页
- [x] 极简智能记账页
- [x] 情绪日记 AI 疏导页
- [x] 轻量化习惯打卡页
- [x] AI 饮食健康中心页
- [x] 全场景运动健身管理页
- [x] 通勤智能管理页
- [x] 全域月度 AI 复盘页
- [x] 个人设置页
- [x] 琐事备忘录页
- [x] 碎片时间规划页
- [x] 全局悬浮 AI 对话窗口

### 八大基础场景
- [x] 日程规划智能排序与冲突规避
- [x] 作息睡眠记录统计与预警
- [x] 待办分类排序与进度追踪
- [x] 全场景收支记账与消费复盘
- [x] 情绪记录与 AI 疏导
- [x] 无惩罚习惯打卡积分体系
- [x] 碎片化时间智能分配
- [x] 琐事备忘录定时归档

### 三大闭环场景
- [x] 饮食模块：三餐记录、热量营养统计、拍照识物、饮水提醒、食谱推荐、热量缺口
- [x] 运动模块：多类型记录、卡路里核算、AI 计划、疲劳预警、强度适配
- [x] 通勤模块：多路线自定义、出门预警、开销同步记账、碎片任务、日程适配

### 全域数据联动
- [x] 月度复盘汇总八大维度
- [x] 饮食运动双向闭环
- [x] 通勤消费自动同步记账
- [x] 作息数据适配饮食运动优化
- [x] 跨页面状态统一无错乱

### UI/UX 标准
- [x] 治愈色系与圆润字体统一
- [x] 操作步骤 ≤ 2 步
- [x] 无广告无弹窗
- [x] 全机型适配
- [x] 本地缓存离线可用
- [x] 交互轻柔流畅

### 工程交付
- [x] 代码模块化注释完整
- [x] TypeScript 类型检查通过
- [x] H5 构建成功
- [x] 微信小程序构建成功
- [x] 配套文档齐全

### 全局 AI 助手
- [x] 悬浮窗口全局可唤起
- [x] 支持日程修改、规划优化
- [x] 支持情绪疏导、数据咨询
- [x] 支持事项纠错全功能辅助

## 八、长期维护文档

### 版本迭代规范
1. 遵循语义化版本号：`MAJOR.MINOR.PATCH`
2. 新功能迭代在 `feature/*` 分支开发
3. Bug 修复在 `fix/*` 分支处理
4. 发布前执行 `npm run type-check` 确保类型安全
5. 发布前执行双端构建验证

### 新增模块流程
1. 在 `src/types/index.ts` 定义数据类型
2. 在 `src/constants/index.ts` 添加常量与存储 Key
3. 在 `src/store/repositories.ts` 添加 Repository 实例
4. 在 `src/algorithms/` 编写核心算法
5. 在 `src/pages/` 创建页面
6. 在 `src/pages.json` 注册路由
7. 在 `src/service/sync.ts` 添加跨模块同步逻辑

### 数据存储说明
- 所有数据存储在 `uni.setStorageSync` / `localStorage` 中
- 存储键名统一前缀 `qx_`，定义于 `constants/index.ts` 的 `STORAGE_KEYS`
- 数据变更通过事件总线 `bus` 通知，事件名定义于 `EVENTS`

### 性能优化要点
- 列表页面使用 `onShow` 生命周期刷新数据，避免 `onLoad` 重复请求
- 大数据量列表使用虚拟滚动（可按需引入）
- 图片资源使用 CDN 或 base64 内联
- 小程序包体积分包加载（按需配置）

### 常见问题排查
1. **页面白屏**：检查浏览器控制台报错，确认组件是否正确注册
2. **数据不显示**：检查 `storage` 是否有数据，`seedAll()` 是否执行
3. **悬浮按钮不可见**：检查 `z-index` 是否被覆盖，`bottom` 值是否合适
4. **小程序编译失败**：检查 `pages.json` 配置，确保无引用不存在的资源
5. **类型检查失败**：执行 `npm run type-check` 查看详细错误

## 九、技术依赖

| 依赖 | 版本 | 用途 |
|------|------|------|
| @dcloudio/uni-app | 3.0.0-alpha | UniApp 框架 |
| vue | 3.4.21 | Vue 3 框架 |
| typescript | 5.4.5 | 类型系统 |
| sass | 1.75.0 | 样式预处理 |
| vite | 5.2.8 | 构建工具 |

## 十、License

MIT License - 可自由使用、修改、分发。
