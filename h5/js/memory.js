const STOP_WORDS = new Set([
    '的', '了', '是', '在', '我', '有', '和', '就', '不', '人', '都', '一', '一个',
    '上', '也', '很', '到', '说', '要', '去', '你', '会', '着', '没有', '看', '好',
    '自己', '这', '他', '她', '它', '们', '那', '什么', '怎么', '哪', '吗', '啊',
    '吧', '呢', '哦', '嗯', '哈', '呀', '啦', '嘛', '嘿', '哇',
    '但', '还', '被', '把', '让', '给', '从', '向', '对', '跟', '与', '或',
    '可以', '应该', '已经', '因为', '所以', '如果', '虽然', '但是', '然后',
    '这个', '那个', '这里', '那里', '现在', '刚才', '之前', '以后',
    '来', '去', '做', '想', '觉得', '知道', '喜欢', '爱', '可以',
])

const STORAGE_KEY = 'long_term_memories'
const SPATIAL_KEY = 'spatial_memory'
const MAX_EVENTS = 5
const MAX_DIALOG = 10

function generateId()
{
    return 'mem_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
}

function extractKeywords(text)
{
    if (!text)
    {
        return []
    }
    const segments = text.split(/[\s,，。！？：；、""''（）()【】《》…—\-\.\!\?\:;]+/)
    const keywords = []
    for (const seg of segments)
    {
        const trimmed = seg.trim()
        if (trimmed.length >= 2 && !STOP_WORDS.has(trimmed))
        {
            keywords.push(trimmed)
        }
    }
    return keywords
}

function daysBetween(isoString, now)
{
    const then = new Date(isoString).getTime()
    return Math.max(0, (now - then) / (1000 * 60 * 60 * 24))
}

function formatRelativeTime(timestamp)
{
    const now = Date.now()
    const diff = now - new Date(timestamp).getTime()
    const seconds = Math.floor(diff / 1000)
    if (seconds < 60)
    {
        return '刚刚'
    }
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60)
    {
        return minutes + '分钟前'
    }
    const hours = Math.floor(minutes / 60)
    if (hours < 24)
    {
        return hours + '小时前'
    }
    const days = Math.floor(hours / 24)
    if (days < 30)
    {
        return days + '天前'
    }
    const months = Math.floor(days / 30)
    return months + '个月前'
}

export class MemorySystem {
    constructor()
    {
        this._shortTermEvents = []
        this._shortTermDialog = []
        this._longTermMemories = []
        this._forgottenIds = new Set()
        this._relationship = 0
        this._discoveredFurniture = {}
        this._visitedRooms = {}
        this.load()
        this.loadSpatial()
    }

    discoverFurniture(furnitureId, name, col, row, worldX, worldY, actions, zone)
    {
        if (!furnitureId) return;
        const key = furnitureId;
        if (this._discoveredFurniture[key])
        {
            this._discoveredFurniture[key].visitCount++;
            this._discoveredFurniture[key].lastSeen = Date.now();
        }
        else
        {
            this._discoveredFurniture[key] = {
                id: furnitureId,
                name: name,
                col: col,
                row: row,
                worldX: worldX,
                worldY: worldY,
                actions: actions || [],
                zone: zone || '',
                discoveredAt: Date.now(),
                lastSeen: Date.now(),
                visitCount: 1
            };
        }
        this.saveSpatial();
        return this._discoveredFurniture[key];
    }

    discoverRoom(zoneName, col, row)
    {
        if (!zoneName || zoneName === '未知区域') return;
        const key = zoneName;
        if (!this._visitedRooms[key])
        {
            this._visitedRooms[key] = {
                name: zoneName,
                firstEntry: { col, row },
                discoveredAt: Date.now(),
                visitCount: 0,
                lastVisit: Date.now()
            };
        }
        this._visitedRooms[key].visitCount++;
        this._visitedRooms[key].lastVisit = Date.now();
        this.saveSpatial();
    }

    getKnownFurnitureForAction(actionName)
    {
        const results = [];
        for (const [id, furn] of Object.entries(this._discoveredFurniture))
        {
            if (furn.actions && furn.actions.includes(actionName))
            {
                results.push({ ...furn });
            }
        }
        results.sort((a, b) => b.visitCount - a.visitCount);
        return results;
    }

    getExploredRooms()
    {
        return Object.keys(this._visitedRooms);
    }

    getAllKnownRooms()
    {
        return Object.values(this._visitedRooms);
    }

    getFurnitureSummary()
    {
        const list = [];
        for (const [id, furn] of Object.entries(this._discoveredFurniture))
        {
            list.push({ name: furn.name, zone: furn.zone, col: furn.col, row: furn.row, visits: furn.visitCount });
        }
        list.sort((a, b) => b.visits - a.visits);
        return list;
    }

    getRoomFamiliarity(zoneName)
    {
        if (!this._visitedRooms[zoneName]) return 0;
        const room = this._visitedRooms[zoneName];
        const daysSince = (Date.now() - room.discoveredAt) / (1000 * 60 * 60 * 24);
        return Math.min(10, room.visitCount * (1 + 1 / (1 + daysSince * 0.01)));
    }

    saveSpatial()
    {
        try
        {
            const data = {
                furniture: this._discoveredFurniture,
                rooms: this._visitedRooms
            };
            localStorage.setItem(SPATIAL_KEY, JSON.stringify(data));
        }
        catch (e)
        {
            console.warn('[SpatialMemory] 保存失败:', e);
        }
    }

    loadSpatial()
    {
        try
        {
            const raw = localStorage.getItem(SPATIAL_KEY);
            if (raw)
            {
                const data = JSON.parse(raw);
                this._discoveredFurniture = data.furniture || {};
                this._visitedRooms = data.rooms || {};
            }
        }
        catch (e)
        {
            console.warn('[SpatialMemory] 读取失败:', e);
            this._discoveredFurniture = {};
            this._visitedRooms = {};
        }
    }

    addShortTermEvent(event)
    {
        if (!event || !event.description)
        {
            return
        }
        const entry = {
            type: 'scene_event',
            timestamp: Date.now(),
            description: event.description || '',
            location: event.location || '',
            importance: event.importance || 1
        }
        this._shortTermEvents.push(entry)
        if (this._shortTermEvents.length > MAX_EVENTS)
        {
            this._shortTermEvents.shift()
        }
    }

    getShortTermEvents()
    {
        return [...this._shortTermEvents]
    }

    addDialogTurn(role, content)
    {
        if (!content)
        {
            return
        }
        const entry = {
            type: 'dialog',
            timestamp: Date.now(),
            role: role,
            content: content
        }
        this._shortTermDialog.push(entry)
        if (this._shortTermDialog.length > MAX_DIALOG)
        {
            this._shortTermDialog.shift()
        }
    }

    getRecentDialog(limit)
    {
        const total = this._shortTermDialog.length
        if (!limit || limit >= total)
        {
            return [...this._shortTermDialog]
        }
        return this._shortTermDialog.slice(total - limit)
    }

    addLongTermMemory(memory)
    {
        if (!memory || !memory.description)
        {
            return null
        }
        const now = new Date().toISOString()
        const keywords = extractKeywords(memory.description)
        const relatedTo = []

        for (const existing of this._longTermMemories)
        {
            if (existing._forgotten)
            {
                continue
            }
            for (const kw of keywords)
            {
                if (existing.keywords && existing.keywords.includes(kw))
                {
                    if (!relatedTo.includes(existing.id))
                    {
                        relatedTo.push(existing.id)
                    }
                    break
                }
            }
        }

        const entry = {
            id: generateId(),
            type: memory.type || 'event',
            timestamp: memory.timestamp || now,
            description: memory.description,
            keywords: keywords,
            emotion: typeof memory.emotion === 'number' ? memory.emotion : 0,
            importance: typeof memory.importance === 'number' ? Math.min(10, Math.max(1, memory.importance)) : 5,
            related_to: memory.related_to || relatedTo,
            repeat_count: memory.repeat_count || 0,
            _forgotten: false
        }

        this._longTermMemories.push(entry)
        this.save()
        return entry.id
    }

    searchMemories(keywords, limit)
    {
        if (!keywords || keywords.length === 0)
        {
            return []
        }
        limit = limit || 5
        const now = Date.now()
        const scored = []

        for (const mem of this._longTermMemories)
        {
            if (mem._forgotten)
            {
                continue
            }
            let matchCount = 0
            for (const kw of keywords)
            {
                if (mem.keywords && mem.keywords.some(mk => mk.includes(kw) || kw.includes(mk)))
                {
                    matchCount++
                }
            }
            if (matchCount === 0)
            {
                const descLower = mem.description.toLowerCase()
                for (const kw of keywords)
                {
                    if (descLower.includes(kw.toLowerCase()))
                    {
                        matchCount += 0.5
                    }
                }
            }
            if (matchCount === 0)
            {
                continue
            }

            const days = daysBetween(mem.timestamp, now)
            const timeDecay = 1 / (1 + days * 0.01)
            const emotionBonus = Math.abs(mem.emotion) * 0.2
            const importanceBonus = mem.importance * 0.3
            const score = matchCount * 1.0 + timeDecay + emotionBonus + importanceBonus

            scored.push({ memory: mem, score: score })
        }

        scored.sort((a, b) => b.score - a.score)
        const results = scored.slice(0, limit)
        for (const item of results)
        {
            item.memory.repeat_count = (item.memory.repeat_count || 0) + 1
        }
        this.save()
        return results.map(item => item.memory)
    }

    getAllMemories()
    {
        return [...this._longTermMemories].filter(m => !m._forgotten)
    }

    buildMemoryContext(currentScene, currentKeywords)
    {
        const lines = []

        if (this._shortTermEvents.length > 0)
        {
            lines.push('[近期事件]')
            for (const event of this._shortTermEvents)
            {
                const relTime = formatRelativeTime(event.timestamp)
                const locStr = event.location ? '在' + event.location : ''
                lines.push('- ' + relTime + locStr + event.description)
            }
            lines.push('')
        }

        if (currentKeywords && currentKeywords.length > 0)
        {
            const related = this.searchMemories(currentKeywords, 5)
            if (related.length > 0)
            {
                lines.push('[相关记忆]')
                for (const mem of related)
                {
                    const date = new Date(mem.timestamp).toLocaleDateString('zh-CN')
                    const emoLabel = mem.emotion > 0 ? '（正面记忆）' : mem.emotion < 0 ? '（负面记忆）' : ''
                    lines.push('- ' + date + ': ' + mem.description + emoLabel)
                }
                lines.push('')
            }
        }

        if (this._shortTermDialog.length > 0)
        {
            lines.push('[最近对话]')
            const recentDialog = this.getRecentDialog(6)
            for (const turn of recentDialog)
            {
                const label = turn.role === 'user' ? '用户' : '你'
                lines.push(label + ': ' + turn.content)
            }
        }

        return lines.join('\n')
    }

    getMemoryDescription()
    {
        const total = this._longTermMemories.length
        if (total === 0)
        {
            return '暂无长期记忆'
        }
        const active = this._longTermMemories.filter(m => !m._forgotten)
        let latest = null
        let latestTime = 0
        for (const mem of active)
        {
            const t = new Date(mem.timestamp).getTime()
            if (t > latestTime)
            {
                latestTime = t
                latest = mem
            }
        }
        const forgottenCount = total - active.length
        let desc = '共 ' + active.length + ' 条记忆'
        if (forgottenCount > 0)
        {
            desc += '（' + forgottenCount + ' 条已遗忘）'
        }
        if (latest)
        {
            const date = new Date(latest.timestamp).toLocaleDateString('zh-CN')
            desc += '，最近一条是 ' + date + ': ' + latest.description.slice(0, 30)
            if (latest.description.length > 30)
            {
                desc += '...'
            }
        }
        return desc
    }

    save()
    {
        try
        {
            const data = {
                memories: this._longTermMemories,
                relationship: this._relationship,
                forgottenIds: [...this._forgottenIds]
            }
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
        }
        catch (e)
        {
            console.warn('[MemorySystem] 保存记忆失败:', e)
        }
    }

    load()
    {
        try
        {
            const raw = localStorage.getItem(STORAGE_KEY)
            if (raw)
            {
                const data = JSON.parse(raw)
                this._longTermMemories = data.memories || []
                this._relationship = typeof data.relationship === 'number' ? data.relationship : 0
                this._forgottenIds = new Set(data.forgottenIds || [])
            }
        }
        catch (e)
        {
            console.warn('[MemorySystem] 读取记忆失败:', e)
            this._longTermMemories = []
            this._relationship = 0
            this._forgottenIds = new Set()
        }
    }

    exportMemories()
    {
        const data = {
            exportTime: new Date().toISOString(),
            totalMemories: this._longTermMemories.length,
            memories: this._longTermMemories,
            shortTermEvents: this._shortTermEvents,
            shortTermDialog: this._shortTermDialog,
            relationship: this.getRelationship()
        }
        return JSON.stringify(data, null, 2)
    }

    clearShortTerm()
    {
        this._shortTermEvents = []
        this._shortTermDialog = []
    }

    forgetOldMemories(daysOld)
    {
        daysOld = daysOld || 30
        const now = Date.now()
        let count = 0
        for (const mem of this._longTermMemories)
        {
            if (mem._forgotten)
            {
                continue
            }
            const days = daysBetween(mem.timestamp, now)
            if (days >= daysOld && mem.importance < 5)
            {
                mem._forgotten = true
                this._forgottenIds.add(mem.id)
                count++
            }
        }
        this.save()
        return count
    }

    getRelationship()
    {
        const active = this._longTermMemories.filter(m => !m._forgotten)
        if (active.length === 0)
        {
            return Math.max(-100, Math.min(100, this._relationship))
        }
        let totalWeight = 0
        let weightedEmotion = 0
        for (const mem of active)
        {
            const importance = mem.importance || 5
            const recencyBonus = 1 + mem.repeat_count * 0.1
            const weight = importance * recencyBonus
            weightedEmotion += mem.emotion * weight
            totalWeight += weight
        }
        const avgEmotion = totalWeight > 0 ? weightedEmotion / totalWeight : 0
        const emotionScaled = avgEmotion * 20
        const raw = this._relationship + emotionScaled
        return Math.round(Math.max(-100, Math.min(100, raw)))
    }

    updateRelationship(delta)
    {
        this._relationship += delta
        this._relationship = Math.max(-100, Math.min(100, this._relationship))
        this.save()
    }
}
