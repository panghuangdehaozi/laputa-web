# 天空之城 · 拉普达 V3.5

**[在线体验 ↗](https://laputa.yaolei.work/)**　·　[漫游指南](docs/controls.md)　·　[更新日志](https://laputa.yaolei.work/#updates)　·　[English](README_EN.md)

沿着石桥走进巨树庭园，跳下城墙滑翔，或驾驶双人鼓翼机去北港追一艘正在升起的战舰。Three.js 和 WebGL 2 在浏览器里生成整座城市，电脑和手机都能玩。

[![云海上的拉普达，树冠覆盖着层层石墙和拱廊](docs/images/sky-city.jpg)](https://laputa.yaolei.work/)

> 本项目是《天空之城》的非官方同人作品，**仅供学习与技术交流**。原作角色、场景和音乐的相关权利归各自权利人所有。[代码许可](LICENSE) · [素材与署名](ASSETS.md)

## 第一次进城

打开 [laputa.yaolei.work](https://laputa.yaolei.work/)，点「启程」。想先看一圈，按 **O** 开始 18 站自动游览。第 6 站会潜入沉城，等银鱼游过桥洞，按 **V** 就能停下来取景。

| 沉城水庭 · 桥洞里的银鱼 | 云海之上 · 背向落日 |
| :---: | :---: |
| ![阳光落在水下石桥和鱼群上](docs/images/underwater.jpg) | ![从城外回望落日中的拉普达](docs/images/sunset.jpg) |

| 想做什么 | 电脑操作 |
| --- | --- |
| 走动与环顾 | **WASD** 移动，拖动鼠标环顾，**Shift** 跑步，**空格** 跳跃 |
| 起飞与降落 | **G** 登机或下机，飞行时按 **Q / E** 下降或上升 |
| 探索与互动 | **M** 开旅图，**C** 换人，**T** 互动，**H** 查看指南 |
| 留下风景 | **V** 摄影，**K** 保存原图，**O** 自动游览 |

## 手机上怎么玩

左手推摇杆，右手拖动画面，双指缩放。点「横屏」可以在锁定屏幕方向时横向游玩。「全屏」可以单独开关。点右上角罗盘打开旅图，选中「沉城水庭」后点「乘风前往」。

<table>
  <tr>
    <td width="30%"><img src="docs/images/phone-portrait.jpg" width="100%" alt="手机竖屏，临云塔石径和左下角摇杆"></td>
    <td width="70%"><img src="docs/images/phone-landscape.jpg" width="100%" alt="手机横屏，左右分布的行走、跑步和跳跃控件"><br><img src="docs/images/phone-map.jpg" width="100%" alt="横屏旅图，临云塔和沉城水庭的位置"></td>
  </tr>
</table>

[竖屏漫游](docs/images/phone-portrait.jpg) · [横屏漫游](docs/images/phone-landscape.jpg) · [横屏旅图](docs/images/phone-map.jpg)　以上三张取自 V3.5 本地构建的 Chrome 触屏模拟。

## 在本地运行

准备 Node.js 22、npm 和支持 WebGL 2 的浏览器。已下载源码时，直接在仓库根目录从 `npm ci` 开始。

```sh
git clone https://github.com/panghuangdehaozi/laputa-web.git
cd laputa-web
npm ci
npm run build
npm run preview
```

打开 [本地预览](http://127.0.0.1:4173/)。修改源码后重新构建并刷新。想断网漫游，运行 `npm run build:offline`，双击根目录生成的 `00_拉普达外观.html`。

## 从哪里读代码

| 想了解的技术 | 建议入口 |
| --- | --- |
| 多线程怎样拼出一整座城 | [造城线程](v2/造城线程.js) 分配任务，[模型](v2/模型.js) 组装街区，[地形缓存](v2/地形缓存.js) 复用步道和光照 |
| 两人怎样并肩过桥、起飞和降落 | [旅人](v2/旅人/) 管理步态与同行，[航行](v2/航行/) 处理驾驶与登机 |
| 游泳、倒影和雨滴怎样对准同一片水 | [水系](v3/水系.js) 和 [水庭漫游](v3/水庭漫游.js) 共用岸线数据 |
| 怎样从自动游览切到手动摄影 | [游程](v3/镜头/游程.js) 定义机位，[摄影](v3/镜头/摄影.js) 接管镜头和分享 |
| 同一套源码怎样打包成网页和单文件 | [网页构建](tools/pages.cjs) 和 [离线构建](v2/构建.cjs) 共用界面与场景模块 |

详见 [架构导读](docs/architecture.md) 和 [开发手册](docs/development.md)。运行 `npm test` 会先构建网页，再检查资源、离线署名和场景交互。整城多线程一致性使用 `npm run test:city`，本机安装 Chrome 后可运行 `npm run test:browser`。

## 参与改进

欢迎为学习和技术交流在本地修改代码，向本仓库提交改进。自有代码采用[学习与交流许可](LICENSE)，未授予商用或任意再分发权。第三方组件保留各自的许可。

[贡献指南](CONTRIBUTING.md) · [安全反馈](SECURITY.md) · [版本记录](CHANGELOG.md) · [第三方声明](CREDITS.txt)
