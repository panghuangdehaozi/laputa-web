# 素材与第三方组件 · Assets and notices

[项目首页](README.md) · [学习与交流许可](LICENSE) · [完整署名](CREDITS.txt)

本项目是《天空之城》的非官方同人作品。学习许可仅适用于有权许可的原创代码。仓库随附的素材供识别项目依赖和核对来源使用。原作、素材和第三方组件保留各自的权利与许可条件。

## 从文件找到来源

| 文件 | 用途和来源 | 使用说明 |
| --- | --- | --- |
| [开屏插画](media/laputa-cover.webp)、[旧封面](media/cover.webp) | 开屏插画由原封面与城体渲染图经 ImageGen 局部编辑。[记录与提示词](v2/封面说明.md) | 未单独授予插画再使用权 |
| `media/*.webp`、`v2/素材/*.webp` | 纹理、封面和加载动画。网页和经典版各有一组输入 | 不随代码许可授权 |
| `media/*.bin`、`v2/素材/*.bin`、`v2/旅人/*.ao` | 场景体积数据、步道和角色光照等预计算输入 | 数据文件不随代码许可授权 |
| [旅人](v2/旅人/)、[园丁](v2/园丁.js)、[城体](v2/城体.js) | 场景和人物由程序生成 | 代码许可不包含对原作形象、设计或名称的授权 |
| `media/theme.mp3` | 《伴随着你》（君をのせて）器乐改编，原曲作曲久石让。项目未使用电影原声录音 | 原曲、编配和音色分别涉及不同权利，见下文 |
| [文档图片](docs/images/) | 云海与落日来自 V3.1 摄影样张，水下画面来自 V3 实景。三张手机图取自 V3.5 的 Chrome 触屏模拟 | 供展示项目功能使用，未单独授权再分发 |

## 音色与软件

- 钢琴使用 Alexander Holm 的 [Salamander Grand Piano v3](https://archive.org/details/SalamanderGrandPianoV3)，按 [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) 署名。选取部分琴键样本，调整了音高、力度、时长、空间和混音。
- 弦乐、木管、竖琴和钟琴使用 Sam Gossner 等人的 [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE)，标注为 CC0。音色许可不延伸到曲目。
- 浏览器使用 Three.js r170 和其中的 fflate 0.8.2，两者各自采用 MIT 许可。构建脚本从安装的 Three.js 包中读取原许可，fflate 的许可全文在 [CREDITS.txt](CREDITS.txt)。
- 源码内附的 glTF Validator 仅用于校验模型，随附 [Apache-2.0 许可](v2/工具/gltf-validator/LICENSE) 和 [第三方声明](v2/工具/gltf-validator/NOTICES)。
- 构建和测试工具的确切版本见 [package-lock.json](package-lock.json)。其许可文件随 npm 依赖安装。

## 核对构建结果

网页版将项目声明、音色署名、fflate 和 Three.js 许可写入 `dist/credits.txt`，本地预览时可访问 [credits.txt](http://127.0.0.1:4173/credits.txt)。独立 HTML 将同一文本写入文件内的注释，在源码中搜索 `Laputa Web Study License` 即可定位。测试会比较两个版本的声明。

## English summary

The [study license](LICENSE) covers eligible original code only. It grants no separate rights to the characters, designs, artwork, precomputed data, screenshots or soundtrack. The audio credits identify the arrangement and sample sources. The web build ships the notices at `/credits.txt`. The standalone HTML embeds the same text in a comment. Third-party components retain their own licenses.
