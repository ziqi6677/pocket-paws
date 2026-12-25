# Pocket Paws 1.3.1 · 口袋爪爪

[下载 Mac 版（1.3.1）](https://github.com/ziqi6677/pocket-paws/raw/refs/heads/main/PocketPaws-macOS.zip) · 支持 macOS 12 及以上，兼容 Apple Silicon 和 Intel。

## 首次安装与打开

1. 下载并解压 `PocketPaws-macOS.zip`，把 `PocketPaws.app` 拖到「应用程序」文件夹，双击打开。升级前请先退出旧版。
2. 如果看到「Apple 无法验证 PocketPaws」的提示，点「完成」。本版尚未经过 Apple 公证，**请仅在确认下载来源可信后继续**。
3. 打开苹果菜单  →「系统设置」→「隐私与安全性」，向下滚动到「安全性」。找到「已阻止 ‘PocketPaws’ 以保护 Mac」，点击右侧的 **「仍要打开」**。如果没有看到按钮，请先再次尝试打开应用。
4. 按系统提示验证身份并确认打开。看到桌面上的小猫或小狗后，把鼠标移到它身边就能看到工具栏。找不到宠物时，点击菜单栏爪印，选择「找回宠物」。

![macOS 隐私与安全性设置，PocketPaws 右侧的“仍要打开”按钮](macos-open-anyway.png)

无需关闭系统安全保护。如果提示应用已损坏或含有恶意软件，请停止打开。参阅 [Apple 官方说明](https://support.apple.com/zh-cn/102445)。

<details><summary>核对 1.3.1 下载包的 SHA-256</summary>

`49124b8abcca6d71f2e6dbfa26e886e61efed15a9dfc513861e6aa94343d998f`

</details>

## 直接体验
打开 index.html 可在浏览器试用，保持同目录的 JavaScript 和猫狗图片。网页版只能在页面内移动。点宠物摸摸，拖动移动，右键或点更多切换猫狗、散步开关。浏览器后台可能延迟计时。

## 与模型聊天
点「聊天」，填写可信服务商的 API 地址（含版本路径，例如 https://example.com/v1）、完整模型 ID 和可选的 API Key，点「开始聊天」。自动追加 /chat/completions，也可以填写完整接口。接口须支持非流式 Chat Completions 并返回 choices[0].message.content。模型服务可能计费。
本机兼容服务可在 Mac 版尝试 http://127.0.0.1:11434/v1，填写本机实际安装的模型 ID。浏览器端需要服务商允许站点跨域访问，HTTPS 页面也可能限制本地请求。建议使用临时限额密钥，勿输入共享生产密钥。
聊天直接联系指定服务，附带角色设定和最近 5 轮聊天。模型不能操作电脑。关闭面板仍保留对话，模型设置中点清空即可删除本次配置和记录。退出或刷新后丢弃。服务商的数据处理方式由其决定。

## 本地助手
点「助手」输入「专注25分钟」「10分钟后提醒我喝水」「取消提醒」。计时支持 1 秒至 24 小时。Mac 版支持「打开日历」「打开备忘录」「打开计算器」。退出后计时清空。
久坐关怀默认关闭。Mac 版开启后读取闲置秒数，离开约 3 分钟后休息，回到电脑时迎接，持续活跃约 50 分钟后提示起身。指针位置和闲置时长不发送给模型。

## Mac 构建与发布
支持 macOS 12 及以上，Apple Silicon 和 Intel。安装 Xcode 命令行工具后运行 sh build.command。输出 build/PocketPaws-macOS.zip。无证书时仅本地 ad hoc 签名，无法通过互联网下载时的 Apple 开发者验证。可使用网页版。不要全局关闭 Gatekeeper。
正式发布需在钥匙串中安装 Developer ID Application 证书和私钥，使用 xcrun notarytool store-credentials 配置公证凭据。设置 DEVELOPER_ID 为签名身份、NOTARY_PROFILE 为钥匙串配置名称后运行 sh build.command。脚本会签名、提交公证、装订票据并检查 Gatekeeper。未通过时不会生成新的发布包。不要将凭据写入源码。
