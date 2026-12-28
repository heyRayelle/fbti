<img width="1344" height="756" alt="image" src="https://github.com/user-attachments/assets/b1aee85d-4da9-46a9-a26d-489b68c9b7c7" /># FBTI · Football Fan Personality Test

原创足球球迷人格测试网站（v0.3）：24 种球迷人格（22 种主类型 + 2 个人蜜分支）× 六维看球模型（`Si` 队魂黏性、`Ti` 战术脑洞、`Ne` 抽象乐子、`Te` 血压火力、`Fe` 群居热度、`Se` 松弛享乐）。

纯静态浏览器应用，零后端、零登录、零依赖；所有作答与图鉴解锁进度仅保存在本地浏览器 `localStorage`，不上传任何答案。

似辱似串，似真亦假，就在这样炮火连天且串子满天飞的氛围里，让我们来体验一把足球人格的自我测验：https://fbti24.com


题型及人格均为本人原创，仅供娱乐参考:)。如有意见建议欢迎提出，或者联络我：https://weibo.com/u/7430478935

## 本地预览

无需安装前端依赖，项目根目录运行：

```sh
python3 scripts/serve.py
```

然后在浏览器访问 `http://127.0.0.1:5173`。端口冲突时可加 `--port 5174`。

## 构建与测试

校验所有 JSON 题库、规则与图片资源并生成静态构建产物 `dist/`：

```sh
python3 scripts/build.py
python3 scripts/serve.py --dist --port 5174
```

如本机安装有 Node.js，可运行算法与进度回归测试：

```sh
npm test
```

## 项目结构

```text
├── index.html                 网页入口
├── content/                   可编辑中文文案与内容库
│   ├── site.json              首页、导航、答题与分享卡片文案
│   ├── questions.json         43 道 v0.3 题目及选项文案
│   ├── personalities.json     22 类 + 2 分支介绍、配图与主题色
│   └── dimensions.json        六维看球模型与四档评语
├── styles/
│   ├── tokens.css             颜色、字体、间距全局变量
│   ├── main.css               全站布局、组件与手机适配
│   └── personality.css        图鉴、详情与结果卡统一排版
├── assets/
│   ├── favicon.svg            站点图标
│   └── characters/            24 个原创低多边形角色 PNG 形象
├── src/
│   ├── app.js                 路由、视图与交互
│   ├── discovery.js           本地图鉴解锁记录
│   ├── share.js               1080 × 1560 PNG 分享卡片生成
│   └── logic/
│       ├── rules.json         人格计分与条件分支规则
│       ├── dimension-rules.json 六维雷达计分规则
│       ├── engine.js          与文案解耦的计分引擎
│       └── session.js         题序随机、进度保存与版本校验
├── scripts/                   本地预览服务与静态构建脚本
└── tests/                     计分引擎、进度与图鉴回归测试
```

## 主要功能

- **首页与图鉴悬念**：完成一次测试前图鉴锁定；完成后解锁完整 24 种人格图鉴并在首页展示预览。
- **动态答题流程**：41–43 题（38 道共同题 + 条件分支），单选/量表自动前进，支持返回修改、跨标签页同步与本机断点续答。
- **单一明确人格 + 六维画像**：覆盖彩蛋直通分支（`WOLF` / `LESE` / `NPC` / `LABU-BU`）、人蜜分支（`GOAT-R` / `GOAT-M`）与懂王称呼彩蛋（懂姐/懂哥/懂王），并输出六维雷达图与逐维解析。
- **结果保存与分享**：本地 Canvas 生成 1080 × 1560 PNG 分享海报；分享链接仅含人格 ID，不包含个人作答记录。
