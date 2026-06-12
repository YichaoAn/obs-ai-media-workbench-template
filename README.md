# OBS AI 自媒体录制工作台

一套适合 AI 自媒体、教程录屏、工作流演示的 OBS 横版录制模板。

它的目标是：完整录制电脑屏幕，同时输出适合 B站、抖音横版、西瓜视频等平台的 `1920 x 1080 / 16:9` 成片。

## 效果

- 画布与输出：`1920 x 1080`
- 帧率：`60 FPS`
- 中间主体区域：`1728 x 1080`
- 左右侧边贴纸：各 `96px`
- 屏幕完整保留，不裁顶部、不裁底部
- 支持右下角圆形人像小窗
- 支持人像大屏、屏幕 + 人像、纯录屏三种场景

## 场景

- `00 露脸讲解 - 人像大屏`
- `01 操作演示 - 人像右下角`
- `02 只录屏 - 无头像`

## 快捷键

- `Control + Option + Command + R`：开始录制 / 停止录制
- `Control + Option + Command + A`：人像大屏
- `Control + Option + Command + S`：屏幕 + 人像
- `Control + Option + Command + D`：纯录屏

## 安装

先退出 OBS，然后在这个目录运行：

```bash
node install.mjs
```

安装脚本会：

- 创建 OBS 场景集合：`AI自媒体录制工作台`
- 创建 OBS 配置文件：`AI自媒体录制工作台`
- 复制侧边贴纸和圆形头像遮罩素材
- 设置 `1920 x 1080 / 60 FPS`
- 设置录制保存目录：`~/Movies/OBS-AI-Media`
- 设置录制和场景切换快捷键
- 自动备份被覆盖的 OBS 配置文件，备份后缀为 `.bak-时间戳`

安装后打开 OBS。如果 OBS 提示“是否以安全模式运行”，请选择“以正常模式运行”。

第一次打开后，请在 OBS 中检查：

- `主屏幕捕获` 是否选中了你的显示器
- `摄像头小窗` 是否选中了你的摄像头
- `麦克风/Aux` 是否选中了你的麦克风

## 发布到 GitHub

如果你 fork 或复制了这个项目，可以先在 GitHub 创建一个空仓库，然后运行：

```bash
./publish.sh git@github.com:your-name/obs-ai-media-workbench-template.git
```

也可以使用 HTTPS 地址：

```bash
./publish.sh https://github.com/your-name/obs-ai-media-workbench-template.git
```

如果你本机 Git 配了代理，但代理当前不可用，可以临时绕开代理：

```bash
NO_GIT_PROXY=1 ./publish.sh https://github.com/your-name/obs-ai-media-workbench-template.git
```

## 编辑侧边贴纸文字

安装后，侧边贴纸配置文件在：

```text
~/Library/Application Support/obs-studio/ip-assets/side-sticker-config.json
```

可改字段：

```json
{
  "showText": true,
  "leftLabel": "AI CREATOR",
  "rightLabel": "HUMAN + AI",
  "leftSub": "IDEAS TO SYSTEMS",
  "rightSub": "WORKFLOW NOTES"
}
```

如果想要纯质感贴纸，不显示文字：

```json
"showText": false
```

改完后，在 OBS 里右键 `横版侧边贴纸`，选择刷新；或者重启 OBS。

## 录制 OBS 自己

默认模板会隐藏 OBS，避免录到 OBS 后出现递归画面。

如果你需要录制屏幕上的 OBS，请打开来源 `主屏幕捕获` 的属性，把 `隐藏 OBS` / `Hide OBS from capture` 关掉。录完建议再打开。

## 适合谁

- AI 工具教程博主
- Codex / ChatGPT / Claude / Cursor / n8n / Zapier 工作流分享
- 产品经理、独立开发者、自动化工作流创作者
- 想同时露脸和录屏的知识型创作者

## 注意

这是 Mac 优先的模板。Windows / Linux 用户也可以参考使用，但摄像头、屏幕捕获和硬件编码器可能需要在 OBS 里手动重新选择。

本模板不会包含作者本人的摄像头 ID、屏幕 UUID 或本地绝对路径；安装脚本会在本机生成对应配置。
