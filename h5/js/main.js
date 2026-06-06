import { Renderer, TileManager, createMapData, GRID_COLS, GRID_ROWS, TILE_SIZE, drawCharacterSprite } from './renderer.js';
import { SceneManager, FURNITURE, ZONES } from './scene.js';
import { AIDecisionEngine, DecisionLoop, sendDialogMessage, setApiKey, getApiKeyStatus } from './api.js';
import { PersonalityManager } from './personality.js';
import { MemorySystem } from './memory.js';
import { ActionManager, getDayOfWeek, getTimePeriod } from './actions.js';
import { NPCManager } from './npc.js';
import { generateDialogBetweenNPCs, generatePlayerDialogReply, getNPCEmotionThought, formatDialogBubble } from './dialogue.js';
import { RelationshipSystem } from './relationship.js';

const gameState = {
    clock: { year: 2024, month: 1, day: 1, hour: 8, minute: 0, timeScale: 5 },
    character: {
        x: 0, y: -16, direction: 'down', targetX: 0, targetY: -16,
        zone: '走廊', thought: '公寓真热闹...', action: 'idle',
        mood: { pleasure: 0.7, energy: 0.8, curiosity: 0.8 }
    },
    camera: { x: 0, y: -16, zoom: 2 },
    paused: false, lastTimestamp: 0,
    nextDecisionTime: 0, decisionInterval: 700,
    forcedAction: null, isSleeping: false, isWorking: false,
    navTarget: null,
};

let renderer, sceneManager, tileManager, decisionEngine, decisionLoop;
let personalityManager, memorySystem, actionManager;
let npcManager, relationshipSystem, mapData, initialized = false;
let miniMapCanvas, miniMapCtx, _lastDiscoverZone = null;
let activeDialogBubbles = [], dialogBubbleTimer = 0;

const actionNames = {
    'idle': '休息中', 'walk': '散步中', 'sit': '坐着休息', 'sleep': '睡觉中',
    'look_around': '四处张望', 'think': '思考中', 'read': '阅读中', 'cook': '烹饪中',
    'eat': '吃东西', 'drink': '喝水', 'watch_tv': '看电视', 'use_computer': '用电脑',
    'clean': '打扫卫生', 'shower': '洗澡', 'exercise': '锻炼身体',
    'water_plants': '浇花', 'look': '照镜子', 'wave': '挥手',
};

const NPC_SPAWNS = [
    { x: -192, y: -128 }, { x: 160, y: -160 },
    { x: 256, y: 128 }, { x: -160, y: 96 },
];

function getValidDirections(pos) {
    const all = ['up', 'down', 'left', 'right'];
    return all.filter(d => sceneManager.canMove(pos.x, pos.y, d));
}

function navigateToward(pos, targetWorldX, targetWorldY, actionOnArrive, thoughtPrefix) {
    const dx = targetWorldX - pos.x, dy = targetWorldY - pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= 40) {
        if (actionOnArrive) actionManager.startAction(actionOnArrive);
        gameState.navTarget = null;
        memorySystem.addShortTermEvent({ description: `到达目的地并执行${actionNames[actionOnArrive] || actionOnArrive || '动作'}`, location: gameState.character.zone, importance: 2 });
        return true;
    }

    const stepX = dx > 32 ? 32 : dx < -32 ? -32 : (Math.abs(dx) > 0 ? (dx > 0 ? 32 : -32) : 0);
    const stepY = dy > 32 ? 32 : dy < -32 ? -32 : (Math.abs(dy) > 0 ? (dy > 0 ? 32 : -32) : 0);

    let attemptedDirs = [];
    if (stepY < 0) attemptedDirs.push('up');
    if (stepY > 0) attemptedDirs.push('down');
    if (stepX < 0) attemptedDirs.push('left');
    if (stepX > 0) attemptedDirs.push('right');

    if (attemptedDirs.length === 0) {
        attemptedDirs = ['up', 'down', 'left', 'right'];
    }

    const dir = attemptedDirs.find(d => sceneManager.canMove(pos.x, pos.y, d));
    if (!dir) {
        const validDirs = getValidDirections(pos);
        if (validDirs.length === 0) { gameState.navTarget = null; return false; }
        const rd = validDirs[Math.floor(Math.random() * validDirs.length)];
        const delta = { up: [0, -32], down: [0, 32], left: [-32, 0], right: [32, 0] };
        const d = delta[rd];
        const target = snapToGridCenter(pos.x + d[0], pos.y + d[1]);
        gameState.character.targetX = target.x; gameState.character.targetY = target.y;
        gameState.character.direction = rd;
        actionManager.startAction('walk', { start: pos, end: { x: target.x, y: target.y } });
        return true;
    }

    const delta = { up: [0, -32], down: [0, 32], left: [-32, 0], right: [32, 0] };
    const d = delta[dir];
    const target = snapToGridCenter(pos.x + d[0], pos.y + d[1]);
    gameState.character.targetX = target.x; gameState.character.targetY = target.y;
    gameState.character.direction = dir;
    gameState.character.zone = sceneManager.getZone(target.x, target.y);
    actionManager.startAction('walk', { start: pos, end: { x: target.x, y: target.y } });

    gameState.navTarget = {
        targetX: targetWorldX, targetY: targetWorldY,
        action: actionOnArrive, thoughtPrefix: thoughtPrefix,
        startTime: Date.now()
    };
    return true;
}

function tryWalkOrFallback(pos, preferredDir) {
    gameState.navTarget = null;
    const validDirs = getValidDirections(pos);
    if (validDirs.length === 0) return false;
    let dir = preferredDir;
    if (!validDirs.includes(preferredDir)) dir = validDirs[Math.floor(Math.random() * validDirs.length)];
    const delta = { up: [0, -32], down: [0, 32], left: [-32, 0], right: [32, 0] };
    const d = delta[dir];
    const target = snapToGridCenter(pos.x + d[0], pos.y + d[1]);
    gameState.character.targetX = target.x;
    gameState.character.targetY = target.y;
    gameState.character.direction = dir;
    gameState.character.zone = sceneManager.getZone(target.x, target.y);
    actionManager.startAction('walk', { start: pos, end: { x: target.x, y: target.y } });
    return true;
}

function tryFurnitureAction(pos, actionNames) {
    const nearby = sceneManager.getNearbyFurniture(pos.x, pos.y, 9999);
    for (const furn of nearby) {
        for (const a of actionNames) {
            if (!furn.actions.includes(a)) continue;
            const targetPos = { x: furn.worldX, y: furn.worldY };
            const dx = targetPos.x - pos.x, dy = targetPos.y - pos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= 48) {
                gameState.navTarget = null;
                actionManager.startAction(a);
                memorySystem.addShortTermEvent({ description: `在${furn.name}旁${actionNames[a] || a}`, location: gameState.character.zone, importance: 2 });
                return true;
            }
            const thought = `去${furn.name}那边${actionNames[a] || ''}`;
            gameState.character.thought = thought;
            return navigateToward(pos, targetPos.x, targetPos.y, a, thought);
        }
    }
    return false;
}

function tryIntentAction(pos, thought) {
    if (!thought) return false;
    const intentMap = [
        { keywords: ['咖啡', '喝', '水', '渴', 'drink', '饮料', '茶', '酒'], actions: ['drink'] },
        { keywords: ['吃', '饭', '饿', 'eat', '食物', '零食', '面包', '水果'], actions: ['eat'] },
        { keywords: ['电视', '看', '节目', 'watch', '追剧', '电影'], actions: ['watch_tv'] },
        { keywords: ['工作', '电脑', '代码', '写', '编程', '邮件', 'office', '上班'], actions: ['use_computer'] },
        { keywords: ['睡', '困', '累', '休息', '床', 'sleep'], actions: ['sleep'] },
        { keywords: ['澡', '洗', 'shower', '淋浴', '干净'], actions: ['shower'] },
        { keywords: ['书', '看', '读', 'read', '学习', '知识'], actions: ['read'] },
        { keywords: ['做', '饭', '菜', 'cook', '煮', '炒', '厨房'], actions: ['cook'] },
        { keywords: ['运动', '锻炼', '跑步', '健身', 'exercise'], actions: ['exercise'] },
        { keywords: ['花', '浇', '植物', 'plant', '绿植'], actions: ['water_plants'] },
    ];
    for (const intent of intentMap) {
        if (intent.keywords.some(kw => thought.includes(kw))) return tryFurnitureAction(pos, intent.actions);
    }
    return false;
}

function trySpatialMemoryAction(pos, thought) {
    if (!thought) return false;
    const intentMap = [
        { keywords: ['咖啡', '喝', '水', '渴', 'drink', '饮料', '茶', '酒'], action: 'drink' },
        { keywords: ['吃', '饭', '饿', 'eat', '食物', '零食', '面包', '水果'], action: 'eat' },
        { keywords: ['电视', '看', '节目', 'watch', '追剧', '电影'], action: 'watch_tv' },
        { keywords: ['工作', '电脑', '代码', '写', '编程', '邮件', 'office', '上班'], action: 'use_computer' },
        { keywords: ['睡', '困', '累', '休息', '床', 'sleep'], action: 'sleep' },
        { keywords: ['澡', '洗', 'shower', '淋浴', '干净'], action: 'shower' },
        { keywords: ['书', '看', '读', 'read', '学习', '知识'], action: 'read' },
        { keywords: ['做', '饭', '菜', 'cook', '煮', '炒', '厨房'], action: 'cook' },
        { keywords: ['运动', '锻炼', '跑步', '健身', 'exercise'], action: 'exercise' },
        { keywords: ['花', '浇', '植物', 'plant', '绿植'], action: 'water_plants' },
    ];
    for (const intent of intentMap) {
        if (!intent.keywords.some(kw => thought.includes(kw))) continue;
        const known = memorySystem.getKnownFurnitureForAction(intent.action);
        if (known.length === 0) return false;
        const best = known[0];
        const dx = best.worldX - pos.x, dy = best.worldY - pos.y, dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= 48) {
            gameState.navTarget = null;
            actionManager.startAction(intent.action);
            return true;
        }
        const actionLabel = actionNames[intent.action] || intent.action;
        gameState.character.thought = `去${best.zone}${actionLabel}`;
        return navigateToward(pos, best.worldX, best.worldY, intent.action, `去${best.zone}`);
    }
    return false;
}

function exploreUnknownRoom() {
    const known = new Set(memorySystem.getExploredRooms());
    const allRooms = Object.values(ZONES).map(z => z.name);
    const unknown = allRooms.filter(r => !known.has(r));
    if (unknown.length === 0) return false;
    const targetZone = unknown[Math.floor(Math.random() * unknown.length)];
    const zoneInfo = Object.values(ZONES).find(z => z.name === targetZone);
    if (!zoneInfo) return false;
    const midCol = Math.floor((zoneInfo.colRange[0] + zoneInfo.colRange[1]) / 2);
    const midRow = Math.floor((zoneInfo.rowRange[0] + zoneInfo.rowRange[1]) / 2);
    const worldPos = sceneManager.gridToWorld(midCol, midRow);
    const pos = { x: gameState.character.x, y: gameState.character.y };
    gameState.character.thought = `去看看${targetZone}！`;
    return navigateToward(pos, worldPos.x, worldPos.y, null, `探索${targetZone}`);
}

function discoverSurroundings(pos, zone) {
    if (!zone || zone === '未知区域') return;
    const grid = getCharacterTargetGrid();
    memorySystem.discoverRoom(zone, grid.col, grid.row);
    const nearby = sceneManager.getNearbyFurniture(pos.x, pos.y, 160);
    for (const furn of nearby) {
        memorySystem.discoverFurniture(furn.id, furn.name, furn.col, furn.row, furn.worldX, furn.worldY, furn.actions, zone);
    }
}

function getCharacterTargetGrid() {
    const gx = Math.floor(gameState.character.x / 32 + 22);
    const gy = Math.floor(gameState.character.y / 32 + 10);
    return { col: gx, row: gy };
}

function snapToGridCenter(worldX, worldY) {
    const gx = Math.floor(worldX / 32 + 22);
    const gy = Math.floor(worldY / 32 + 10);
    return { x: (gx - 22 + 0.5) * 32, y: (gy - 10 + 0.5) * 32 };
}

function findPathToZone(zoneName) {
    const zoneCoords = { '卧室': { col: 6, row: 15 }, '办公区': { col: 35, row: 15 } };
    const target = zoneCoords[zoneName];
    if (!target) return null;
    return snapToGridCenter((target.col - 22 + 0.5) * 32, (target.row - 10 + 0.5) * 32);
}

function isAtPosition(x, y, targetX, targetY) {
    return Math.sqrt((x - targetX) ** 2 + (y - targetY) ** 2) < 4;
}

function showToast(message, icon = '✨') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="toast-icon">${icon}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => { toast.classList.add('hide'); setTimeout(() => toast.remove(), 400); }, 2500);
}

function toggleChatModal() {
    const modal = document.getElementById('chat-modal');
    if (!modal) return;
    const isActive = modal.classList.contains('active');
    if (isActive) closeChatModal(); else openChatModal();
}

function openChatModal() {
    document.getElementById('chat-modal').classList.add('active');
    document.getElementById('chat-input').focus();
}

function closeChatModal() {
    document.getElementById('chat-modal').classList.remove('active');
}

function toggleSettingsModal() {
    const modal = document.getElementById('settings-modal');
    modal.classList.toggle('active');
    if (modal.classList.contains('active')) {
        const pre = document.getElementById('personality-display');
        if (pre && personalityManager) pre.textContent = JSON.stringify(personalityManager.getPersonality(), null, 2);
        const statusEl = document.getElementById('api-key-status');
        if (statusEl) {
            const status = getApiKeyStatus();
            statusEl.textContent = status.hasKey ? `状态：${status.preview}` : '状态：未配置';
        }
    }
}

function closeSettingsModal() {
    document.getElementById('settings-modal').classList.remove('active');
}

function addChatMessage(role, text) {
    const list = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `chat-message ${role}`;
    const name = role === 'user' ? '你' : 'NPC';
    div.innerHTML = `<span class="chat-name">${name}</span><span class="chat-text">${text}</span>`;
    list.appendChild(div);
    list.scrollTop = list.scrollHeight;
}

async function sendMessage() {
    const input = document.getElementById('chat-input');
    const msg = input.value.trim();
    if (!msg) return;
    addChatMessage('user', msg);
    input.value = '';

    const pos = { x: gameState.character.x, y: gameState.character.y };
    const nearbyNPC = npcManager.getNPCAt(pos.x, pos.y, 80);

    if (nearbyNPC) {
        const reply = generatePlayerDialogReply(msg, nearbyNPC);
        addChatMessage('ai', `${nearbyNPC.name}：${reply.reply}`);
        nearbyNPC.thought = reply.thought;
        nearbyNPC.setAction(reply.action);
        activeDialogBubbles.push({ x: nearbyNPC.x, y: nearbyNPC.y, text: reply.reply, isDialog: true, timer: 3.0 });
        const playerId = personalityManager.getPersonality().name;
        relationshipSystem.recordInteraction(playerId, nearbyNPC.id, msg, reply.tone || 'friendly');
    } else {
        const context = {
            hour: Math.floor(gameState.clock.hour),
            minute: Math.floor(gameState.clock.minute),
            x: pos.x, y: pos.y, direction: gameState.character.direction,
            zone: gameState.character.zone
        };
        const personality = personalityManager.getPersonality();
        const memory = memorySystem.getShortTermEvents().map(e => e.description);
        const result = await sendDialogMessage(msg, context, personality, memory);
        addChatMessage('ai', result.reply);
        gameState.character.thought = result.thought;
        if (result.action) actionManager.startAction(result.action);
    }
    memorySystem.addDialogTurn('user', msg);
}

function buildEnvironmentProvider() {
    const pos = { x: gameState.character.x, y: gameState.character.y };
    const { col, row } = sceneManager.worldToGrid(pos.x, pos.y);
    return {
        hour: Math.floor(gameState.clock.hour), minute: Math.floor(gameState.clock.minute),
        day: Math.floor(gameState.clock.day), month: gameState.clock.month, year: gameState.clock.year,
        surroundings: sceneManager.getEnvironmentInfo(pos.x, pos.y),
        zone: gameState.character.zone, gameGrid: { col, row },
        characterState: {
            x: pos.x, y: pos.y, direction: gameState.character.direction,
            mood: gameState.character.mood.pleasure * 100, energy: gameState.character.mood.energy * 100,
            curiosity: gameState.character.mood.curiosity * 100,
            action: actionManager.getCurrentAction()?.name || 'idle', zone: gameState.character.zone,
        },
        personality: personalityManager.getPersonality(),
        memory: memorySystem.getShortTermEvents().map(e => e.description),
    };
}

function handleDecision(decision) {
    if (!decision) return;
    if (gameState.isSleeping || gameState.isWorking) return;

    if (gameState.navTarget) {
        const currentAction = actionManager.getCurrentAction();
        if (currentAction && currentAction.name === 'walk') return;
    }

    if (decision.error || decision.fromLocal) { executeLocalBehavior(); return; }
    const thought = decision.thought || gameState.character.thought;
    if (thought) gameState.character.thought = thought;
    const pos = { x: gameState.character.x, y: gameState.character.y };
    if (trySpatialMemoryAction(pos, thought)) return;
    if (tryIntentAction(pos, thought)) return;
    if (decision.action && decision.action !== 'idle') executeAction(decision.action, decision.direction);
    else if (decision.direction) { if (!tryWalkOrFallback(pos, decision.direction)) gameState.character.thought = '前面过不去了...'; }
}

function executeLocalBehavior() {
    if (gameState.navTarget) {
        const currentAction = actionManager.getCurrentAction();
        if (currentAction && currentAction.name === 'walk') return;
    }

    const pos = { x: gameState.character.x, y: gameState.character.y };
    if (trySpatialMemoryAction(pos, gameState.character.thought)) return;
    if (tryIntentAction(pos, gameState.character.thought)) return;
    const known = new Set(memorySystem.getExploredRooms());
    const allRooms = Object.values(ZONES).map(z => z.name);
    const unknown = allRooms.filter(r => !known.has(r));
    if (unknown.length > 0 && Math.random() < 0.35) { exploreUnknownRoom(); return; }
    const furnitureActions = ['sit', 'read', 'eat', 'drink', 'watch_tv', 'use_computer', 'think', 'water_plants', 'look', 'cook', 'clean', 'exercise'];
    if (Math.random() < 0.4 && tryFurnitureAction(pos, furnitureActions)) {
        const zone = gameState.character.zone;
        const zoneThoughts = {
            '客厅': ['好舒服的沙发~', '看看有什么节目', '家里真温馨'],
            '卧室': ['该休息一下了', '读会儿书吧', '好安静'],
            '厨房': ['做点好吃的', '喝杯水', '冰箱里有什么呢'],
            '办公区': ['查查邮件', '写点代码', '这个bug好难'],
            '阳台': ['外面的空气真好', '花儿该浇水了'],
            '走廊': ['走走活动一下~', '去那边看看', '邻居们在干嘛呢'],
        };
        const thoughts = zoneThoughts[zone] || ['嗯…', '今天过得很充实'];
        gameState.character.thought = thoughts[Math.floor(Math.random() * thoughts.length)];
        return;
    }
    if (Math.random() < 0.5 && tryWalkOrFallback(pos, null)) { gameState.character.thought = '去那边看看~'; return; }
    const fallbackActions = ['look_around', 'think', 'idle', 'wave'];
    actionManager.startAction(fallbackActions[Math.floor(Math.random() * fallbackActions.length)]);
    gameState.character.thought = '稍微休息一下...';
}

function executeAction(actionName, direction) {
    const pos = { x: gameState.character.x, y: gameState.character.y };
    if (actionName === 'walk' && direction) { tryWalkOrFallback(pos, direction); return; }
    const furnitureActionList = ['sit', 'read', 'sleep', 'cook', 'eat', 'drink', 'watch_tv', 'use_computer', 'think', 'clean', 'shower', 'exercise', 'water_plants', 'look'];
    if (furnitureActionList.includes(actionName)) { if (tryFurnitureAction(pos, [actionName])) return; }
    actionManager.startAction(actionName);
    memorySystem.addShortTermEvent({ description: `在${gameState.character.zone}做了${actionNames[actionName] || actionName}`, location: gameState.character.zone, importance: 2 });
}

function checkForcedSchedule() {
    const hour = gameState.clock.hour;
    if (hour >= 23 || hour < 7) {
        if (!gameState.isSleeping) {
            gameState.isSleeping = true; gameState.isWorking = false;
            gameState.character.thought = '该睡觉了...';
        }
        return;
    }
    gameState.isSleeping = false;
    if (hour >= 9 && hour < 17 && gameState.clock.day <= 5) {
        if (!gameState.isWorking) { gameState.isWorking = true; }
        return;
    }
    gameState.isWorking = false;
}

function processNPCInteractions(deltaTime) {
    const interaction = npcManager.dequeueInteraction();
    if (interaction) {
        const dialogs = generateDialogBetweenNPCs(interaction.from, interaction.to, relationshipSystem);
        const tone = dialogs[0].tone || dialogs[1].tone || 'neutral';

        relationshipSystem.recordInteraction(
            interaction.from.id, interaction.to.id,
            dialogs[0].text, tone
        );

        activeDialogBubbles.push({
            x: interaction.from.x, y: interaction.from.y,
            text: formatDialogBubble(dialogs[0].text),
            isDialog: true, timer: 4.0
        });
        interaction.from.thought = dialogs[0].text;
        interaction.from.setAction(dialogs[0].action);

        setTimeout(() => {
            activeDialogBubbles.push({
                x: interaction.to.x, y: interaction.to.y,
                text: formatDialogBubble(dialogs[1].text),
                isDialog: true, timer: 4.0
            });
            interaction.to.thought = dialogs[1].text;
            interaction.to.setAction(dialogs[1].action);
        }, 2000);

        npcManager.confirmInteraction();
    }

    for (let i = activeDialogBubbles.length - 1; i >= 0; i--) {
        activeDialogBubbles[i].timer -= deltaTime;
        if (activeDialogBubbles[i].timer <= 0) activeDialogBubbles.splice(i, 1);
    }
}

function updateGameState(deltaTime) {
    if (gameState.paused) return;
    const scaledDelta = deltaTime * gameState.clock.timeScale;
    const minutesElapsed = scaledDelta / 60;
    gameState.clock.minute += minutesElapsed;
    while (gameState.clock.minute >= 60) { gameState.clock.minute -= 60; gameState.clock.hour += 1; }
    while (gameState.clock.hour >= 24) { gameState.clock.hour -= 24; gameState.clock.day += 1; }
    while (gameState.clock.day > 30) { gameState.clock.day -= 30; gameState.clock.month += 1; }
    while (gameState.clock.month > 12) { gameState.clock.month -= 12; gameState.clock.year += 1; }

    checkForcedSchedule();
    npcManager.updateMovement(deltaTime, sceneManager);
    const hour = Math.floor(gameState.clock.hour);
    npcManager.updateAll(deltaTime, hour, sceneManager, memorySystem);
    processNPCInteractions(deltaTime);

    const actionResult = actionManager.update(deltaTime);
    if (actionResult) {
        if (actionResult.position && actionManager.getCurrentAction()?.name === 'walk') {
            gameState.character.x = actionResult.position.x;
            gameState.character.y = actionResult.position.y;
            gameState.character.targetX = actionResult.position.x;
            gameState.character.targetY = actionResult.position.y;
            if (actionResult.done) {
                gameState.character.zone = sceneManager.getZone(actionResult.position.x, actionResult.position.y);
                if (gameState.navTarget) {
                    const pos = { x: gameState.character.x, y: gameState.character.y };
                    const nt = gameState.navTarget;
                    navigateToward(pos, nt.targetX, nt.targetY, nt.action, nt.thoughtPrefix);
                }
            }
        }
        if (actionResult.direction && actionManager.getCurrentAction()?.name === 'look_around') gameState.character.direction = actionResult.direction;
    }
    const action = actionManager.getCurrentAction();
    if (action) gameState.character.action = action.name;

    const pos = { x: gameState.character.x, y: gameState.character.y };
    if (!_lastDiscoverZone || _lastDiscoverZone !== gameState.character.zone || Math.random() < 0.1) {
        discoverSurroundings(pos, gameState.character.zone);
        _lastDiscoverZone = gameState.character.zone;
    }
}

function updateTimeDisplay() {
    const el = document.getElementById('game-time');
    if (!el) return;
    const h = Math.floor(gameState.clock.hour), m = Math.floor(gameState.clock.minute);
    const day = Math.floor(gameState.clock.day), month = Math.floor(gameState.clock.month);
    const dow = getDayOfWeek(gameState.clock.year, month, day);
    const period = getTimePeriod(h);
    const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    el.innerHTML = `${period} ${timeStr} · ${month}月${day}日 ${dow} · ${gameState.clock.timeScale}x`;
}

function updateStatusBar() {
    const nameEl = document.getElementById('character-name');
    const zoneEl = document.getElementById('character-zone');
    const actionEl = document.getElementById('character-action');
    if (nameEl && personalityManager) nameEl.textContent = personalityManager.getPersonality().name;
    if (zoneEl) zoneEl.textContent = gameState.character.zone;
    if (actionEl) actionEl.textContent = actionNames[gameState.character.action] || gameState.character.action;

    const npcs = npcManager ? npcManager.getAllNPCs() : [];
    const npcListEl = document.getElementById('npc-list');
    if (npcListEl) {
        const playerName = personalityManager ? personalityManager.getPersonality().name : '玩家';
        npcListEl.innerHTML = npcs.map(n => {
            const actionLabel = actionNames[n.action] || n.action || '空闲中';
            const rel = relationshipSystem ? relationshipSystem.getRelation(playerName, n.id) : {};
            let relIcon = '';
            if (rel.status === 'lover' || rel.status === 'close_friend') relIcon = ' ❤️';
            else if (rel.status === 'friend') relIcon = ' ⭐';
            else if (rel.affinity > 10) relIcon = ' 👍';
            return `<div class="npc-item">
                <span class="npc-dot" style="background:${n.skin}"></span>
                <span class="npc-name">${n.name}${relIcon}</span>
                <span class="npc-zone">${n.zone || '走廊'}</span>
                <span class="npc-action">${actionLabel}</span>
            </div>`;
        }).join('');

        const bestFriends = relationshipSystem ? getTopRelationships() : [];
        if (bestFriends.length > 0) {
            const frag = document.createDocumentFragment();
            const sep = document.createElement('div');
            sep.className = 'npc-separator';
            sep.textContent = '💬 室友关系';
            frag.appendChild(sep);
            for (const [aName, bName, status] of bestFriends) {
                const div = document.createElement('div');
                div.className = 'npc-item npc-relation';
                div.innerHTML = `<span>${aName}</span><span>↔</span><span>${bName}</span><span>${status}</span>`;
                frag.appendChild(div);
            }
            npcListEl.appendChild(frag);
        }
    }
}

function getTopRelationships() {
    const npcs = npcManager.getAllNPCs();
    const results = [];
    for (let i = 0; i < npcs.length; i++) {
        for (let j = i + 1; j < npcs.length; j++) {
            const rel = relationshipSystem.getRelation(npcs[i].id, npcs[j].id);
            if (rel.affinity > 15 || rel.status === 'friend' || rel.status === 'close_friend' || rel.status === 'lover') {
                results.push([npcs[i].name, npcs[j].name, relationshipSystem.getStatusLabel(npcs[i].id, npcs[j].id)]);
            }
        }
    }
    results.sort((a, b) => {
        const aRel = relationshipSystem.getRelation(
            npcs.find(n => n.name === a[0])?.id || '',
            npcs.find(n => n.name === a[1])?.id || ''
        );
        const bRel = relationshipSystem.getRelation(
            npcs.find(n => n.name === b[0])?.id || '',
            npcs.find(n => n.name === b[1])?.id || ''
        );
        return bRel.affinity - aRel.affinity;
    });
    return results.slice(0, 3);
}

function drawMiniMap() {
    if (!miniMapCtx) return;
    const w = miniMapCanvas.width, h = miniMapCanvas.height, s = 6;
    miniMapCtx.clearRect(0, 0, w, h);
    miniMapCtx.fillStyle = 'rgba(0,0,0,0.5)';
    miniMapCtx.fillRect(0, 0, w, h);

    for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
            const tile = mapData[row][col];
            if (tile === 1) { miniMapCtx.fillStyle = '#5a4a3a'; }
            else if (tile === 2) { miniMapCtx.fillStyle = '#c8b878'; }
            else { miniMapCtx.fillStyle = '#3a3025'; }
            miniMapCtx.fillRect(col * s, row * s, s, s);
        }
    }

    const px = Math.floor(gameState.character.x / TILE_SIZE + GRID_COLS / 2);
    const py = Math.floor(gameState.character.y / TILE_SIZE + GRID_ROWS / 2);
    miniMapCtx.fillStyle = '#4A90D9';
    miniMapCtx.fillRect(px * s - 2, py * s - 2, 5, 5);

    if (npcManager) {
        for (const npc of npcManager.getAllNPCs()) {
            const nx = Math.floor(npc.x / TILE_SIZE + GRID_COLS / 2);
            const ny = Math.floor(npc.y / TILE_SIZE + GRID_ROWS / 2);
            miniMapCtx.fillStyle = npc.skin;
            miniMapCtx.fillRect(nx * s - 1, ny * s - 1, 3, 3);
        }
    }
}

function render(timestamp) {
    renderer.setCamera({ x: gameState.character.x, y: gameState.character.y, zoom: gameState.camera.zoom });
    renderer.setCharacterState({
        x: gameState.character.x, y: gameState.character.y,
        direction: gameState.character.direction, action: gameState.character.action,
        actionProgress: actionManager.getCurrentAction()?.progress || 0, thought: gameState.character.thought,
    });

    const hour = Math.floor(gameState.clock.hour);
    let nightOpacity = 0, nightColor = 'rgba(10, 10, 40, 0.6)';
    if (hour >= 18 && hour < 20) { nightOpacity = 0.15; nightColor = 'rgba(40, 30, 10, 0.3)'; }
    else if (hour >= 20 && hour < 22) { nightOpacity = 0.35; nightColor = 'rgba(10, 10, 40, 0.4)'; }
    else if (hour >= 22 || hour < 5) { nightOpacity = 0.55; nightColor = 'rgba(5, 5, 30, 0.6)'; }
    else if (hour >= 5 && hour < 7) { nightOpacity = 0.1; nightColor = 'rgba(30, 30, 50, 0.2)'; }
    renderer.setDayNightOverlay(nightOpacity, nightColor);

    if (npcManager) renderer.setNPCs(npcManager.getAllNPCs());
    renderer.setBubbles(activeDialogBubbles);
    renderer.render(timestamp);

    updateTimeDisplay();
    updateStatusBar();
    drawMiniMap();
}

function setupDialogEvents() {
    const chatBtn = document.getElementById('chat-btn'), chatClose = document.getElementById('chat-close');
    const chatOverlay = document.getElementById('chat-overlay'), chatSend = document.getElementById('chat-send');
    const chatInput = document.getElementById('chat-input');
    if (chatBtn) chatBtn.addEventListener('click', toggleChatModal);
    if (chatClose) chatClose.addEventListener('click', closeChatModal);
    if (chatOverlay) chatOverlay.addEventListener('click', closeChatModal);
    if (chatSend) chatSend.addEventListener('click', sendMessage);
    if (chatInput) chatInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
}

function setupSettingsEvents() {
    const settingsBtn = document.getElementById('settings-btn'), settingsClose = document.getElementById('settings-close');
    const settingsOverlay = document.getElementById('settings-overlay'), timeScaleSelect = document.getElementById('setting-time-scale');
    const zoomSelect = document.getElementById('setting-zoom'), apiKeyInput = document.getElementById('setting-api-key');
    const apiKeySave = document.getElementById('setting-api-key-save'), apiKeyStatus = document.getElementById('api-key-status');
    if (settingsBtn) settingsBtn.addEventListener('click', toggleSettingsModal);
    if (settingsClose) settingsClose.addEventListener('click', closeSettingsModal);
    if (settingsOverlay) settingsOverlay.addEventListener('click', closeSettingsModal);
    if (timeScaleSelect) timeScaleSelect.addEventListener('change', () => { gameState.clock.timeScale = parseFloat(timeScaleSelect.value); });
    if (zoomSelect) zoomSelect.addEventListener('change', () => { gameState.camera.zoom = parseFloat(zoomSelect.value); });
    if (apiKeySave && apiKeyInput && apiKeyStatus) {
        apiKeySave.addEventListener('click', () => {
            const key = apiKeyInput.value.trim();
            if (key && key.startsWith('sk-')) {
                setApiKey(key); apiKeyInput.value = ''; apiKeyInput.placeholder = '已保存 ✓';
                apiKeyStatus.textContent = `状态：${getApiKeyStatus().preview}`;
                showToast('API Key 已保存！', '🔑');
            } else { showToast('请输入以 sk- 开头的有效 Key', '⚠️'); }
        });
        const status = getApiKeyStatus();
        apiKeyStatus.textContent = status.hasKey ? `状态：${status.preview}` : '状态：未配置';
        if (status.hasKey) apiKeyInput.placeholder = '已配置（输入新Key可更换）';
    }
}

function setupInputEvents() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.target.matches('input, textarea')) { e.preventDefault(); toggleChatModal(); }
        if (e.key === 'Escape') {
            if (document.getElementById('chat-modal')?.classList.contains('active')) closeChatModal();
            if (document.getElementById('settings-modal')?.classList.contains('active')) closeSettingsModal();
        }
    });
    document.getElementById('gameCanvas').addEventListener('click', (e) => {
        const rect = e.target.getBoundingClientRect();
        const x = (e.clientX - rect.left) / gameState.camera.zoom + (gameState.camera.x - rect.width / 2 / gameState.camera.zoom);
        const y = (e.clientY - rect.top) / gameState.camera.zoom + (gameState.camera.y - rect.height / 2 / gameState.camera.zoom);

        const npc = npcManager.getNPCAt(x, y, 48);
        if (npc) {
            const reply = generatePlayerDialogReply('你好', npc);
            addChatMessage('ai', `${npc.name}：${reply.reply}`);
            activeDialogBubbles.push({ x: npc.x, y: npc.y, text: reply.reply, isDialog: true, timer: 3.0 });
            npc.setAction(reply.action);

            const playerId = personalityManager.getPersonality().name;
            relationshipSystem.recordInteraction(playerId, npc.id, '打招呼', reply.tone || 'friendly');
            return;
        }

        const dx = x - gameState.character.x, dy = y - gameState.character.y;
        if (Math.sqrt(dx * dx + dy * dy) < 48) toggleChatModal();
    });
}

let lastShortTermUpdate = 0;
function gameLoop(timestamp) {
    if (gameState.lastTimestamp === 0) gameState.lastTimestamp = timestamp;
    const deltaTime = Math.min((timestamp - gameState.lastTimestamp) / 1000, 0.1);
    gameState.lastTimestamp = timestamp;
    if (initialized) { updateGameState(deltaTime); render(timestamp); }
    if (timestamp - lastShortTermUpdate > 10000) { lastShortTermUpdate = timestamp; memorySystem.forgetOldMemories(30); }
    requestAnimationFrame(gameLoop);
}

async function init() {
    console.log('[init] AI 公寓生活模拟器启动...');
    const canvas = document.getElementById('gameCanvas');
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    window.addEventListener('resize', () => { canvas.width = window.innerWidth; canvas.height = window.innerHeight; });
    miniMapCanvas = document.getElementById('miniMapCanvas');
    miniMapCtx = miniMapCanvas.getContext('2d');

    mapData = createMapData();
    tileManager = new TileManager();
    sceneManager = new SceneManager(mapData);
    renderer = new Renderer(canvas);
    renderer.setMapData(mapData);

    const spawnPos = snapToGridCenter(0, -32);
    gameState.character.x = spawnPos.x; gameState.character.y = spawnPos.y;
    gameState.character.targetX = spawnPos.x; gameState.character.targetY = spawnPos.y;

    actionManager = new ActionManager();
    personalityManager = new PersonalityManager();
    memorySystem = new MemorySystem();
    npcManager = new NPCManager();
    relationshipSystem = new RelationshipSystem();

    for (const sp of NPC_SPAWNS) npcManager.addNPC(sp.x, sp.y);

    await personalityManager.loadPersonality();
    const personality = personalityManager.getPersonality();
    const nameEl = document.getElementById('character-name');
    if (nameEl) nameEl.textContent = personality.name;

    await tileManager.loadTiles();
    renderer.setTileManager(tileManager);
    memorySystem.addLongTermMemory({ type: 'event', description: '搬进了这个公寓，认识了一群有趣的室友', importance: 5, emotion: 3 });

    decisionEngine = new AIDecisionEngine();
    decisionLoop = new DecisionLoop(decisionEngine, gameState.decisionInterval);
    decisionLoop.start(() => buildEnvironmentProvider(), (d) => handleDecision(d), (e) => console.log('[Loop] 错误:', e.message));

    setupDialogEvents();
    setupSettingsEvents();
    setupInputEvents();

    initialized = true;
    showToast('多人公寓生活模拟器已启动！', '🏠');
    console.log('[init] 初始化完成，NPC数:', npcManager.getAllNPCs().length);
}

document.addEventListener('DOMContentLoaded', () => { init(); requestAnimationFrame(gameLoop); });
