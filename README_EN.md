# Castle in the Sky · Laputa V3.5

**[Explore the city ↗](https://laputa.yaolei.work/)** · [中文](README.md) · [Controls in Chinese](docs/controls.md) · [What’s new](https://laputa.yaolei.work/#updates)

Walk beneath the great tree, glide from the ramparts or catch a rising airship at the north harbour. Three.js and WebGL 2 build the city in your browser on desktop and mobile.

[![Laputa above the clouds, with a tree towering over the stone terraces](docs/images/sky-city.jpg)](https://laputa.yaolei.work/)

> An unofficial fan project for **study and technical discussion only**. Rights to the original characters, settings and music remain with their holders. [Code license](LICENSE) · [Assets and credits](ASSETS.md)

## Your first flight

The interface is in Chinese. Select **启程** to enter. Press **O** to start a tour of 18 locations. At the sixth stop, watch the fish swim under a submerged bridge and press **V** to frame a photo.

| Beneath the water garden | Sunset above the clouds |
| :---: | :---: |
| ![Fish under a submerged arch](docs/images/underwater.jpg) | ![The floating city at sunset](docs/images/sunset.jpg) |

| Action | Desktop controls |
| --- | --- |
| Walk and look around | **WASD** to move, drag to look, **Shift** to run, **Space** to jump |
| Fly | **G** to board or leave the aircraft, **Q / E** to descend or climb |
| Explore | **M** for the map, **C** to switch leaders, **T** to interact, **H** for help |
| Take a picture | **V** to frame, **K** to save a PNG, **O** for the guided tour |

## On a phone

Use the left joystick to move, drag on the right to look around and pinch to zoom. **横屏** switches to landscape even with rotation locked. **全屏** toggles fullscreen separately. Tap the compass to open the map, select **沉城水庭** and tap **乘风前往** to visit the water garden.

<table>
  <tr>
    <td width="30%"><img src="docs/images/phone-portrait.jpg" width="100%" alt="Portrait view with a walking joystick"></td>
    <td width="70%"><img src="docs/images/phone-landscape.jpg" width="100%" alt="Landscape view with run and jump controls"><br><img src="docs/images/phone-map.jpg" width="100%" alt="Landscape map showing the tower and water garden"></td>
  </tr>
</table>

[Portrait](docs/images/phone-portrait.jpg) · [Landscape](docs/images/phone-landscape.jpg) · [Map](docs/images/phone-map.jpg) · Captured from the local V3.5 build using Chrome touch emulation.

## Run locally

Use Node.js 22, npm and a WebGL 2 browser. If you already have the source, start with `npm ci` in the repository root.

```sh
git clone https://github.com/panghuangdehaozi/laputa-web.git
cd laputa-web
npm ci
npm run build
npm run preview
```

Open [localhost](http://127.0.0.1:4173/). Rebuild and refresh after editing. For an offline copy, run `npm run build:offline` and open `00_拉普达外观.html` directly.

## Read the code

| Topic | Starting points |
| --- | --- |
| Procedural geometry and workers | [City worker](v2/造城线程.js), [model assembly](v2/模型.js), [terrain cache](v2/地形缓存.js) |
| Movement and flight | [Walkers](v2/旅人/), [aircraft](v2/航行/) |
| Water and weather | [Shorelines](v3/水系.js), [swimming](v3/水庭漫游.js), [seasons](v3/四时.js) |
| Camera and photo sharing | [Tour stops](v3/镜头/游程.js), [photo mode](v3/镜头/摄影.js) |
| Distribution | [Web build](tools/pages.cjs), [standalone export](v2/构建.cjs) |

Run `npm test` for the web build, offline notices and regression suite. Use `npm run test:city` to compare worker counts. The optional `npm run test:browser` suite needs Chrome. Set `CHROME_PATH` to use a specific executable.

## Contributing

You may study the code, modify it locally and submit improvements to this project. The [study license](LICENSE) does not grant commercial use or general redistribution rights. Third-party components retain their own licenses.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Architecture (中文)](docs/architecture.md) · [Development (中文)](docs/development.md) · [Notices](CREDITS.txt)
