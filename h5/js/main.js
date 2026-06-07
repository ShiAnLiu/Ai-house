import { Renderer, TileManager, createMapData, GRID_COLS, GRID_ROWS, TILE_SIZE } from './renderer.js';
import { SceneManager, ZONES } from './scene.js';
import { AIDecisionEngine, DecisionLoop, sendDialogMessage, setApiKey, getApiKeyStatus, sanitizeUserInput } from './api.js';
import { PersonalityManager } from './personality.js';
import { MemorySystem } from './memory.js';
import { ActionManager, getDayOfWeek, getTimePeriod } from './actions.js';
import { NPCManager } from './npc.js';
import { generateDialogBetweenNPCs, generatePlayerDialogReply, getNPCEmotionThought, formatDialogBubble } from './dialogue.js';
import { RelationshipSystem } from './relationship.js';

const gameState = {
    clock: { year: 2024, month: 1, day: 1, hour: 8, minute: 0, timeScale: 10 },
    character: {
        x: 0, y: -16, direction: 'down', targetX: 0, targetY: -16,
        zone: '走廊', thought: null, action: 'idle',
        mood: { pleasure: 0.7, energy: 0.8, curiosity: 0.8 },
        hungerLevel: 0.3,
    },
    camera: { x: 0, y: -16, zoom: 2 },
    paused: false, lastTimestamp: 0,
    nextDecisionTime: 0, decisionInterval: 1000,
    forcedAction: null, isSleeping: false, isWorking: false,
    navTarget: null, currentTask: null,
    selectedNpcId: null,
};

let renderer, sceneManager, tileManager, decisionEngine, decisionLoop;
let personalityManager, memorySystem, actionManager;
let npcManager, relationshipSystem, mapData, initialized = false;
let miniMapCanvas, miniMapCtx, _lastDiscoverZone = null;
let activeDialogBubbles = [], dialogBubbleTimer = 0;
let npcDialogPair = null, npcDialogStage = 0, npcDialogTimer = 0;
let npcDialogMessages = [];
let frameCount = 0;

const actionNames = {
    'idle': '休息中', 'walk': '散步', 'sit': '坐着', 'sleep': '睡觉',
    'look_around': '环顾', 'think': '思考', 'read': '看书', 'cook': '做饭',
    'eat': '吃饭', 'drink': '喝水', 'watch_tv': '看电视', 'use_computer': '用电脑',
    'clean': '打扫', 'shower': '洗澡', 'exercise': '锻炼',
    'water_plants': '浇花', 'look': '照镜子', 'wave': '挥手', 'chat': '聊天',
};

const THOUGHT_ACTION_MAP = {
    '饿': { action: 'eat', fallback: ['cook', 'drink'] },
    '渴': { action: 'drink', fallback: ['eat'] },
    '困': { action: 'sleep', fallback: ['sit'] },
    '累': { action: 'sit', fallback: ['sleep'] },
    '脏': { action: 'shower', fallback: ['clean'] },
    '做饭': { action: 'cook', fallback: ['eat'] },
    '煮饭': { action: 'cook', fallback: ['eat'] },
    '炒菜': { action: 'cook', fallback: ['eat'] },
    '做菜': { action: 'cook', fallback: ['eat'] },
    '电视': { action: 'watch_tv', fallback: ['sit'] },
    '看书': { action: 'read', fallback: ['think'] },
    '阅读': { action: 'read', fallback: ['think'] },
    '运动': { action: 'exercise', fallback: ['walk'] },
    '锻炼': { action: 'exercise', fallback: ['walk'] },
    '工作': { action: 'use_computer', fallback: ['think'] },
    '花': { action: 'water_plants', fallback: ['water_plants'] },
    '浇花': { action: 'water_plants', fallback: ['water_plants'] },
    '浇': { action: 'water_plants', fallback: ['water_plants'] },
    '植物': { action: 'water_plants', fallback: ['water_plants'] },
    '睡': { action: 'sleep', fallback: ['sit'] },
    '吃': { action: 'eat', fallback: ['cook'] },
    '喝': { action: 'drink', fallback: ['eat'] },
    '洗澡': { action: 'shower', fallback: ['clean'] },
    '淋浴': { action: 'shower', fallback: ['clean'] },
    '电脑': { action: 'use_computer', fallback: ['think'] },
    '编程': { action: 'use_computer', fallback: ['think'] },
    '跑步': { action: 'exercise', fallback: ['walk'] },
    '健身': { action: 'exercise', fallback: ['walk'] },
    '打扫': { action: 'clean', fallback: ['clean'] },
};

const NPC_SPAWNS = [
    { x: -192, y: -128 }, { x: 160, y: -160 },
    { x: 256, y: 128 }, { x: -160, y: 96 },
];

const ALL_ROOMS = ['客厅', '卧室', '卧室2', '厨房', '办公区', '阳台', '卫生间', '浴室', '走廊'];

function isWeekday(year, month, day) {
    const d = new Date(year, month - 1, day);
    const dow = d.getDay();
    return dow >= 1 && dow <= 5;
}

function getValidDirections(pos) {
    const all = ['up', 'down', 'left', 'right'];
    return all.filter(d => sceneManager.canMove(pos.x, pos.y, d));
}

function navigateToward(pos, targetWorldX, targetWorldY, actionOnArrive, thoughtPrefix) {
    const dx = targetWorldX - pos.x, dy = targetWorldY - pos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist <= 40) {
        if (actionOnArrive) {
            actionManager.startAction(actionOnArrive);
            gameState.character.thought = null;
        }
        gameState.navTarget = null;
        if (gameState.currentTask && gameState.currentTask.action === actionOnArrive) {
            gameState.currentTask.phase = 'executing';
            gameState.currentTask.startedAt = Date.now();
        }
        return true;
    }

    const stepX = dx > 32 ? 32 : dx < -32 ? -32 : 0;
    const stepY = dy > 32 ? 32 : dy < -32 ? -32 : 0;
    let attemptedDirs = [];
    if (stepY < 0) attemptedDirs.push('up');
    if (stepY > 0) attemptedDirs.push('down');
    if (stepX < 0) attemptedDirs.push('left');
    if (stepX > 0) attemptedDirs.push('right');
    if (attemptedDirs.length === 0) attemptedDirs = ['up', 'down', 'left', 'right'];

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
    gameState.navTarget = { targetX: targetWorldX, targetY: targetWorldY, action: actionOnArrive, thoughtPrefix, startTime: Date.now() };
    return true;
}

function tryWalkOrFallback(pos, preferredDir) {
    gameState.navTarget = null; gameState.currentTask = null;
    const validDirs = getValidDirections(pos);
    if (validDirs.length === 0) return false;
    let dir = preferredDir;
    if (!validDirs.includes(preferredDir)) dir = validDirs[Math.floor(Math.random() * validDirs.length)];
    const delta = { up: [0, -32], down: [0, 32], left: [-32, 0], right: [32, 0] };
    const d = delta[dir];
    const target = snapToGridCenter(pos.x + d[0], pos.y + d[1]);
    gameState.character.targetX = target.x; gameState.character.targetY = target.y;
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
                gameState.character.thought = null;
                if (gameState.currentTask && gameState.currentTask.action === a) {
                    gameState.currentTask.phase = 'executing';
                }
                return true;
            }
            gameState.character.thought = null;
            return navigateToward(pos, targetPos.x, targetPos.y, a, null);
        }
    }
    return false;
}

function tryIntentAction(pos, thought) {
    if (!thought) return false;
    for (const [keyword, mapping] of Object.entries(THOUGHT_ACTION_MAP)) {
        if (thought.includes(keyword)) {
            const actions = [mapping.action, ...mapping.fallback];
            if (tryFurnitureAction(pos, actions)) return true;
        }
    }
    return false;
}

function trySpatialMemoryAction(pos, thought) {
    if (!thought) return false;
    for (const [keyword, mapping] of Object.entries(THOUGHT_ACTION_MAP)) {
        if (!thought.includes(keyword)) continue;
        const known = memorySystem.getKnownFurnitureForAction(mapping.action);
        if (known.length === 0) return false;
        const best = known[0];
        const dx = best.worldX - pos.x, dy = best.worldY - pos.y, dist = Math.sqrt(dx * dx + dy * dy);
        if (dist <= 48) {
            gameState.navTarget = null;
            actionManager.startAction(mapping.action);
            gameState.character.thought = null;
            return true;
        }
        gameState.character.thought = null;
        return navigateToward(pos, best.worldX, best.worldY, mapping.action, null);
    }
    return false;
}

function exploreUnknownRoom() {
    const known = new Set(memorySystem.getExploredRooms());
    const unknown = ALL_ROOMS.filter(r => !known.has(r));
    if (unknown.length === 0) return false;
    const targetZone = unknown[Math.floor(Math.random() * unknown.length)];
    const zoneInfo = Object.values(ZONES).find(z => z.name === targetZone);
    if (!zoneInfo) return false;
    const midCol = Math.floor((zoneInfo.colRange[0] + zoneInfo.colRange[1]) / 2);
    const midRow = Math.floor((zoneInfo.rowRange[0] + zoneInfo.rowRange[1]) / 2);
    const worldPos = sceneManager.gridToWorld(midCol, midRow);
    const pos = { x: gameState.character.x, y: gameState.character.y };
    return navigateToward(pos, worldPos.x, worldPos.y, null, null);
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
    const zoneCoords = { '卧室': { col: 5, row: 13 }, '卧室2': { col: 4, row: 9 }, '办公区': { col: 34, row: 6 } };
    const target = zoneCoords[zoneName];
    if (!target) return null;
    return snapToGridCenter((target.col - 22 + 0.5) * 32, (target.row - 10 + 0.5) * 32);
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
    modal.classList.contains('active') ? closeChatModal() : openChatModal();
}

function openChatModal() { document.getElementById('chat-modal').classList.add('active'); document.getElementById('chat-input').focus(); }
function closeChatModal() { document.getElementById('chat-modal').classList.remove('active'); }

function toggleSettingsModal() {
    const modal = document.getElementById('settings-modal');
    modal.classList.toggle('active');
    if (modal.classList.contains('active')) {
        const pre = document.getElementById('personality-display');
        if (pre && personalityManager) pre.textContent = JSON.stringify(personalityManager.getPersonality(), null, 2);
        const statusEl = document.getElementById('api-key-status');
        if (statusEl) { const s = getApiKeyStatus(); statusEl.textContent = s.hasKey ? `状态：${s.preview}` : '状态：未配置'; }
    }
}
function closeSettingsModal() { document.getElementById('settings-modal').classList.remove('active'); }

function addChatMessage(role, text) {
    const list = document.getElementById('chat-messages');
    const div = document.createElement('div');
    div.className = `chat-message ${role}`;
    div.innerHTML = `<span class="chat-name">${role === 'user' ? '你' : 'NPC'}</span><span class="chat-text">${text}</span>`;
    list.appendChild(div); list.scrollTop = list.scrollHeight;
}

async function sendMessage() {
    const input = document.getElementById('chat-input');
    const msg = input.value.trim(); if (!msg) return;
    addChatMessage('user', msg); input.value = '';
    const cleanMsg = sanitizeUserInput(msg);
    const pos = { x: gameState.character.x, y: gameState.character.y };
    const nearbyNPC = npcManager.getNPCAt(pos.x, pos.y, 80);
    if (nearbyNPC) {
        const reply = generatePlayerDialogReply(cleanMsg, nearbyNPC);
        addChatMessage('ai', `${nearbyNPC.name}：${reply.reply}`);
        nearbyNPC.thought = reply.thought;
        nearbyNPC.setAction(reply.action);
        activeDialogBubbles.push({ x: nearbyNPC.x, y: nearbyNPC.y, text: reply.reply, isDialog: true, timer: 3.0 });
        const playerId = personalityManager.getPersonality().name;
        relationshipSystem.recordInteraction(playerId, nearbyNPC.id, msg, reply.tone || 'friendly');
    } else {
        const context = { hour: Math.floor(gameState.clock.hour), minute: Math.floor(gameState.clock.minute), x: pos.x, y: pos.y, direction: gameState.character.direction, zone: gameState.character.zone };
        const personality = personalityManager.getPersonality();
        const memory = memorySystem.getShortTermEvents().map(e => e.description);
        const result = await sendDialogMessage(cleanMsg, context, personality, memory);
        addChatMessage('ai', result.reply);
        gameState.character.thought = result.thought;
        if (result.action) actionManager.startAction(result.action);
    }
    memorySystem.addDialogTurn('user', cleanMsg);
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
            hunger: Math.floor(gameState.character.hungerLevel * 100),
            action: actionManager.getCurrentAction()?.name || 'idle', zone: gameState.character.zone,
        },
        personality: personalityManager.getPersonality(),
        memory: memorySystem.getShortTermEvents().map(e => e.description),
    };
}

function handleDecision(decision) {
    if (!decision) return;
    if (gameState.isSleeping || gameState.isWorking) return;
    if (gameState.currentTask) return;
    if (gameState.navTarget) {
        const currentAction = actionManager.getCurrentAction();
        if (currentAction && currentAction.name === 'walk') return;
    }
    if (decision.error || decision.fromLocal) { executeLocalBehavior(); return; }

    const thought = decision.thought || '';
    const pos = { x: gameState.character.x, y: gameState.character.y };

    if (thought) {
        const match = matchThoughtToTask(thought);
        if (match) {
            gameState.currentTask = { thought: thought, action: match.action, phase: 'moving', startedAt: Date.now(), target: match.target };
            gameState.character.thought = thought;
            const known = memorySystem.getKnownFurnitureForAction(match.action);
            if (known.length > 0) {
                const best = known[0];
                navigateToward(pos, best.worldX, best.worldY, match.action, null);
            } else {
                tryFurnitureAction(pos, [match.action, ...match.fallback]);
            }
            return;
        }
    }

    if (trySpatialMemoryAction(pos, thought)) return;
    if (tryIntentAction(pos, thought)) return;
    if (decision.action && decision.action !== 'idle') executeAction(decision.action, decision.direction);
}

function matchThoughtToTask(thought) {
    for (const [keyword, mapping] of Object.entries(THOUGHT_ACTION_MAP)) {
        if (thought.includes(keyword)) {
            return { action: mapping.action, fallback: mapping.fallback, target: null };
        }
    }
    return null;
}

function executeLocalBehavior() {
    if (gameState.currentTask) return;
    if (gameState.navTarget) {
        const currentAction = actionManager.getCurrentAction();
        if (currentAction && currentAction.name === 'walk') return;
    }
    const pos = { x: gameState.character.x, y: gameState.character.y };
    const thought = gameState.character.thought || '';
    if (thought && trySpatialMemoryAction(pos, thought)) return;
    if (thought && tryIntentAction(pos, thought)) return;

    const known = new Set(memorySystem.getExploredRooms());
    const unknown = ALL_ROOMS.filter(r => !known.has(r));
    if (unknown.length > 0 && Math.random() < 0.25) { exploreUnknownRoom(); return; }

    const furnitureActions = ['sit', 'read', 'eat', 'drink', 'watch_tv', 'use_computer', 'think', 'cook', 'exercise'];
    if (Math.random() < 0.35 && tryFurnitureAction(pos, furnitureActions)) return;
    if (Math.random() < 0.5 && tryWalkOrFallback(pos, null)) return;
    const fallbackActions = ['look_around', 'think', 'idle'];
    actionManager.startAction(fallbackActions[Math.floor(Math.random() * fallbackActions.length)]);
}

function executeAction(actionName, direction) {
    const pos = { x: gameState.character.x, y: gameState.character.y };
    if (actionName === 'walk' && direction) { tryWalkOrFallback(pos, direction); return; }
    const furnitureRequired = ['sit', 'read', 'sleep', 'cook', 'eat', 'drink', 'watch_tv', 'use_computer', 'shower', 'water_plants', 'look'];
    if (furnitureRequired.includes(actionName)) {
        if (tryFurnitureAction(pos, [actionName])) return;
        gameState.character.thought = '没找到能做这件事的地方...';
        actionManager.startAction('think');
        return;
    }
    const anywhereActions = ['clean', 'exercise', 'think', 'look_around', 'idle', 'wave', 'chat'];
    actionManager.startAction(actionName);
}

function checkForcedSchedule() {
    const hour = gameState.clock.hour;
    if (hour >= 23 || hour < 7) {
        if (!gameState.isSleeping) { gameState.isSleeping = true; gameState.isWorking = false; }
        return;
    }
    gameState.isSleeping = false;
    const wd = isWeekday(gameState.clock.year, gameState.clock.month, Math.floor(gameState.clock.day));
    if (wd && hour >= 9 && hour < 17) {
        if (!gameState.isWorking) { gameState.isWorking = true; }
        return;
    }
    gameState.isWorking = false;
}

function checkTaskCompletion() {
    if (!gameState.currentTask) return;
    if (gameState.currentTask.phase === 'executing') {
        const elapsed = (Date.now() - (gameState.currentTask.startedAt || Date.now())) / 1000;
        if (elapsed > 5) {
            gameState.currentTask = null;
            gameState.character.thought = null;
        }
    }
    if (gameState.currentTask && gameState.currentTask.phase === 'moving') {
        const elapsed = (Date.now() - (gameState.currentTask.startedAt || Date.now())) / 1000;
        if (elapsed > 30) { gameState.currentTask = null; gameState.navTarget = null; }
    }
}

function autoStartNpcDialog(npcA, npcB) {
    if (npcDialogPair) return;
    npcDialogPair = { a: npcA, b: npcB };
    npcDialogStage = 0;
    npcDialogTimer = 0;
    npcDialogMessages = [];

    const dialogs = generateDialogBetweenNPCs(npcA, npcB, relationshipSystem);
    const tone = dialogs[0].tone || 'neutral';
    relationshipSystem.recordInteraction(npcA.id, npcB.id, dialogs[0].text, tone);

    npcDialogMessages = [
        { npc: npcA, text: dialogs[0].text, action: dialogs[0].action || 'think' },
        { npc: npcB, text: dialogs[1].text, action: dialogs[1].action || 'wave' },
        ...(Math.random() < 0.4 ? [
            { npc: npcA, text: dialogs[0].text.split('').reverse().join('').slice(0,8) + '...', action: 'wave' },
            { npc: npcB, text: dialogs[1].text.split('').reverse().join('').slice(0,6) + '~', action: 'idle' },
        ] : []),
    ];

    showDialogBubble(npcA, dialogs[0].text, dialogs[0].action);
    setTimeout(() => {
        showDialogBubble(npcB, dialogs[1].text, dialogs[1].action);
    }, 2000);

    if (npcDialogMessages.length > 2) {
        setTimeout(() => {
            showDialogBubble(npcA, npcDialogMessages[2].text, npcDialogMessages[2].action);
        }, 4000);
        setTimeout(() => {
            showDialogBubble(npcB, npcDialogMessages[3].text, npcDialogMessages[3].action);
        }, 6000);
        setTimeout(() => { npcDialogPair = null; }, 10000);
    } else {
        setTimeout(() => { npcDialogPair = null; }, 8000);
    }
}

function showDialogBubble(npc, text, action) {
    activeDialogBubbles.push({ x: npc.x, y: npc.y, text: formatDialogBubble(text), isDialog: true, timer: 4.0 });
    npc.thought = text;
    if (action) npc.setAction(action);
}

function processNPCInteractions(deltaTime) {
    frameCount++;

    if (frameCount % 180 === 0 && !npcDialogPair) {
        const npcs = npcManager.getAllNPCs();
        for (let i = 0; i < npcs.length; i++) {
            for (let j = i + 1; j < npcs.length; j++) {
                const dx = npcs[i].x - npcs[j].x;
                const dy = npcs[i].y - npcs[j].y;
                if (Math.sqrt(dx * dx + dy * dy) < 100 && Math.random() < 0.3) {
                    autoStartNpcDialog(npcs[i], npcs[j]);
                    break;
                }
            }
            if (npcDialogPair) break;
        }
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
    checkTaskCompletion();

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

    gameState.character.hungerLevel = Math.min(1, gameState.character.hungerLevel + deltaTime * 0.003);
    if (gameState.character.hungerLevel > 0.7 && !gameState.currentTask && Math.random() < 0.003) {
        gameState.character.thought = '肚子好饿...';
        const match = matchThoughtToTask('肚子好饿...');
        if (match) {
            gameState.currentTask = { thought: '肚子好饿...', action: match.action, phase: 'moving', startedAt: Date.now() };
            const known = memorySystem.getKnownFurnitureForAction(match.action);
            if (known.length > 0) {
                navigateToward(pos, known[0].worldX, known[0].worldY, match.action, null);
            }
        }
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
    const wd = isWeekday(gameState.clock.year, gameState.clock.month, day);
    el.innerHTML = `${period} ${timeStr} · ${month}月${day}日 ${dow}${wd ? '' : ' (休)'} · ${gameState.clock.timeScale}x`;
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
            const actionLabel = actionNames[n.action] || n.action || '空闲';
            const rel = relationshipSystem ? relationshipSystem.getRelation(playerName, n.id) : {};
            let relIcon = '';
            if (rel.status === 'lover' || rel.status === 'close_friend') relIcon = ' ❤️';
            else if (rel.status === 'friend') relIcon = ' ⭐';
            else if (rel.affinity > 10) relIcon = ' 👍';
            const thoughtDisplay = n.thought || '';
            return `<div class="npc-item" onclick="window.__selectNpc && window.__selectNpc('${n.id}')">
                <span class="npc-dot" style="background:${n.skin}"></span>
                <span class="npc-name">${n.name}${relIcon}</span>
                <span class="npc-zone">${n.zone || ''}</span>
                <span class="npc-action">${actionLabel}</span>
                ${thoughtDisplay ? `<span class="npc-thought">💭 ${thoughtDisplay.slice(0, 15)}</span>` : ''}
            </div>`;
        }).join('');

        const bestFriends = getTopRelationships();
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

    updateGodPanel();
}

function updateGodPanel() {
    const panel = document.getElementById('god-panel');
    if (!panel || !npcManager) return;
    const npcs = npcManager.getAllNPCs();
    panel.innerHTML = npcs.map(n => {
        const actionNow = actionNames[n.action] || '空闲';
        const thoughtNow = n.thought || '';
        const moodEmoji = n.mood.pleasure > 0.6 ? '😊' : n.mood.pleasure > 0.3 ? '😐' : '😞';
        return `<div class="god-item" onclick="window.__selectNpc && window.__selectNpc('${n.id}')">
            <div class="god-header">
                <span class="god-dot" style="background:${n.skin}"></span>
                <span class="god-name">${n.name}</span>
                <span class="god-mood">${moodEmoji}</span>
                <span class="god-zone">${n.zone || '走廊'}</span>
            </div>
            <div class="god-action">🎯 ${actionNow}</div>
            ${thoughtNow ? `<div class="god-thought">💭 ${thoughtNow}</div>` : ''}
        </div>`;
    }).join('');

    const selfEl = document.getElementById('god-self');
    if (selfEl && personalityManager) {
        const name = personalityManager.getPersonality().name;
        const actionNow = actionNames[gameState.character.action] || '空闲';
        const thoughtNow = gameState.character.thought || '';
        const hunger = Math.floor(gameState.character.hungerLevel * 100);
        selfEl.innerHTML = `<div class="god-item self">
            <div class="god-header">
                <span class="god-dot" style="background:#4A90D9"></span>
                <span class="god-name">${name} (你)</span>
                <span class="god-hunger">🍽️ ${hunger}%</span>
            </div>
            <div class="god-action">🎯 ${actionNow}</div>
            ${thoughtNow ? `<div class="god-thought">💭 ${thoughtNow}</div>` : ''}
            ${gameState.currentTask ? `<div class="god-task">📋 任务: ${gameState.currentTask.thought}</div>` : ''}
        </div>`;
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
        const aRel = relationshipSystem.getRelation(npcs.find(n => n.name === a[0])?.id || '', npcs.find(n => n.name === a[1])?.id || '');
        const bRel = relationshipSystem.getRelation(npcs.find(n => n.name === b[0])?.id || '', npcs.find(n => n.name === b[1])?.id || '');
        return bRel.affinity - aRel.affinity;
    });
    return results.slice(0, 3);
}

function drawMiniMap() {
    if (!miniMapCtx) return;
    const w = miniMapCanvas.width, h = miniMapCanvas.height, s = 6;
    miniMapCtx.clearRect(0, 0, w, h);
    miniMapCtx.fillStyle = 'rgba(0,0,0,0.5)'; miniMapCtx.fillRect(0, 0, w, h);
    for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
            const tile = mapData[row] && mapData[row][col];
            if (tile === 1) miniMapCtx.fillStyle = '#5a4a3a';
            else if (tile === 2) miniMapCtx.fillStyle = '#c8b878';
            else miniMapCtx.fillStyle = '#3a3025';
            miniMapCtx.fillRect(col * s, row * s, s, s);
        }
    }
    const px = Math.floor(gameState.character.x / 32 + 22), py = Math.floor(gameState.character.y / 32 + 10);
    miniMapCtx.fillStyle = '#4A90D9'; miniMapCtx.fillRect(px * s - 2, py * s - 2, 5, 5);
    if (npcManager) {
        for (const npc of npcManager.getAllNPCs()) {
            const nx = Math.floor(npc.x / 32 + 22), ny = Math.floor(npc.y / 32 + 10);
            miniMapCtx.fillStyle = npc.skin; miniMapCtx.fillRect(nx * s - 1, ny * s - 1, 3, 3);
        }
    }
}

function renderGame(timestamp) {
    renderer.setCamera({ x: gameState.character.x, y: gameState.character.y, zoom: gameState.camera.zoom });
    renderer.setCharacterState({
        x: gameState.character.x, y: gameState.character.y,
        direction: gameState.character.direction, action: gameState.character.action,
        actionProgress: actionManager.getCurrentAction()?.progress || 0,
        thought: gameState.character.thought,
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
    updateTimeDisplay(); updateStatusBar(); drawMiniMap();
}

function setupDialogEvents() {
    document.getElementById('chat-btn')?.addEventListener('click', toggleChatModal);
    document.getElementById('chat-close')?.addEventListener('click', closeChatModal);
    document.getElementById('chat-overlay')?.addEventListener('click', closeChatModal);
    document.getElementById('chat-send')?.addEventListener('click', sendMessage);
    document.getElementById('chat-input')?.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });
}

function setupSettingsEvents() {
    document.getElementById('settings-btn')?.addEventListener('click', toggleSettingsModal);
    document.getElementById('settings-close')?.addEventListener('click', closeSettingsModal);
    document.getElementById('settings-overlay')?.addEventListener('click', closeSettingsModal);
    const timeScaleSelect = document.getElementById('setting-time-scale');
    if (timeScaleSelect) timeScaleSelect.addEventListener('change', () => { gameState.clock.timeScale = parseFloat(timeScaleSelect.value); });
    const zoomSelect = document.getElementById('setting-zoom');
    if (zoomSelect) zoomSelect.addEventListener('change', () => { gameState.camera.zoom = parseFloat(zoomSelect.value); });
    const apiKeyInput = document.getElementById('setting-api-key');
    const apiKeySave = document.getElementById('setting-api-key-save');
    const apiKeyStatus = document.getElementById('api-key-status');
    if (apiKeySave && apiKeyInput && apiKeyStatus) {
        apiKeySave.addEventListener('click', () => {
            const key = apiKeyInput.value.trim();
            if (key && key.startsWith('sk-')) { setApiKey(key); apiKeyInput.value = ''; apiKeyInput.placeholder = '已保存 ✓'; apiKeyStatus.textContent = `状态：${getApiKeyStatus().preview}`; showToast('API Key 已保存！', '🔑'); }
            else showToast('请输入以 sk- 开头的有效 Key', '⚠️');
        });
        const status = getApiKeyStatus();
        apiKeyStatus.textContent = status.hasKey ? `状态：${status.preview}` : '状态：未配置';
        if (status.hasKey) apiKeyInput.placeholder = '已配置（输入新Key可更换）';
    }
    const fastFwd = document.getElementById('btn-fast-fwd');
    const timeDisp = document.getElementById('setting-time-display');
    if (fastFwd) fastFwd.addEventListener('click', () => {
        gameState.clock.minute += 30;
        while (gameState.clock.minute >= 60) { gameState.clock.minute -= 60; gameState.clock.hour += 1; }
        while (gameState.clock.hour >= 24) { gameState.clock.hour -= 24; gameState.clock.day += 1; }
        if (timeDisp) timeDisp.textContent = `${String(Math.floor(gameState.clock.hour)).padStart(2,'0')}:${String(Math.floor(gameState.clock.minute)).padStart(2,'0')}`;
    });
}

function setupInputEvents() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.target.matches('input, textarea')) { e.preventDefault(); toggleChatModal(); }
        if (e.key === 'Escape') {
            if (document.getElementById('chat-modal')?.classList.contains('active')) closeChatModal();
            if (document.getElementById('settings-modal')?.classList.contains('active')) closeSettingsModal();
        }
        if (e.key === 'ArrowRight' && e.ctrlKey) {
            e.preventDefault();
            gameState.clock.minute += 60;
            while (gameState.clock.minute >= 60) { gameState.clock.minute -= 60; gameState.clock.hour += 1; }
            while (gameState.clock.hour >= 24) { gameState.clock.hour -= 24; gameState.clock.day += 1; }
            showToast('时间 +1 小时 ⏩', '⏩');
        }
    });

    window.__selectNpc = (npcId) => {
        gameState.selectedNpcId = npcId;
        const npc = npcManager.getAllNPCs().find(n => n.id === npcId);
        if (!npc) return;
        const reply = generatePlayerDialogReply('你好', npc);
        addChatMessage('ai', `${npc.name}：${reply.reply}`);
        activeDialogBubbles.push({ x: npc.x, y: npc.y, text: reply.reply, isDialog: true, timer: 3.0 });
    };

    document.getElementById('gameCanvas')?.addEventListener('click', (e) => {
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
    if (initialized) { updateGameState(deltaTime); renderGame(timestamp); }
    if (timestamp - lastShortTermUpdate > 10000) { lastShortTermUpdate = timestamp; memorySystem.forgetOldMemories(30); }
    requestAnimationFrame(gameLoop);
}

async function init() {
    console.log('[init] 多人公寓生活模拟器启动...');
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
    const nameEl = document.getElementById('character-name');
    if (nameEl) nameEl.textContent = personalityManager.getPersonality().name;
    await tileManager.loadTiles();
    renderer.setTileManager(tileManager);
    memorySystem.addLongTermMemory({ type: 'event', description: '搬进了这个公寓，认识了一群有趣的室友', importance: 5, emotion: 3 });
    decisionEngine = new AIDecisionEngine();
    decisionLoop = new DecisionLoop(decisionEngine, gameState.decisionInterval);
    decisionLoop.start(() => buildEnvironmentProvider(), (d) => handleDecision(d), (e) => console.log('[Loop] 错误:', e.message));
    setupDialogEvents(); setupSettingsEvents(); setupInputEvents();
    initialized = true;
    showToast('多人公寓生活模拟器已启动！', '🏠');
    console.log('[init] NPC数:', npcManager.getAllNPCs().length);
}
document.addEventListener('DOMContentLoaded', () => { init(); requestAnimationFrame(gameLoop); });
