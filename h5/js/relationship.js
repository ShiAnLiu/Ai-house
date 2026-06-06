const RELATIONSHIP_STORAGE_KEY = 'npc_relationships';

export class RelationshipSystem
{
    constructor()
    {
        this.relations = {};
        this.load();
    }

    _ensurePair(aId, bId)
    {
        if (aId === bId) return null;
        const key = [aId, bId].sort().join('::');
        if (!this.relations[key])
        {
            this.relations[key] = {
                pair: [aId, bId],
                affinity: 0,
                interactions: 0,
                lastInteraction: 0,
                topics: [],
                status: 'acquaintance',
                statusSince: Date.now(),
            };
        }
        return this.relations[key];
    }

    recordInteraction(aId, bId, topic, tone)
    {
        const rel = this._ensurePair(aId, bId);
        if (!rel) return;

        rel.interactions++;
        rel.lastInteraction = Date.now();
        if (topic) rel.topics.push({ topic, tone: tone || 'neutral', time: Date.now() });
        if (rel.topics.length > 20) rel.topics.shift();

        const toneBonus = tone === 'positive' ? 3 : tone === 'negative' ? -3 : 1;
        rel.affinity = Math.max(-100, Math.min(100, rel.affinity + toneBonus));

        this._updateStatus(rel);
        this.save();
    }

    _updateStatus(rel)
    {
        const aff = rel.affinity;
        const int = rel.interactions;

        if (aff >= 60 && int >= 5)
        {
            if (rel.status !== 'close_friend' && rel.status !== 'lover')
            {
                rel.status = 'close_friend';
                rel.statusSince = Date.now();
            }
        }
        else if (aff >= 80 && int >= 8)
        {
            if (rel.status !== 'lover')
            {
                rel.status = 'lover';
                rel.statusSince = Date.now();
            }
        }
        else if (aff >= 20 && int >= 3)
        {
            if (rel.status === 'acquaintance')
            {
                rel.status = 'friend';
                rel.statusSince = Date.now();
            }
        }
        else if (aff < -30)
        {
            rel.status = 'conflict';
            rel.statusSince = Date.now();
        }
        else if (aff < 0 && int >= 2)
        {
            rel.status = 'strained';
            rel.statusSince = Date.now();
        }
    }

    getRelation(aId, bId)
    {
        if (aId === bId) return { affinity: 100, status: 'self' };
        return this._ensurePair(aId, bId) || {};
    }

    getStatusLabel(aId, bId)
    {
        const rel = this.getRelation(aId, bId);
        const labels = {
            'self': '自己',
            'acquaintance': '点头之交',
            'friend': '朋友',
            'close_friend': '好朋友',
            'lover': '❤️ 恋人',
            'strained': '关系紧张',
            'conflict': '有矛盾',
        };
        return labels[rel.status] || '路人';
    }

    getFriendsOf(npcId, allNPCs)
    {
        const result = [];
        for (const other of allNPCs)
        {
            if (other.id === npcId) continue;
            const rel = this.getRelation(npcId, other.id);
            if (rel.affinity > 20) result.push({ npc: other, affinity: rel.affinity, status: rel.status });
        }
        result.sort((a, b) => b.affinity - a.affinity);
        return result;
    }

    getBestFriend(npcId, allNPCs)
    {
        const friends = this.getFriendsOf(npcId, allNPCs);
        return friends.length > 0 ? friends[0] : null;
    }

    getDialogueTone(aId, bId)
    {
        const rel = this.getRelation(aId, bId);
        if (rel.status === 'lover') return 'affectionate';
        if (rel.status === 'close_friend' || rel.status === 'friend') return 'friendly';
        if (rel.status === 'strained' || rel.status === 'conflict') return 'cold';
        return 'neutral';
    }

    save()
    {
        try
        {
            localStorage.setItem(RELATIONSHIP_STORAGE_KEY, JSON.stringify(this.relations));
        }
        catch (e) { }
    }

    load()
    {
        try
        {
            const raw = localStorage.getItem(RELATIONSHIP_STORAGE_KEY);
            if (raw) this.relations = JSON.parse(raw);
        }
        catch (e) { this.relations = {}; }
    }
}
