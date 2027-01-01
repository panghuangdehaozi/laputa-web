# 参与改进 · Contributing

欢迎提交可复现的问题、操作体验建议、性能对比和代码改进。请先阅读[学习与交流许可](LICENSE)和[素材说明](ASSETS.md)。安全问题使用[私下反馈渠道](SECURITY.md)。

## 报告问题

1. 说明使用的是[线上版本](https://laputa.yaolei.work/)、本地预览还是离线 HTML，附上版本号或提交编号。
2. 给出最短复现路线，例如「启程 → 旅图 → 北港泊岸 → 战舰升起时按 G」。说明预期和实际结果。
3. 附浏览器、系统、画质和设备信息。手机问题请注明横竖屏、屏幕方向锁定和全屏状态。相机问题可附取景码。删除日志中的账号、令牌和个人路径。

## 提交修改

在自己的工作分支修改代码，向本项目的 `main` 提交拉取请求。请描述改动目的、复现步骤和实际运行过的测试。修改画面时，尽量用相同机位、天气和画质提供对比图。

使用 Node.js 22，在仓库根目录执行 `npm ci`。网页预览见 [README](README.md)，专项测试和性能测量见[开发手册](docs/development.md)。

| 改动范围 | 建议验证 |
| --- | --- |
| 构建、交互、公共模块 | `npm test`，会重新构建网页并在临时目录验证离线声明 |
| 建城、光照、缓存和步道 | 追加 `npm run test:city`，比较不同线程数量下的结果 |
| 控件、加载、摄影、触摸操作 | 安装 Chrome 后执行 `npm run test:browser`，触屏改动尽量补充真机结果 |
| 经典版 | `npm run build:classic`，检查后执行 `npm run build` 恢复当前网页 |
| 文档 | 预览中英文首页，检查相对链接、图片和命令是否可用 |

请只提交你有权贡献的内容。新增组件或素材时标明来源、修改和许可条件。保留现有署名，不提交本机构建输出、私密配置、录屏和调试日志。

## In English

Read the [study license](LICENSE) before contributing. For bug reports, include the build, browser, device, steps and expected result. For mobile issues, mention orientation and fullscreen state. Please redact private data.

Submit focused pull requests to `main`. Use Node.js 22 and run `npm ci` followed by `npm test`. For geometry changes, also run `npm run test:city`. For UI changes, use Chrome and `npm run test:browser`. Describe what you verified and any gaps. Keep attribution intact and supply the origin and license for new dependencies or assets.
