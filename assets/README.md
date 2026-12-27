# 素材与模型编辑

[回到项目](../README.md) · [原声音轨与替换方法](audio/README.md) · [片尾题字与替换方法](calligraphy/README.md) · [提交修改](../CONTRIBUTING.md)

![慕沛灵乘毯穿过云海，环绕机位](../docs/images/ride.jpg)

## 目录里有什么

主场景默认使用的六个二进制 glTF 2.0 文件合计约 29 MiB，直接随 Git 下载。角色基础造型使用 Tripo Studio 制作，经过 Blender 和项目脚本处理。这里保存的是网页实际加载的网格、绑定和顶点属性。完整效果还取决于运行时的动作、材质和灯光。

|文件|三角面|关节|在场景中的用途|
|---|---:|---:|---|
|[mupeiling.glb](models/mupeiling.glb)|116,548|32|慕沛灵全身、发束和衣袍，见 [mu.js](../src/characters/mu.js)|
|[mupeiling_arms.glb](models/mupeiling_arms.glb)|94,482|17|近景手臂，左右手共享网格、各自驱动，见 [sleeves.js](../src/characters/sleeves.js)|
|[faxiang.glb](models/faxiang.glb)|99,920|138|韩立法相，带 Manifest 动画，见 [manifestation.js](../src/characters/manifestation.js)|
|[crowd_m.glb](models/crowd_m.glb)|10,830|—|观礼男弟子，见 [gathering.js](../src/characters/gathering.js)|
|[crowd_w.glb](models/crowd_w.glb)|10,694|—|观礼女弟子，站位参见 [attendance.json](../src/data/attendance.json)|

**青玉酒葫芦 v001**　[独立道具](models/jade_flask.glb)有 66,380 个三角面、10 个网格和 3 张内嵌贴图。在 Blender 中沿用[原来的轮廓和握姿](../src/data/flask.json)制作，装饰参考动画第 156 集。主场景默认使用 v001，添加 `?flask=original` 可回看程序生成的初版。道具以米为单位，束腰中心为原点，壶口朝 +Y。所有部件共用局部坐标，出酒点在 Y = 0.0938 米处。修改时可直接在 Blender 中导入独立 GLB，保留原点和材质，导出前应用部件变换。下方 `shape.py` 只处理表中的五个角色文件。

两张 PNG 分别用于慕沛灵的[表情](models/mu-expression.png)与[握壶接触处](models/jade-contact.png)。初版葫芦、酒液、飞毯和山林由代码生成，可直接改 [flask.js](../src/characters/flask.js)、[wine.js](../src/effects/wine.js)、[carpet.js](../src/effects/carpet.js) 和 [terrain.js](../src/scene/terrain.js)。

## 示例 · 在 Blender 里微调法相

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

确认 `git status` 中原模型没有未保存的修改，备份后把新文件复制到 `assets/models/faxiang.glb`。在项目根目录运行 `npm run check:assets`，重启开发服务。用打样页的 `V` 看剪影，再从主页 `?t=211.4` 和 `?t=251` 检查结印与回望。回看长啸时注意头发、袖口和手指。满意后只提交替换后的 GLB 和必要代码。

- 命令末尾的 `faxiang` 可换成表中任意文件的主名，不带扩展名。全身模型会导出两个对象，保留两者。
- 此工具适合**保持拓扑的局部调整**。请保留对象名、顶点顺序和 `source_id`，不要合并顶点、重拓扑、应用细分或使用动态拓扑雕刻。不要对对象整体做变换。它不负责重绑骨架或重做动画。
- 要重做骨骼动画，可以从原 GLB 直接导入 Blender。普通导出可能改动顶点属性与骨骼备注，需单独迁移或适配项目代码。`check:assets` 只检查必要结构，仍需看实际动画。

## 替换模型时需要保留什么

[加载器](../src/characters/asset.js) 默认加载上表的五个角色文件和青玉酒葫芦，同一文件只解析一次，各实例独立驱动。原 GLB 属性名为大写，Three.js 加载后代码使用小写。备份放在 `assets/editable/`。

修改模型时请使用 `assets/models/` 下的原件。`dist/assets/` 中的文件经过无损压缩，每次构建都会重新生成。替换原件后执行 `npm run build` 和 `npm run check:dist`，确认压缩后再解码的数据与新原件完全一致。

|对象|自定义顶点属性与约定|
|---|---|
|法相|`_WEAVE`、`_FORM`、`_RELIEF`、`_PROFILE`、`_MOUTH`、`_CARVE`、`_FACETS`。保留 `CarpalR` 的 `guide`、`length` 和 `BendR1` 至 `BendR11` 的 `axial`。见 [掌部驱动](../src/characters/palm.js) 与 [顶点着色器](../src/shaders/spirit.vert.glsl)。|
|慕沛灵|`_PALETTE`、`_DRAPE` 和主体上的 `_REGISTER`。手臂使用 `_TONES`、`_DIGIT`、`_SHELTER`。见 [fabric.js](../src/characters/fabric.js)。|
|弟子|`_CAST`、`_CLOAK`、`TEXCOORD_0`。两种模型共用群像逻辑。|

## 使用范围

项目为非官方同人练习。代码许可见 [LICENSE](../LICENSE)。模型、纹理、角色设定、音频、字幕、题字和示例画面不在代码许可范围内。请尊重原作与各素材权利人，独立再分发或用于其他作品前请自行确认授权。欢迎提交你有权分享的替换素材并注明来源。
