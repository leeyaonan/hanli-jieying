# 韩立结婴 · 慕沛灵视角

![开篇，慕沛灵乘红毯掠过落云宗的瀑布与云海](docs/images/cover.jpg)

**五分钟，五种视角，一场发生在落云宗上空的天地异象。** 从慕沛灵眼中望出去，先是毯边掠过的山尖，接着是逆风而来的灵潮。等你走到观礼台，抬头就能看见韩立在云中结印。

[本地运行](#本地运行) · [画面与时间点](#画面与时间点) · [操作](#操作) · [改一处试试](#改一处试试) · [模型与贴图](assets/README.md) · [静态部署](#静态部署) · [参与开发](CONTRIBUTING.md)

这是《凡人修仙传》的非官方同人项目。场景由 **Three.js、WebGL 2 和 GLSL** 实时绘制。你可以在同一秒切换镜头，绕到人物侧面看动作，也可以落地后自己走上观礼台。全程无需视频文件、后端服务或建模平台账号。

## 本地运行

推荐 Node.js 22.12 或更新的 22.x、npm 10 和开启硬件加速的桌面浏览器。五个模型已随仓库提供，直接用普通 Git 克隆即可。

```sh
git clone https://github.com/leeyaonan/hanli-jieying.git
cd hanli-jieying
npm ci
npm run dev -- --port 5173 --strictPort
```

打开 [主场景](http://127.0.0.1:5173/)，等待资源加载，点击「进入」或按回车。想先看高潮，可以[从结印前开始](http://127.0.0.1:5173/?t=206.9)。本页的本机链接需先启动开发服务。

> **公开版的声音与题字**　浏览器合成风声、人群、雷鸣和拨弦配乐，台词以字幕呈现，片尾用本机中文字体排版并化作粒子。仓库不含原片、原声录音、歌曲和原片题字截图。想加入自己的版本，请看[音轨时间表](assets/audio/README.md)和[七幅题字的制作方法](assets/calligraphy/README.md)。

## 画面与时间点

以下均为公开版的浏览器实景。时间链接会在点击「进入」后跳转，地址中的 `?t=` 接播放秒数。

| [00:35 · 回眸](http://127.0.0.1:5173/?t=35) | [02:03 · 登台](http://127.0.0.1:5173/?t=123.4) |
|:---:|:---:|
| ![导演机位下，飞行中的慕沛灵](docs/images/flight2.jpg) | ![从弟子之间走向观礼台边缘](docs/images/court.jpg) |
| 按 `5` 看慕沛灵的近景和衣袂 | 按 `1` 回到人群，用 WASD 走近台沿 |

### [02:38 · 灵潮汇聚](http://127.0.0.1:5173/?t=158.32)

![金红与蓝紫两股灵气在山谷上空汇合](docs/images/sphere.jpg)

以远处的塔檐作参照，看左右两股灵气越过山脊、聚向同一点。再跳到 [03:03](http://127.0.0.1:5173/?t=183.3)，看光柱冲开云层。

### [03:44 · 法相长啸](http://127.0.0.1:5173/?t=224.5)

![韩立仰首展臂，青光穿过云海，山脊与楼阁留在前景](docs/images/release.jpg)

| [03:31 · 结印](http://127.0.0.1:5173/?t=211.4) | [04:09 · 天光](http://127.0.0.1:5173/?t=249.6) |
|:---:|:---:|
| ![闭目结印时的正面轮廓和手势](docs/images/seal.jpg) | ![从弟子身后仰望日轮中的法相](docs/images/sun.jpg) |
| 主观机位看指尖、眉眼与背光 | 按 `5` 看法相与观礼弟子的尺度 |

[04:34 起](http://127.0.0.1:5173/?t=274.48)，云海重新亮起来。让最后一行字在风里散尽，记得留意右下角。

## 操作

|按键或操作|作用|
|---|---|
|`1` / `2` / `3` / `4` / `5`|慕沛灵、环绕、近景、远景、导演|
|鼠标移动或拖拽 / 滚轮 / `F`|环顾、调节环绕距离、视线回正|
|`W A S D` / `Esc`|落地后行走、释放鼠标以拖动进度条|
|空格 / `R` / `[` 与 `]`|暂停或继续、重播、减速或加速|
|`T` / `B` / `M`|字幕、配乐、总静音|
|`Q` / `H` / `?`|切换画质、隐藏界面、查看操作与章节跳转|

部分镜头有快速飞行、闪光和镜头震动。可以用空格暂停或按 `?` 跳到下一章。

## 改一处试试

**第一次建议从光轮下手。** 打开[法相独立打样页](http://127.0.0.1:5173/src/sandbox/faxiang.html)，拖动旋转、滚轮缩放。按 `G` 展开参数，找到「背光 · 光轮与虹弧」，把「半径」`corona.radius` 从 `0.826` 改为 `0.95`，看看光轮与肩线之间的距离。`V` 可轮换能量体、无流纹和黑剪影。`R` 回到原机位。

![独立法相打样页，右侧面板可以调整材质、光轮、灵息、云海和镜头](docs/images/lab.jpg)

点击「导出参数」，用下载的 JSON 替换 [src/data/faxiang_params.json](src/data/faxiang_params.json)，再回主场景检查。打样页使用独立的 53.92 秒时间轴，主场景另有镜头节奏和第一人称反应。

|想改什么|从哪里开始|
|---|---|
|脸型、手指、发束|[模型与 Blender 编辑指南](assets/README.md) · [法相材质](src/shaders/spirit.frag.glsl) · [手掌](src/characters/palm.js)|
|飞毯、引酒、袖口|[飞毯](src/effects/carpet.js) · [酒液](src/effects/wine.js) · [手势](src/data/gestures.json) · [衣袖](src/characters/sleeves.js)|
|千峰、观礼台、弟子位置|[山体](src/scene/terrain.js) · [观礼台](src/scene/court/) · [群像](src/characters/gathering.js)|
|冲天光柱、灵潮、长啸收势|[光柱](src/effects/column.js) · [灵潮](src/effects/fusion.js) · [收势](src/characters/recovery.js)|
|机位与节奏|[第一人称与环绕](src/camera/eyes.js) · [导演镜头](src/camera/director.js) · [剪辑表](src/data/timeline.json)|
|配乐、字幕与片尾|[合成旋律](src/sound/strings.js) · [台词](src/data/dialogue.json) · [七幅题字](src/data/afterword.json) · [消散](src/effects/afterword.js)|

剪辑表把五章分为 81 段。改变节奏可以先调 `shots[].duration` 或 `stages[].rate`。`from` 和 `to` 使用连续的 25 帧时间轴，`source` 只用于记录参考帧。改动后检查[播放与声音映射](src/timeline/score.js)，尤其是对白、光波和尾声交接处。

## 静态部署

```sh
npm ci
npm run check:assets
npm run build
npm run preview -- --port 4173 --strictPort
```

在 [4173 端口](http://127.0.0.1:4173/) 确认生产构建。预览命令用于本机验收。线上只需把 **`dist/` 里的内容** 放到静态目录，保留子目录结构。构建使用[相对路径](vite.config.js)，可以挂在域名根目录，也可以挂在 `/hanli/`。

```text
dist/
├── index.html                 主场景
├── assets/                    带哈希的 JS、CSS、模型和贴图
└── src/sandbox/faxiang.html   独立调参页
```

例如使用 Nginx，将构建结果放到 `/var/www/site/hanli/` 后，在已有的 `server` 块中加入以下配置。路径按自己的站点修改。

```nginx
location = /hanli {
    return 301 /hanli/$is_args$args;
}
location /hanli/ {
    root /var/www/site;
    index index.html;
    try_files $uri $uri/ =404;
}
```

- 访问 `/hanli/`、`/hanli/?t=206.9` 和 `/hanli/src/sandbox/faxiang.html`。缺失的模型应返回 404，避免整站重写把首页 HTML 交给模型加载器。
- 检查服务器 MIME 映射。JS 和 CSS 要返回正确的脚本和样式类型，GLB 建议使用 `model/gltf-binary`，自配 Ogg 使用 `audio/ogg`。两份 HTML 应及时更新，带哈希的资源可以长期缓存。
- 建议先上传新资源，再更新两份 HTML，等旧缓存过期后清理旧资源。不要上传工作目录、`node_modules/`、自用素材或开发服务。加入自备音轨、字图后要重新构建并检查发布范围。

## 常见问题

**卡在加载页**　通过 HTTP 打开，避免双击 HTML。检查浏览器 WebGL 2 和硬件加速，再看网络面板里五个 GLB 是否成功返回。执行 `npm run check:assets` 可检查模型结构。

**帧率偏低**　先按 `Q` 降低画质。也可将 [config.json](src/data/config.json) 的 `quality` 改为 `1` 或 `0`，保留 `dynamicResolution: true`。

**想提交改动**　请看[贡献指南](CONTRIBUTING.md)，里面有浏览器检查命令和建议对比的镜头。

## 致谢与许可

致敬《凡人修仙传》原作及动画制作团队。本项目由爱好者独立制作，与官方无隶属关系。感谢 Three.js、Vite、lil-gui、Meshoptimizer 和 Blender 等开源工具。

仓库中的原创程序代码和工具采用 [MIT 许可](LICENSE)。角色、故事、模型、贴图、字幕和示例画面不随代码授予 MIT 许可。关于素材来源及使用范围，请阅读[素材说明](assets/README.md)。
