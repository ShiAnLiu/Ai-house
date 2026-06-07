# AI 公寓生活模拟器

一个基于 DeepSeek API 驱动的虚拟 AI 生活模拟器。纯前端 H5 应用，像素风 Canvas 渲染，AI 在公寓中自主生活，与你对话互动。

---

## 快速启动

直接双击 `index.html` 用浏览器打开即可。

> 需要网络连接（调用 DeepSeek API），建议使用 Chrome / Edge。

---

## 操作说明

| 操作 | 效果 |
|------|------|
| 点击 AI 角色 | 打开/关闭聊天窗口 |
| 按 `Enter` | 打开/关闭聊天窗口 |
| 按 `Esc` | 关闭所有面板 |
| 右上角 ⚙️ | 打开设置面板，查看人格档案 |

---

## 时间与作息

- 游戏时间 **1 分钟 = 现实 1 秒**（可在设置调流速）
- 每周 7 天，工作日（周一~周五）上班

| 时段 | AI 行为 |
|------|---------|
| 🛏️ 23:00 - 07:00 | 强制回卧室睡觉 |
| 💼 09:00 - 17:00 | 强制去办公区上班（仅工作日）|
| 🆓 其他时间 | 完全自由，由 AI 自主决策 |

---

## AI 决策系统

每 **0.7 秒**调用一次 DeepSeek API（deepseek-v4-flash），根据以下信息决策：

- **环境感知**：当前位置、面朝方向、周围格子是什么（墙/家具/空地）
- **人格数据**：性格特质、喜好、习惯、口头禅
- **短期记忆**：最近 5 个场景事件
- **当前心情**：愉悦度、活力、探索欲

AI 遇到墙壁会立刻触发额外决策请求转向。

---

## 人格系统

`assets/personality.json` 定义了 AI 的性格：

```json
{
  "name": "小明",
  "age": 25,
  "job": "程序员",
  "traits": { "curiosity": 8, "activity": 6, "social": 4, ... },
  "likes": ["猫", "咖啡", ...],
  "dislikes": ["吵闹", "早起", ...],
  "habits": ["每周打扫", "睡前看书", ...],
  "catchphrases": ["嗯…让我想想", "有意思"],
  "backstory": "上海独居程序员，养了一只叫芝麻的猫..."
}
```

**人格修改规则**：
- 日常运行中人格完全不变
- 重大事件（连续 3 天工作问题、生病等）会触发 DeepSeek 自动重写人格
- 在设置面板 ⚙️ 可查看当前人格

---

## 支持的动作

| 动作 | 说明 |
|------|------|
| 🚶 walk | 平滑移动（带步伐动画）|
| 🪑 sit | 在沙发/椅子前坐下 |
| 🛏️ sleep | 躺下睡觉（显示 zzz）|
| 👀 look_around | 原地环顾四周 |
| 💭 think | 头顶出现思考泡泡 |
| 📖 read | 在书架旁阅读 |
| 🍳 cook | 在灶台前做饭 |
| 🚪 open_door | 开门 |

---

## 房间布局

- **客厅**（右上区域）：沙发、电视、窗户
- **卧室**（左侧中部）：床、书桌、书架
- **厨房**（右侧中下）：灶台、冰箱、餐桌
- **走廊**（中间竖条）：连接各房间
- **阳台**（右下区域）
- **办公区**（右下部）：工作日 9-17 点在此上班

---

## 配置

### 更换 API Key

编辑 `js/api.js` 第 2 行：

```javascript
const API_KEY = "你的DeepSeek API Key";
```

### 调整决策频率

编辑 `js/main.js` 第 21 行：

```javascript
decisionInterval: 700,  // 毫秒，默认 700ms
```

---

## 项目结构

```
h5/
├── index.html          入口页面
├── css/style.css       样式
├── assets/
│   ├── personality.json     AI 人格定义
│   └── images/              Kenney 像素素材
└── js/
    ├── main.js          主循环 + 全部模块整合
    ├── renderer.js      Canvas 2D 渲染引擎
    ├── scene.js         场景管理 + 碰撞检测
    ├── api.js           DeepSeek API 调用
    ├── personality.js   人格系统
    ├── memory.js        记忆系统
    ├── actions.js       动作状态机
    ├── dialog.js        对话系统
    └── ui.js            HUD / 状态条 / Toast
```

---

## 技术栈

纯前端无框架：HTML5 Canvas + CSS3 + ES6 Modules

素材来源：[Kenney.nl](https://kenney.nl) - Tiny Dungeon / Tiny Town / Pixel UI
