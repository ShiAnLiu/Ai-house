# AI House - 多人公寓生活模拟器 🏠

> 一个基于 Canvas 像素风的多智能体公寓生活模拟器，灵感来源于斯坦福 [Generative Agents](https://github.com/joonspk-research/generative_agents) 研究。

## ✨ 功能亮点

- **👥 多人 NPC 系统** — 4 位室友各有独立性格、作息和喜好，在公寓中自由活动
- **💬 NPC 间自动对话** — 碰面自动聊天，气泡显示对话内容
- **🖱️ 点击 NPC 对话** — 点击任意 NPC 即可发起对话，支持自定义输入
- **🧠 空间记忆系统** — AI 探索越多越熟悉公寓布局，下次想喝咖啡会自己走到厨房冰箱
- **🪑 40+ 互动家具** — 沙发、电视、冰箱、电脑桌、淋浴、绿植、镜子等
- **🎬 19 种生活动作** — eat/drink/cook/watch_tv/sit/sleep/read/shower/exercise 等
- **🤖 DeepSeek API 驱动** — AI 玩家由 LLM 决策，带彩色控制台日志、自动重试、失败降级
- **🔑 API Key 安全** — 配置文件不入库，支持 localStorage 持久化
- **🌙 昼夜循环** — 随时间变化的自然光照
- **🗺️ 小地图** — 右下角实时显示所有角色位置

## 🚀 快速启动

```bash
cd h5
python -m http.server 8080
# 浏览器打开 http://localhost:8080
```

首次使用在设置面板中填入 DeepSeek API Key。  
去 [platform.deepseek.com/api_keys](https://platform.deepseek.com/api_keys) 获取。

## 🎮 操作

| 按键 | 功能 |
|------|------|
| **Enter** | 打开 / 关闭对话 |
| **Esc** | 关闭弹窗 |
| **点击 NPC** | 跟 NPC 说话 |
| **点击角色** | 打开聊天窗口 |

## 📁 项目结构

```
h5/
├── index.html          # 主页面
├── css/style.css       # 样式
├── js/
│   ├── main.js         # 主逻辑 / 多人管理
│   ├── npc.js          # NPC 系统 (人物/行为/AI)
│   ├── dialogue.js     # 对话系统 (NPC间/玩家-NPC)
│   ├── renderer.js     # Canvas 渲染 (地图/角色/气泡)
│   ├── scene.js        # 场景管理 (家具/区域/碰撞)
│   ├── actions.js      # 动作管理
│   ├── api.js          # DeepSeek API (重试/日志/降级)
│   ├── memory.js       # 记忆系统 (事件/空间)
│   ├── personality.js  # 人格系统
│   └── config.example.js  # API 配置模板
└── assets/
    └── images/         # 贴图素材
```

## 🧬 技术架构

```
main.js (总控)
  ├── NPCManager → npc.js (4 个 NPC)
  ├── DecisionLoop → api.js (玩家 AI)
  ├── DialogueSystem → dialogue.js (对话)
  ├── Renderer → renderer.js (Canvas)
  ├── SceneManager → scene.js (地图/家具)
  ├── ActionManager → actions.js
  ├── MemorySystem → memory.js
  └── PersonalityManager → personality.js
```

## 📜 License

MIT
