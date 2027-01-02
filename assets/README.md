# 素材与模型编辑

[回到项目](../README.md) · [原声音轨与替换方法](audio/README.md) · [片尾题字与替换方法](calligraphy/README.md) · [提交修改](../CONTRIBUTING.md)

![慕沛灵乘毯穿过云海，环绕机位](../docs/images/ride.jpg)

## 目录里有什么

首页使用六份 GLB，构建后合计约 182.42 MiB，法相状态表和流迹另占约 74.76 MiB。带 `?t=` 的正片入口跳过冯公子，只使用五份。角色基础造型使用 Tripo Studio 制作，经过 Blender 和项目脚本处理。所有数值按文件内网格合计，弟子的近、远两档只显示其中一档。

|文件|三角面|关节|在场景中的用途|
|---|---:|---:|---|
|[mu_v004.glb](models/mu_v004.glb)|576,634|164|慕沛灵 v004 轻量导出。序章、正片与第一人称共用，[动作](../src/characters/mu-motion.js)和[模型](../src/characters/mu.js)分开维护|
|[feng_v005.glb](models/feng_v005.glb)|25,591|98|冯公子 v005，六段序章动作，见 [feng.js](../src/prologue/feng.js)|
|[faxiang_v034.glb](models/faxiang_v034.glb)|392,062|188|法相 v041 的基础模型，含 FX29 台前表演、FX28 导演表演和 48 张贴图|
|[faxiang.glb](models/faxiang.glb)|99,920|138|初版打样页与 `?faxiang=original` 对照入口，带 Manifest 动画，见 [manifestation.js](../src/characters/manifestation.js)|
|[crowd_m.glb](models/crowd_m.glb)|168,481|—|男弟子 v003，M01 至 M04，见 [gathering.js](../src/characters/gathering.js)|
|[crowd_w.glb](models/crowd_w.glb)|75,990|—|女弟子 v001 月白和 v007 青衣，站位见 [attendance.json](../src/data/attendance.json)|
|[jade_flask.glb](models/jade_flask.glb)|66,380|—|青玉酒葫芦 v001，举壶、托壶和酒线|

**韩立法相 v034**　来自本项目在 Blender 中制作的「金簪校直」运行导出，保留独立的台前抬首和导演动作、结印指节与指尖修整。模型已用项目的 Meshopt 工具无损打包，构建时直接复用。两条动作各 1,348 帧，按 25 帧每秒取样。制作时间从第 156 集 F18487 数起，正片按 S125 至 S136 的剪辑速度播放。F18772 对应片内 11.40 秒、正片 208.45647 秒。

[状态表](faxiang/v034/state.json)提供两组眼睑、风场和流迹索引，[流迹](faxiang/v034/trails.bin)与模型采用同一版本。三者连同[着色器和粒子](../src/characters/faxiang/)成套使用。单独在模型查看器中打开 GLB，只能看到原色和骨骼动作。替换时同步检查源摘要、传输长度与动作约定，详见[资源检查](../tools/check-assets.mjs)和[加载器](../src/characters/asset.js)。

上一次采用的 [v029 模型](models/faxiang_v029.glb)和[配套文件](faxiang/v029/)留作回退，不随正片构建。还原时需同时使用该版的运行代码。

**青玉酒葫芦 v001**　[独立道具](models/jade_flask.glb)有 66,380 个三角面、10 个网格和 3 张内嵌贴图。在 Blender 中沿用[原来的轮廓和握姿](../src/data/flask.json)制作，装饰参考动画第 156 集。主场景默认使用 v001，添加 `?flask=original` 可回看程序生成的初版。道具以米为单位，束腰中心为原点，壶口朝 +Y。所有部件共用局部坐标，出酒点在 Y = 0.0938 米处。修改时可直接在 Blender 中导入独立 GLB，保留原点和材质，导出前应用部件变换。

**红绫飞毯 v001**　[五张贴图](carpet/v001/)供[飞毯材质与形变](../src/effects/carpet/brocade.js)使用。添加 `?carpet=original` 可回看初版。酒液由 [wine.js](../src/effects/wine.js) 生成，手与葫芦接触使用 [jade-contact.png](models/jade-contact.png)。

**人物**　[加载器](../src/characters/asset.js)只解析一次慕沛灵模型。序章与正片独立驱动骨架、表情和材质，共享几何与贴图。初版的 [全身](models/mupeiling.glb)、[手臂](models/mupeiling_arms.glb)与[表情图](models/mu-expression.png)保留供追溯，不进入发布包。

## 示例 · 在 Blender 里微调初版法相

用 [shape.py](../tools/shape.py) 生成干净的静态网格，移动顶点后写回原模型的**副本**。在项目根目录执行，已用 Blender 5.2.1 测试。若命令行找不到 `blender`，请换成 Blender 可执行文件的完整路径。直接运行网页无需安装 Blender 或 Python。

**1　导出可编辑网格**

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/shape.py -- export faxiang
```

打开 `assets/editable/faxiang.blend`。选择 `faxiang_0`，按数字小键盘 `1` 切正面、`Tab` 进编辑模式、`O` 开比例编辑。试着小幅移动两鬓轮廓，转到侧面检查，再保存。这里只有静态网格。动画和着色器需回网页看。

**2　把修改写入新文件**

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python tools/shape.py -- apply faxiang
```

输出在 `assets/editable/faxiang.glb`。脚本核对源文件摘要、顶点编号和三角面，更新移动的顶点及相邻法线，保留骨骼权重、动画和着色器数据。原文件不会被覆盖。再次导出或写入前，先移走上一次同名输出。

**3　接入和回看**

确认 `git status` 中原模型没有未保存的修改，备份后把新文件复制到 `assets/models/faxiang.glb`。在项目根目录运行 `npm run check:assets`，重启开发服务。用打样页的 `V` 看剪影，再从主页 `?t=211.4&faxiang=original` 和 `?t=251&faxiang=original` 检查结印与回望。回看长啸时注意头发、袖口和手指。满意后只提交替换后的 GLB 和必要代码。

- 这里的 `shape.py` 用于初版模型。请勿用于法相 v034、慕沛灵 v004、冯公子 v005、重制弟子或独立葫芦。
- 此工具适合**保持拓扑的局部调整**。请保留对象名、顶点顺序和 `source_id`，不要合并顶点、重拓扑、应用细分或使用动态拓扑雕刻。不要对对象整体做变换。它不负责重绑骨架或重做动画。
- 要重做骨骼动画，可以从原 GLB 直接导入 Blender。普通导出可能改动顶点属性与骨骼备注，需单独迁移或适配项目代码。`check:assets` 只检查必要结构，仍需看实际动画。

## 替换模型时需要保留什么

原 GLB 属性名为大写，Three.js 加载后代码使用小写。备份放在 `assets/editable/`。

修改模型时请使用 `assets/models/` 下的原件。`dist/assets/` 中的文件经过无损压缩，每次构建都会重新生成。替换原件后执行 `npm run build` 和 `npm run check:dist`，确认压缩后再解码的数据与新原件完全一致。

|对象|自定义顶点属性与约定|
|---|---|
|法相 v034|`_FX`、各组 `JOINTS_n` 与 `WEIGHTS_n`、分件标记 `part` 和 `sets`、骨骼名 `bone`、形态键与双动作。保留资产的 `extras.source` 及帧数、帧率、时长。|
|初版法相|`_WEAVE`、`_FORM`、`_RELIEF`、`_PROFILE`、`_MOUTH`、`_CARVE`、`_FACETS`。保留 `CarpalR` 的 `guide`、`length` 和 `BendR1` 至 `BendR11` 的 `axial`。见 [掌部驱动](../src/characters/palm.js) 与 [顶点着色器](../src/shaders/spirit.vert.glsl)。|
|慕沛灵|保留 164 个关节、22 张贴图和 23 段动作的编号与顺序。[序章](../src/prologue/takes.js)按编号取七段。GLB 已使用 Meshopt 压缩，构建不会再次压缩。|
|弟子|`_CAST`、`_CLOAK`、`TEXCOORD_0`、`COLOR_0`。保留节点的 `variant` 和 `level`。六份静态母版的摘要与转换方式见[离线转换脚本](../tools/prepare-disciples.mjs)。|

## 使用范围

项目为非官方同人练习。代码许可见 [LICENSE](../LICENSE)。模型、纹理、角色设定、音频、字幕、题字和示例画面不在代码许可范围内。请尊重原作与各素材权利人，独立再分发或用于其他作品前请自行确认授权。欢迎提交你有权分享的替换素材并注明来源。
