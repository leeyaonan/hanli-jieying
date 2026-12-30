# 红绫飞毯 v001

默认使用双面织绣版。启动本地服务后，在主场景地址后加 `?t=4.7` 看起飞，按 `2` 环绕。加 `?t=4.7&carpet=original` 可切回初版程序纹样并跳过五张运行图的请求。

本目录的五张 PNG 来自本项目的红绫飞毯 v001 精修稿，使用曲线针脚、分层绣纹和高度场离线制版。图案参考动画中的飞行法器，背面和延展部分按造型推定。仅用于本项目，素材不随程序代码授予 MIT 许可，详见[素材说明](../README.md)。

| 文件 | 用途 |
| --- | --- |
| [silk.png](v001/silk.png) | 底绸，sRGB |
| [zones.png](v001/zones.png) | 曲线、金饰、针面 |
| [stitch.png](v001/stitch.png) | 绣线切线法线 |
| [params.png](v001/params.png) | 粗糙度、金属度、灵光权重 |
| [weave.png](v001/weave.png) | 细织纹，横纵重复 0.48 × 0.55 米 |

[轨道](../../src/effects/carpet.js)沿用原剧情时钟。毯宽 3.15 米，常长 5.25 米，完全展开为 10.66 米。前四张图从迎风端向尾部按弧长寻址，统一关闭纵向翻转。[织绣、曳芒和晶尘](../../src/effects/carpet/brocade.js)与深度投影共用[曲面位移](../../src/effects/carpet/drape.glsl)。[中线](../../src/effects/carpet/spine.js)按绝对时间重算，进度条可以倒拖。

人物鞋底与光带避让点用 `rug.gel` 的局部坐标。两脚的 `rug.contact.L/R.value` 分别存放跟、掌的 XZ，`rug.contact.strength.value` 控制接触影。精修版的 `rug.u.uAvoid.value` 为人物支撑点 XYZ 与毯面缩放。初版对照没有该统一量。
