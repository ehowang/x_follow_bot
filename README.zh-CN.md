# x-follow-bot

[English](README.md) | [中文](README.zh-CN.md)

一个使用 TypeScript 和 Playwright 构建的命令行工具，以类人方式从列表中关注 X/Twitter 用户，遵守平台规则和速率限制。

## 功能特性

- 类人交互（平滑滚动、阅读停顿、鼠标移动）
- 多种速度模式以避免检测和速率限制
- 支持多种输入文件格式
- 会话持久化（只需登录一次）
- 进度跟踪与恢复功能
- 导出当前关注列表

## 安装

```bash
npm install
npm run build
```

## 首次设置

首次运行时，工具会打开一个浏览器窗口并等待您登录 X。登录后，会话将保存到 `~/.x-follow-bot/browser-profile` 并用于后续运行。

## 使用方法

### 关注用户

从文本文件或标准输入关注用户。

```bash
# 从文件关注用户
npm run dev -- follow -f users.txt

# 使用特定模式关注用户（默认：normal）
npm run dev -- follow -f users.txt --mode safe

# 恢复之前的会话
npm run dev -- follow --resume

# 开始前随机打乱用户列表
npm run dev -- follow -f users.txt --shuffle

# 试运行（检查用户状态但不点击关注）
npm run dev -- follow -f users.txt --dry-run
```

### 导出关注列表

将当前关注列表导出到文件。

```bash
# 导出为 txt（默认）
npm run dev -- export -o my_following.txt

# 导出为 json 或 csv
npm run dev -- export --format json -o following.json
```

### 状态和重置

```bash
# 显示当前进度
npm run dev -- status

# 清除保存的进度
npm run dev -- reset
```

## 速度模式

| 模式 | 关注数/小时 | 延迟范围 | 每日上限 | 休息间隔 |
|------|------------|---------|---------|----------|
| fast | ~40 | 60 - 120秒 | 400 | 每30次关注 |
| normal | ~25 | 120 - 180秒 | 300 | 每25次关注 |
| safe | ~15 | 180 - 300秒 | 200 | 每20次关注 |
| stealth | ~8 | 300 - 600秒 | 100 | 每15次关注 |

## 输入文件格式

工具支持两种常见的列表格式：

### 简单列表
```text
@username1
@username2
username3
```

### 编号列表
```text
1. @username1
2. @username2
3. username3
```

## 类人行为

为了保护您的账户，机器人模拟真实的人类浏览模式。每次访问个人资料时，会随机执行 3-6 个操作：

| 操作 | 概率 | 描述 |
|------|------|------|
| 向下滚动 | 30% | 浏览帖子 |
| 阅读帖子 | 20% | 停顿以阅读内容 |
| 点击帖子 | 10% | 打开推文，阅读回复，然后返回 |
| 向上滚动 | 8% | 向上滚动重新阅读 |
| 点击图片 | 8% | 全屏查看图片，然后关闭 |
| 鼠标游移 | 8% | 随机光标移动 |
| 观看视频 | 6% | 悬停在视频上观看 |
| 悬停头像 | 5% | 悬停在个人资料图片上 |
| 暂停 | 5% | 随机分心暂停 |

其他行为：
- 关注之间的延迟使用高斯分布
- 在设定的关注次数后强制休息（5-15 分钟）
- 60% 的几率在关注前滚动回顶部

## 重要提示

- **速率限制**：X 强制执行每天约 400 次关注的硬性限制。超过此限制可能会触发账户限制。
- **数据存储**：进度保存到 `data/progress.json`。
- **日志**：详细的活动日志可以在 `logs/` 目录中找到。
