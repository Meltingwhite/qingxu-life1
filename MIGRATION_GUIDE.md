# 换机迁移指南

> 本文档用于电脑重置或换机时，在新电脑上快速恢复「轻序生活」项目的开发能力。

---

## 一、关键信息速查

| 项目 | 值 |
|------|-----|
| Gitee 仓库 | https://gitee.com/meltingwhite1/qingxu-life |
| H5 在线版 | https://qingxu-life.pages.dev |
| Cloudflare Account ID | 995e2ace00e7f72acb8405b79a16b45b |
| Cloudflare 项目名 | qingxu-life |
| 技术栈 | UniApp + TypeScript + Vue3 |
| Node.js 要求 | ≥ 18.14.2 |
| 包管理器 | npm |

> ⚠️ 敏感 Token（Cloudflare API Token、Gitee 密码等）请勿提交到仓库，请妥善保管在个人密码管理器中。

---

## 二、网站持续在线说明

H5 在线版部署在 **Cloudflare Pages**，具有以下特性：
- 部署成功后，网站会 **持续在线**，不依赖本地电脑
- Cloudflare 全球 CDN 加速，国内可直接访问（无需 VPN）
- 免费额度充足（每月 500 次构建，无限请求）
- 只要 Cloudflare 账号存在，部署不会自动下线

**Cloudflare 控制台**：https://dash.cloudflare.com
- 登录后进入 → Pages → qingxu-life 项目
- 可查看部署历史、自定义域名、访问统计

如需重新部署（代码更新后），见下方「四、重新部署」。

---

## 三、新电脑开发环境搭建（完整步骤）

### 3.1 安装必备软件

1. **Node.js** (v18.14.2 或以上)
   - 下载：https://nodejs.org/zh-cn/
   - 选择 LTS 版本

2. **Git**
   - 下载：https://git-scm.com/downloads
   - 安装后配置用户信息：
     ```bash
     git config --global user.name "吴锦展"
     git config --global user.email "wujinzhan@pcitech.com"
     ```

3. **Trae IDE**（或 TRAE Work 桌面版）
   - 下载：https://www.trae.cn/
   - 登录与原账号相同的账号

4. **VS Code**（可选，作为编辑器备选）
   - 下载：https://code.visualstudio.com/

### 3.2 克隆项目代码

打开终端（PowerShell 或 Git Bash），执行：

```bash
# 选择一个工作目录，例如 D:\projects
cd D:\projects

# 克隆 Gitee 仓库（国内快速）
git clone https://gitee.com/meltingwhite1/qingxu-life.git

# 进入项目目录
cd qingxu-life
```

### 3.3 安装项目依赖

```bash
# 安装 npm 依赖（含 UniApp CLI、wrangler 等）
npm install
```

> 如果安装缓慢，可切换淘宝镜像：
> ```bash
> npm config set registry https://registry.npmmirror.com
> npm install
> ```

### 3.4 在 Trae 中打开项目

1. 打开 Trae IDE
2. 选择「打开文件夹」
3. 选择刚才克隆的 `qingxu-life` 目录
4. Trae 会自动识别 UniApp + TypeScript 项目
5. 在 AI 对话中即可继续开发、提问、修改代码

### 3.5 本地开发运行

```bash
# H5 开发模式（浏览器实时预览）
npm run dev:h5

# 微信小程序开发模式（需配合微信开发者工具）
npm run dev:mp-weixin
```

---

## 四、重新部署到 Cloudflare Pages

当修改代码后，需要重新部署 H5 到线上。

### 4.1 准备 Cloudflare API Token

如已有 Token，跳过此步。否则：

1. 登录 https://dash.cloudflare.com
2. 右上角头像 → My Profile → API Tokens
3. Create Token → Custom token
4. 权限：Account → Cloudflare Pages → Edit
5. 复制 Token 妥善保存

### 4.2 一键部署命令（PowerShell）

```powershell
# 1. 设置环境变量（替换为你的 Token）
$env:CLOUDFLARE_API_TOKEN="你的CloudflareToken"
$env:CLOUDFLARE_ACCOUNT_ID="995e2ace00e7f72acb8405b79a16b45b"

# 2. 构建项目
npm run build:h5

# 3. 部署到 Cloudflare Pages
npx wrangler@3.99.0 pages deploy "dist\build\h5" --project-name="qingxu-life" --branch=main --commit-dirty=true
```

### 4.3 验证部署

部署完成后，访问 https://qingxu-life.pages.dev 确认更新生效。

---

## 五、代码同步到云端

修改代码后，同步到 Gitee（换机后也能拉取最新代码）：

```bash
# 添加修改的文件
git add .

# 提交（替换描述文字）
git commit -m "feat: 描述本次修改内容"

# 推送到 Gitee
git push origin main
```

---

## 六、项目目录结构

```
qingxu-life/
├── src/                    # 源代码
│   ├── pages/              # 13 个核心页面
│   ├── components/         # 组件（含 AI 悬浮助手）
│   ├── store/              # 本地缓存数据层
│   ├── service/            # 业务服务
│   ├── algorithms/         # 算法（日程、习惯、热量、复盘等）
│   ├── types/              # TypeScript 类型定义
│   ├── constants/          # 常量
│   └── utils/              # 工具函数
├── package.json            # 依赖配置
├── tsconfig.json           # TypeScript 配置
├── pages.json              # UniApp 页面路由
├── manifest.json           # UniApp 应用配置
├── vite.config.ts          # Vite 构建配置
├── README.md               # 项目说明
├── TASK_RECORD.md          # 完整开发任务记录
├── MIGRATION_GUIDE.md      # 本文档（换机指南）
└── deploy-gh.mjs           # GitHub 上传脚本（备选）
```

---

## 七、故障排查

### 7.1 网站打不开
- 确认访问的是 https://qingxu-life.pages.dev （注意 https）
- 清除浏览器缓存或尝试无痕模式
- 登录 Cloudflare 控制台查看部署状态

### 7.2 git push 失败
- 检查 Gitee 账号密码是否正确
- 尝试：`git config --global credential.helper store` 保存凭证
- 网络问题：刷新 DNS `ipconfig /flushdns`

### 7.3 npm install 失败
- 删除 `node_modules` 和 `package-lock.json` 后重试
- 切换镜像源：`npm config set registry https://registry.npmmirror.com`

### 7.4 构建失败
- 确认 Node.js 版本 ≥ 18.14.2：`node -v`
- 删除 `dist` 目录后重新构建：`npm run build:h5`

---

## 八、联系方式与账号

| 平台 | 账号 |
|------|------|
| Gitee | meltingwhite1 |
| Cloudflare | （登录邮箱见个人记录） |
| GitHub | Meltingwhite（可选，用于 TRAE Work 移动版关联） |

---

*本文档最后更新：2026-07-30 | 由 Trae + GLM-5.2 生成*
