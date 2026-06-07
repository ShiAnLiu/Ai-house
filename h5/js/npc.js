const NPC_PERSONALITIES = [
    {
        name: '小明', skin: '#4A90D9', hair: '#1a0a00', traits: { outgoing: 8, curiosity: 9, diligence: 6 },
        likes: ['打游戏', '吃零食', '看电影'], dislikes: ['早起', '打扫'], catchphrases: ['牛啊！', '这也太酷了吧'],
        schedule: { 7: 'wake', 9: 'use_computer', 12: 'eat', 14: 'use_computer', 18: 'watch_tv', 23: 'sleep' }
    },
    {
        name: '小红', skin: '#E8A0A0', hair: '#3a1010', traits: { outgoing: 7, curiosity: 6, diligence: 8 },
        likes: ['读书', '烹饪', '瑜伽'], dislikes: ['噪音', '熬夜'], catchphrases: ['哇塞~', '好棒！'],
        schedule: { 7: 'wake', 8: 'exercise', 10: 'read', 12: 'cook', 15: 'read', 18: 'cook', 23: 'sleep' }
    },
    {
        name: '老王', skin: '#C8A882', hair: '#3a3a3a', traits: { outgoing: 5, curiosity: 5, diligence: 7 },
        likes: ['喝茶', '看报纸', '下棋'], dislikes: ['吵闹', '外卖'], catchphrases: ['嗯，有意思', '让我想想...'],
        schedule: { 7: 'wake', 9: 'think', 10: 'read', 12: 'drink', 14: 'exercise', 17: 'watch_tv', 23: 'sleep' }
    },
    {
        name: '小李', skin: '#FFD89B', hair: '#2a1a0a', traits: { outgoing: 9, curiosity: 8, diligence: 4 },
        likes: ['社交', '运动', '音乐'], dislikes: ['无聊', '早起'], catchphrases: ['哈哈！', '冲！'],
        schedule: { 8: 'wake', 10: 'exercise', 12: 'eat', 14: 'use_computer', 17: 'watch_tv', 20: 'sit', 24: 'sleep' }
    },
];

const NPC_COLORS = ['#4A90D9', '#E8A0A0', '#C8A882', '#FFD89B'];
const HAIR_COLORS = ['#1a0a00', '#3a1010', '#3a3a3a', '#2a1a0a'];

function generateNPCName(index)
{
    if (index < NPC_PERSONALITIES.length) return NPC_PERSONALITIES[index].name;
    const extras = ['阿杰', '小美', '大壮', '花花', '阿飞', '小鹿', '大叔', '玲玲'];
    return extras[(index - NPC_PERSONALITIES.length) % extras.length];
}

function generateNPCPersonality(index)
{
    if (index < NPC_PERSONALITIES.length) return { ...NPC_PERSONALITIES[index] };
    const base = NPC_PERSONALITIES[index % NPC_PERSONALITIES.length];
    return {
        ...base,
        name: generateNPCName(index),
        skin: NPC_COLORS[index % NPC_COLORS.length],
        hair: HAIR_COLORS[index % HAIR_COLORS.length],
    };
}

export class NPC
{
    constructor(id, index, spawnX, spawnY)
    {
        this.id = id;
        this.index = index;
        const persona = generateNPCPersonality(index);
        this.name = persona.name;
        this.skin = persona.skin;
        this.hair = persona.hair;
        this.traits = persona.traits;
        this.likes = persona.likes;
        this.dislikes = persona.dislikes;
        this.catchphrases = persona.catchphrases;
        this.schedule = persona.schedule;

        this.x = spawnX;
        this.y = spawnY;
        this.targetX = spawnX;
        this.targetY = spawnY;
        this.direction = 'down';
        this.action = 'idle';
        this.actionProgress = 0;
        this.thought = null;
        this.zone = '';
        this.isMoving = false;
        this.mood = { pleasure: 0.7, energy: 0.8 };
        this.lastDecisionTime = 0;
        this.dialogCooldown = 0;
        this.currentDialogTarget = null;
    }

    update(deltaTime, sceneManager, memorySystem)
    {
        this.dialogCooldown = Math.max(0, this.dialogCooldown - deltaTime);
    }

    getDecision(hour, sceneManager)
    {
        const sched = this.schedule;
        const period = this._getPeriod(hour);

        if (sched && sched[hour])
        {
            const action = sched[hour];
            if (action === 'wake') return { action: 'idle', direction: 'down', thought: '新的一天~' };
            if (action === 'sleep') return { action: 'sleep', direction: 'down', thought: 'zzz...' };
            return { action, direction: 'down', thought: this._getActivityThought(action) };
        }

        const rand = Math.random();
        if (rand < 0.3)
        {
            const dirs = ['up', 'down', 'left', 'right'];
            return {
                action: 'walk',
                direction: dirs[Math.floor(Math.random() * 4)],
                thought: this._getIdleThought()
            };
        }
        else if (rand < 0.55)
        {
            const actions = ['sit', 'read', 'think', 'look_around', 'eat', 'drink', 'watch_tv',
                'use_computer', 'exercise', 'water_plants'];
            return {
                action: actions[Math.floor(Math.random() * actions.length)],
                direction: 'down',
                thought: this._getIdleThought()
            };
        }
        else
        {
            return { action: 'look_around', direction: 'down', thought: this._getIdleThought() };
        }
    }

    _getPeriod(hour)
    {
        if (hour >= 7 && hour < 12) return 'morning';
        if (hour >= 12 && hour < 14) return 'noon';
        if (hour >= 14 && hour < 18) return 'afternoon';
        if (hour >= 18 && hour < 22) return 'evening';
        return 'night';
    }

    _getActivityThought(action)
    {
        const thoughts = {
            eat: ['好香啊~', '该吃饭了', '肚子饿了', '今天吃点什么呢'],
            drink: ['喝杯东西', '好渴', '泡杯茶喝', '咖啡时间'],
            cook: ['该做饭了', '今天做个新菜', '厨艺展示时间'],
            read: ['看书真有意思', '学习使人进步', '这章写得真好'],
            use_computer: ['写点代码', '查查资料', '处理下邮件'],
            watch_tv: ['看看有什么节目', '追剧时间', '放松一下'],
            exercise: ['活动活动筋骨', '运动一下', '出出汗'],
            sit: ['休息一会儿', '好舒服啊', '放空一下'],
            water_plants: ['花儿该浇水了', '郁郁葱葱啊', '真好看'],
            think: ['让我想想...', '这个问题有意思', '嗯...'],
        };
        const list = thoughts[action] || ['嗯...'];
        return list[Math.floor(Math.random() * list.length)];
    }

    _getIdleThought()
    {
        const thoughts = [
            '今天天气不错', '有点饿了', '该活动一下了',
            '好安静啊', '看看有什么要做的', '嗯...',
            '公寓里真热闹', '该去喝杯水', '想找人说说话'
        ];
        return thoughts[Math.floor(Math.random() * thoughts.length)];
    }

    setAction(actionName)
    {
        this.action = actionName;
        this.actionProgress = 0;
    }
}

export class NPCManager
{
    constructor()
    {
        this.npcs = [];
        this._idCounter = 0;
        this._decisionInterval = 2.0;
        this._lastGlobalDecision = 0;
        this._interactionQueue = [];
    }

    addNPC(x, y)
    {
        const npc = new NPC('npc_' + (this._idCounter++), this.npcs.length, x, y);
        this.npcs.push(npc);
        return npc;
    }

    removeNPC(npcId)
    {
        this.npcs = this.npcs.filter(n => n.id !== npcId);
    }

    getAllNPCs()
    {
        return this.npcs;
    }

    getNPCAt(x, y, range)
    {
        range = range || 48;
        for (const npc of this.npcs)
        {
            const dx = npc.x - x;
            const dy = npc.y - y;
            if (Math.sqrt(dx * dx + dy * dy) <= range) return npc;
        }
        return null;
    }

    getNearbyNPCs(x, y, range)
    {
        range = range || 96;
        return this.npcs.filter(n =>
        {
            const dx = n.x - x;
            const dy = n.y - y;
            return Math.sqrt(dx * dx + dy * dy) <= range;
        });
    }

    getNPCsInZone(zoneName)
    {
        return this.npcs.filter(n => n.zone === zoneName);
    }

    updateAll(deltaTime, gameHour, sceneManager, memorySystem)
    {
        for (const npc of this.npcs)
        {
            npc.update(deltaTime, sceneManager, memorySystem);
        }

        this._lastGlobalDecision += deltaTime;
        if (this._lastGlobalDecision > this._decisionInterval)
        {
            this._lastGlobalDecision = 0;
            this._makeDecisions(gameHour, sceneManager);
            this._processInteractions();
        }
    }

    _makeDecisions(hour, sceneManager)
    {
        for (const npc of this.npcs)
        {
            if (npc.isMoving) continue;
            if (npc.dialogCooldown > 0) continue;

            const decision = npc.getDecision(hour, sceneManager);

            if (decision.action === 'walk' && decision.direction)
            {
                const pos = { x: npc.x, y: npc.y };
                const deltas = { up: [0, -32], down: [0, 32], left: [-32, 0], right: [32, 0] };
                const d = deltas[decision.direction];

                if (sceneManager.canMove(pos.x, pos.y, decision.direction))
                {
                    const targetX = pos.x + d[0];
                    const targetY = pos.y + d[1];
                    npc.targetX = targetX;
                    npc.targetY = targetY;
                    npc.direction = decision.direction;
                    npc.isMoving = true;
                    npc.action = 'walk';
                }
                else
                {
                    const dirs = ['up', 'down', 'left', 'right'];
                    const shuffled = dirs.sort(() => Math.random() - 0.5);
                    for (const dir of shuffled)
                    {
                        const dd = deltas[dir];
                        if (sceneManager.canMove(pos.x, pos.y, dir))
                        {
                            npc.targetX = pos.x + dd[0];
                            npc.targetY = pos.y + dd[1];
                            npc.direction = dir;
                            npc.isMoving = true;
                            npc.action = 'walk';
                            break;
                        }
                    }
                }
            }
            else
            {
                npc.setAction(decision.action);
                npc.isMoving = false;
            }

            npc.thought = decision.thought;
            npc.dialogCooldown = 2.0 + Math.random() * 4.0;
        }
    }

    _processInteractions()
    {
        for (let i = 0; i < this.npcs.length; i++)
        {
            for (let j = i + 1; j < this.npcs.length; j++)
            {
                const a = this.npcs[i];
                const b = this.npcs[j];
                const dx = a.x - b.x;
                const dy = a.y - b.y;
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist < 80 && Math.random() < 0.08)
                {
                    this._interactionQueue.push({
                        type: 'npc_npc',
                        from: a,
                        to: b,
                        time: Date.now()
                    });
                }
            }
        }

        while (this._interactionQueue.length > 5)
        {
            this._interactionQueue.shift();
        }
    }

    dequeueInteraction()
    {
        if (this._interactionQueue.length === 0) return null;
        const now = Date.now();
        if (now - this._interactionQueue[0].time > 8000)
        {
            this._interactionQueue.shift();
            return null;
        }
        return this._interactionQueue[0];
    }

    confirmInteraction()
    {
        this._interactionQueue.shift();
    }

    updateMovement(deltaTime, sceneManager)
    {
        const MOVE_SPEED = 80;
        for (const npc of this.npcs)
        {
            if (!npc.isMoving) continue;

            const dx = npc.targetX - npc.x;
            const dy = npc.targetY - npc.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < 2)
            {
                npc.x = npc.targetX;
                npc.y = npc.targetY;
                npc.isMoving = false;
                npc.action = 'idle';
                npc.zone = sceneManager.getZone(npc.x, npc.y);
                continue;
            }

            const step = MOVE_SPEED * deltaTime;
            const ratio = Math.min(step / dist, 1);
            npc.x += dx * ratio;
            npc.y += dy * ratio;
            npc.zone = sceneManager.getZone(npc.x, npc.y);
        }
    }
}
