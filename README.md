# 随时随地胡

[下载单文件游戏](https://github.com/Junjunww/SuishiHu/raw/refs/heads/main/SuishiHu.html) · [下载随时作曲](https://github.com/Junjunww/SuishiHu/raw/refs/heads/main/HuStudio.html) · [下载完整源码 ZIP](https://github.com/Junjunww/SuishiHu/archive/refs/heads/main.zip)

下载 `SuishiHu.html` 后用浏览器打开就能和三位 AI 牌友打麻将。游戏、音乐、字体和图片都在这个文件里。单机对局、教学和复盘可以断网使用，无需注册。

An offline mahjong game with six rulesets, five AI levels, live coaching and hand reviews. Download **SuishiHu.html** and open it in a browser. The interface is in Simplified Chinese.

<img src="game/neon.webp" width="320" alt="霓虹夜城角色，绯刃、节拍、铁隼、紫蝠"> <img src="game/seasons.webp" width="380" alt="四种可切换的牌桌背景">

## 先打一局

1. 选择玩法。第一次玩可以从大众麻将和宝宝级开始。普通牌局随机洗牌，教学关卡有预设手牌。
2. 单击选牌，再点一次打出。需要帮助时点「提示」，或在牌局中打开「教学模式」。选择「详细讲解」可以看到建议出哪张、留下哪几张、接下来等什么。
3. 点「AI 对手」选择宝宝级、初级、中级、高级或大师级。点击对手头像，可以给下家、对家和上家分别设置均衡、快攻或防守风格。
4. 在「牌局记录」查看「过往牌局」和「练习建议」。浏览器允许本地存储时，最多保留最近 60 局。记录保存在当前浏览器，清除网站数据或移动本地文件可能影响读取。

| 玩法 | 本桌主要规则 |
| --- | --- |
| 大众麻将 | 零番起胡，支持七对和十三幺 |
| 四川麻将 | 换三张、定缺、血战到底 |
| 香港麻将 | 补花，三番起胡 |
| 日本立直 | 一役起和，立直、振听、宝牌和符数 |
| 广东推倒胡 | 不吃牌，自摸或抢补杠 |
| 台湾十六张 | 五组面子加一对将，按台计分 |

各地玩法采用游戏内的休闲桌规。详细计分以「玩法说明」为准。

## 换装与音乐

- 在「设置」里分别选择角色、牌具和背景。七套牌具、五种背景和十二个角色可以自由组合。「霓虹夜城」和「竹影山月」可以一起更换整桌角色、背景、牌具、音色和配乐。已有对局会保留。
- 「音乐」里可以试听《雨巷慢车》《绯焰祭》和《零点超速》，或分别选择「平时听」和「高潮曲」两份本地歌单。开启自动切换后，内置配乐在一向听时增加节奏，听牌和立直时叠加鼓点与和声。可以单独暂停音乐，继续听牌声。
- 「音效」里有白瓷、竹骨和霓虹三套牌声。可以分别调节牌声音量、清脆度、撞击力度和界面音量。拖动「牌声清脆度」后松开可试听落牌声。首次点击或触摸游戏后才会播放声音。
- 自选歌曲与导入的头像只在本页使用，刷新后需要重新选择。

## 随时作曲

打开 `HuStudio.html` 就能直接创作，也可以在牌桌的「设置 → 音乐 → 随时作曲」进入。两个文件都包含完整的作曲工具和麻将游戏，下载其中一个即可离线使用。网页版的作曲入口是 `/studio`。

1. 点击播放或按空格，听一遍《月台夜行》。从「灵感模板」可以换成吉他、电子或拨弦风格。点「作品 → 新建」可以从空白开始。
2. 在旋律轨上点格子添加音符，向右拖动可以延长，再点一次删除。点左侧音名或按数字键 1 至 8 试听。每小节有 16 格，每四格一拍。
3. 「一键伴奏」按旋律重新编写全曲的和弦、贝斯和鼓。按 ⌘ / Ctrl + Z 可撤销。选中音轨后，可调节明亮度、空间感、声道位置和音量，耳机图标可以单独试听。
4. 复制小节，再改动几个音，最多可以编排 32 小节。点「设为牌桌配乐」回到游戏。开启「随牌局改变音乐」后，带鼓点的作品会随牌局增加节奏层次。

浏览器允许本地存储时，草稿自动保存。「作品 → 保存一份」可保留最多 50 个版本。WAV 文件可直接播放，MIDI 可在其他编曲软件中打开，JSON 曲谱保留音色和调音设置。换设备或切换离线文件前，先导出 JSON，再从「作品 → 导入曲谱」打开。

## 可选的联网功能

**模型对手**　单机实战可从 DeepSeek、Claude、千问、Gemini 中选最多三位同桌。选定座位和模型后，输入自己的 [OpenRouter 密钥](https://openrouter.ai/keys) 并验证。每次模型决策都可能产生费用。密钥只保留在当前页面的内存里，请只在可信的版本中使用。

本地 HTML 直接向 OpenRouter 请求，托管版通过同站的 `/rival` 转发。模型收到该座位的手牌、桌面公开信息、难度和可选动作。连接失败、超时或回复无效时，改用本机 AI。教学关卡和好友房使用本机或房间内置的 AI。

**好友对战**　运行房间服务的网页版可通过「邀请好友」创建房间，复制链接给能访问该网站的朋友。单独打开 HTML 时无法创建联网房间。

## 修改与测试

使用 Node.js 24，不需要安装第三方依赖。下载源码并解压，在项目目录执行以下命令。

```sh
npm test
npm run build
```

修改 `game/` 下的源文件后重新构建，即可打开新生成的 `SuishiHu.html` 或 `HuStudio.html`。测试使用模拟模型回复，无需密钥。

| 文件 | 功能 |
| --- | --- |
| `game/mahjong.js` | 洗牌、牌型判断、计分和本机 AI |
| `game/rivals.js`、`game/seats.js` | 对手设置、模型请求、动作检查 |
| `game/coaching.js`、`game/study.js`、`game/review.js` | 提示、对局记录和复盘 |
| `game/song.js`、`game/composer.js`、`game/composer.css` | 随时作曲、调音台和音乐导出 |
| `game/score.js` | 三首原创立体声配乐和四阶段编曲 |
| `game/sound.js`、`game/effects.js` | 牌声、音乐播放和动画 |
| `game/art.js`、`game/studio.js`、`game/table.css`、`game/interface.css` | 牌面、角色、背景和界面 |
| `game/table.js`、`game/index.html` | 牌桌交互和页面结构 |
| `rooms.mjs`、`drizzle/0000_rooms.sql` | 房间服务和数据库结构 |

自建房间服务时，使用构建生成的 `dist/server/index.js` 作为 Worker 入口，绑定名为 `DB` 的 D1 数据库并运行 `drizzle/0000_rooms.sql`。网页和 `/room` 需要同源。托管版的 `/rival` 依赖身份验证服务注入的 `oai-authenticated-user-id`。自建服务时请接入自己的身份验证，移除客户端传入的同名请求头，或关闭该路由。

## 创作说明 · Creator’s note

做这张牌桌，是想在犹豫该打哪一张的时候，能停下来想一想，也能听听自己写的曲子。我把它作为个人兴趣项目来维护，供大家娱乐和学习，自己不作商业使用。

I wanted a mahjong table where I could pause over a tricky discard and play a tune I wrote myself. I maintain this as a personal, noncommercial project for play and learning.

以上是我的创作初衷。代码和字体的使用条件见下方许可。

This note describes my intentions as the creator. The licenses below govern the code and fonts.

## 许可

本项目采用 [MIT 许可](LICENSE)。内置字体 `game/serif.woff` 依照 [SIL Open Font License 1.1](game/font-license.txt) 分发。
