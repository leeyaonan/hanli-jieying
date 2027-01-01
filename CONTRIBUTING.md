# 一起打磨落云宗

[回到项目首页](README.md) · [模型编辑](assets/README.md) · [提交问题](https://github.com/leeyaonan/hanli-jieying/issues)

建议一次只调整一处。例如改法相的眉骨，可以固定在 `?t=211.4` 和 `?t=251`，用相同机位、画质和窗口大小各截一张图。再连播一遍，检查从闭目到睁眼的过渡。

## 提交之前

在自己的 Fork 上新建分支。使用 Node.js 22.12 或更新的 22.x，在仓库根目录执行以下命令。

```sh
npm ci
npm test
npm run check:assets
npm run build
npm run check:dist
npm run preview -- --port 4173 --strictPort
```

在另一个终端运行可选的浏览器检查。它使用本机 Chrome 或 Chromium 和独立临时配置，无需登录。运行环境要能使用 WebGL 2。

```sh
npm run smoke -- http://127.0.0.1:4173/ --retry
npm run smoke -- http://127.0.0.1:4173/ --original-flask
npm run smoke -- http://127.0.0.1:4173/ --original-faxiang
npm run test:faxiang
npm run test:clouds
npm run test:prologue
```

如果没有自动找到浏览器，请把环境变量 `CHROME_PATH` 设为可执行文件路径。也支持测试形如 `http://127.0.0.1:4173/hanli-jieying/` 的本地子路径，末尾保留斜杠。

- `check:dist` 会逐块解码比对七个模型，并核对法相状态和流迹、预加载、正片与序章声音、题字和飞毯贴图。
- `smoke` 通过正片时间链接加载五个 GLB，检查配乐、静音、字幕、画质、暂停、拖动进度条、跳转、机位和独立调参页。`--retry` 会各打断一次慕沛灵模型和 v029 流迹下载。`--original-faxiang` 检查初版回退，不应下载 v029 模型、状态或流迹。`--original-flask` 只取四个 GLB，跳过青玉酒葫芦。
- `test:faxiang` 自行启动本机开发服务，核对 12 镜的 1,348 个时间点、五机位采样、两层深度、片尾与倒拖。截图和记录默认写入 `qa-output/`。运行前请取消用于其他站点的 `TEST_URL`。
- `test:clouds` 自行启动本机开发服务。先取消 `TEST_URL`，再运行 `npm run test:clouds -- qa-output/clouds`。复拍 5.469 秒的云海、天空和山壁，在 9 处薄云检测原来的斜纹，检查画质与机位切换、青环、回流、暂停和倒拖。相同条件下再次跳回起点，要求画布像素一致。
- `test:prologue` 需要构建后的预览站，默认使用 4173 端口。通过 `TEST_URL` 可指定其他本机地址。检查从殿前进入、普通与蓄力出掌、对话、离开、起飞、倒拖与重播。此入口应加载六份模型，各一次。

|修改内容|建议检查|
|---|---|
|角色或动作|00:14 酒液与嘴的位置、02:03 行走路线、03:31 指尖和下颌、03:44 至 03:52 展臂与收势|
|光效或相机|01:42 光柱、02:38 灵潮、03:03 破云、04:09 背光。分别按 `1` 和 `5` 看近远景，再按 `Q` 看低画质。|
|时间轴和声音|从片头连续播放与中途跳转都试一次，切换倍速，留意 04:33 的音乐交接和 04:54 的文字消散。|
|片尾与排版|检查宽屏和窄窗口，最后一行文字要能看完，暂停再播放不应重置粒子。|

![题字随光点在云海中消散](docs/images/dust.jpg)

## 提交说明

- 写明复现时间、机位、操作、浏览器和画质。如果改动会影响性能，附上相同窗口尺寸下的前后数据。
- 优先附同机位对照图。改 GLB 时说明工具版本、三角面变化及保留的自定义字段。
- 请保留无需额外文件就能启动的路径。替换[现有音轨](assets/audio/README.md)或[片尾题字](assets/calligraphy/README.md)时请注明来源。不要提交视频源文件、其他原片截图、个人路径、密钥、服务任务编号、Blender 备份、缓存或构建目录。
- 只提交你有权分享的代码与资源。新素材请写明来源和使用条件，代码许可见 [LICENSE](LICENSE)。
