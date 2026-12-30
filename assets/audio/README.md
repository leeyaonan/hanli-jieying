# 原声音轨与替换方法

## 互动序章

[相遇对白](prologue/encounter.mp3)包含第 156 集的九段对白。[时序数据](prologue/encounter.json)用于同步字幕和口型。[对话逻辑](../../src/prologue/encounter.js)处理掌击打断及后续台词。开场心念只显示文字。[掌击与衣风](prologue/palm.mp3)及[喝彩](prologue/cheer.mp3)来自 Sound 生成的音效。进入正片时序章声音淡出。这些音频均不在项目代码的 MIT 许可范围内。

## 正片

仓库随附四条从《凡人修仙传》动画剪辑的 Ogg Opus 音轨。点击「进入」后，播放器按时间轴同步录音，浏览器合成风声、人群和低频等环境音。混音见 [player.js](../../src/sound/player.js)。这些录音不在项目代码的 MIT 许可范围内。

替换时，把自己录制或有权使用的 Ogg 音频按下表命名，放在当前目录。文件名区分大小写，重新启动开发服务或重新构建后生效。片头未说话的时间也要留在台词轨里。各时间按默认 300 秒剪辑计算。

|文件名|起点|长度|用途|
|---|---:|---:|---|
|[dialogue.ogg](dialogue.ogg)|0 秒|274.48 秒|对白播放到约 224 秒，文件保留后段空白|
|[music.ogg](music.ogg)|0 秒|274.48 秒|正片配乐|
|[afterword.ogg](afterword.ogg)|273.28 秒|26.72 秒|片尾歌曲，与正片配乐重叠 1.20 秒|
|[ascent.ogg](ascent.ogg)|181.50 秒|4 秒|冲天光波，包含起势|

- 两条配乐都缺省时启用合成旋律。一旦提供其中一条，就按录音模式播放，另一条留空的时段只有环境声和其他已提供的轨道。建议在音频文件中做好交叉淡入淡出。
- `B` 控制配乐，`M` 控制总声音。建议检查 03:03 的光波、04:33 的交接处和跳转后的同步。选用目标浏览器支持的音频编码。
- 调整剪辑时参见 [时间映射](../../src/timeline/score.js)、[轨道时长](../../src/data/recording.json) 与 [音轨入口](../../src/sound/dialogue.js)。替换台词时也检查 [字幕](../../src/data/dialogue.json)、[压低环境声的时段](../../src/data/speech.json) 和 [口型数据](../../src/data/voice.json)。
- Git 跟踪上表的四个文件，其他 Ogg 仍默认忽略。替换后运行 `npm run build` 和 `npm run check:dist`，检查入口脚本和四条音轨。提交前请确认使用范围。
