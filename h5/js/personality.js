export class PersonalityManager {
    constructor()
    {
        this._personality = null;
        this._lifeEvents = [];
        this._mood = { pleasure: 0.7, energy: 0.8, curiosity: 0.8 };
        this._initialCuriosity = 0.8;
        this._loaded = false;
    }

    async loadPersonality()
    {
        try
        {
            const saved = localStorage.getItem('personality');
            if (saved)
            {
                this._personality = JSON.parse(saved);
                console.log('[PersonalityManager] 从 localStorage 加载人格');
            }
            else
            {
                const response = await fetch('assets/personality.json');
                this._personality = await response.json();
                console.log('[PersonalityManager] 从文件加载默认人格');
            }
        }
        catch (e)
        {
            console.warn('[PersonalityManager] 加载失败，使用内置默认值:', e);
            this._personality = {
                name: '小明',
                age: 25,
                job: '程序员',
                traits: { curiosity: 8, activity: 6, social: 4, tidiness: 7, emotional_stability: 5 },
                likes: ['猫', '咖啡', '下雨天'],
                dislikes: ['吵闹', '早起'],
                habits: ['每周打扫一次', '睡前看书', '早上喝咖啡'],
                catchphrases: ['嗯...让我想想', '有意思'],
                backstory: '一个在上海独居的程序员，性格偏内向但好奇心强'
            };
        }

        this._loadLifeEvents();
        this._initialCuriosity = (this._personality.traits.curiosity || 8) / 10;
        this._mood.curiosity = this._initialCuriosity;
        this._loaded = true;
        return this._personality;
    }

    savePersonality()
    {
        try
        {
            if (this._personality)
            {
                localStorage.setItem('personality', JSON.stringify(this._personality));
            }
        }
        catch (e)
        {
            console.warn('[PersonalityManager] 保存人格失败:', e);
        }
    }

    getPersonality()
    {
        return this._personality;
    }

    getPersonalityDescription()
    {
        if (!this._personality)
        {
            return '';
        }
        const p = this._personality;
        const traitsDesc = Object.entries(p.traits)
            .map(([k, v]) => {
                const labels = {
                    curiosity: '好奇心',
                    activity: '活跃度',
                    social: '社交性',
                    tidiness: '整洁度',
                    emotional_stability: '情绪稳定性'
                };
                const label = labels[k] || k;
                const level = v >= 8 ? '很高' : v >= 6 ? '比较高' : v >= 4 ? '一般' : '偏低';
                return `${label}${level}(${v}/10)`;
            })
            .join('，');

        return `你叫${p.name}，${p.age}岁，职业是${p.job}。性格特征：${traitsDesc}。你喜欢${p.likes.join('、')}。你不喜欢${p.dislikes.join('、')}。你习惯${p.habits.join('、')}。你的口头禅是${p.catchphrases.join('、')}。${p.backstory}`;
    }

    updatePersonality(newJson)
    {
        this._personality = newJson;
        this.savePersonality();
        this._mood.curiosity = (newJson.traits.curiosity || 8) / 10;
    }

    exportPersonality()
    {
        return JSON.stringify({
            personality: this._personality,
            lifeEvents: this._lifeEvents,
            mood: this._mood
        }, null, 2);
    }

    _loadLifeEvents()
    {
        try
        {
            const saved = localStorage.getItem('life_events');
            if (saved)
            {
                this._lifeEvents = JSON.parse(saved);
            }
        }
        catch (e)
        {
            this._lifeEvents = [];
        }
    }

    addLifeEvent(event)
    {
        const entry = {
            date: new Date().toISOString().split('T')[0],
            time: new Date().toTimeString().split(' ')[0].slice(0, 5),
            type: event.type || 'user_action',
            description: event.description || '',
            importance: event.importance || 5,
            mood_impact: event.mood_impact || 0
        };
        this._lifeEvents.push(entry);
        if (this._lifeEvents.length > 200)
        {
            this._lifeEvents = this._lifeEvents.slice(-200);
        }
        try
        {
            localStorage.setItem('life_events', JSON.stringify(this._lifeEvents));
        }
        catch (e) { }
        return entry;
    }

    getLifeEvents(limit)
    {
        const events = [...this._lifeEvents].reverse();
        if (limit && limit > 0)
        {
            return events.slice(0, limit);
        }
        return events;
    }

    getLifeEventsDescription()
    {
        const recent = this.getLifeEvents(5);
        if (recent.length === 0)
        {
            return '最近没什么特别的事情发生。';
        }
        return recent.map(e => `  - ${e.date} ${e.time}: ${e.description}`).join('\n');
    }

    shouldRewritePersonality()
    {
        const now = new Date();
        const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const recentEvents = this._lifeEvents.filter(e => {
            const d = new Date(e.date);
            return d >= thirtyDaysAgo && d <= now;
        });

        if (recentEvents.length < 3)
        {
            return false;
        }

        const workBadEvents = recentEvents.filter(e => e.type === 'work' && e.importance >= 6);
        if (workBadEvents.length >= 3)
        {
            const sorted = workBadEvents.sort((a, b) => new Date(a.date) - new Date(b.date));
            let consecutiveDays = 1;
            for (let i = 1; i < sorted.length; i++)
            {
                const prev = new Date(sorted[i - 1].date);
                const curr = new Date(sorted[i].date);
                const diffDays = Math.round((curr - prev) / (24 * 60 * 60 * 1000));
                if (diffDays <= 1)
                {
                    consecutiveDays++;
                    if (consecutiveDays >= 3)
                    {
                        return true;
                    }
                }
                else
                {
                    consecutiveDays = 1;
                }
            }
        }

        const healthBadEvents = recentEvents.filter(e => e.type === 'health' && e.importance >= 8);
        if (healthBadEvents.length > 0)
        {
            return true;
        }

        return false;
    }

    async triggerRewrite(apiCallFn)
    {
        if (!this._personality)
        {
            return null;
        }

        const recentEvents = this.getLifeEvents(20);
        const eventsStr = recentEvents.map(e =>
            `${e.date} ${e.time} [${e.type}] ${e.description} (重要性:${e.importance})`
        ).join('\n');

        const messages = [
            {
                role: 'system',
                content: '你是一个角色人格生成器。根据角色当前的人格和近期人生经历，生成一份更新后的人格JSON。保持核心特质基本不变，但可以根据经历做轻微的偏移调整。直接输出JSON，不要其他文字。'
            },
            {
                role: 'user',
                content: `当前人格: ${JSON.stringify(this._personality, null, 2)}\n\n近期人生事件:\n${eventsStr}\n\n请根据这些经历重写人格JSON，格式保持不变，traits值范围0-10。`
            }
        ];

        try
        {
            const result = await apiCallFn(messages, {
                temperature: 0.8,
                max_tokens: 512,
                response_format: { type: 'json_object' }
            });

            if (result.error)
            {
                console.warn('[PersonalityManager] 人格重写API失败:', result.error);
                return null;
            }

            const newPersonality = JSON.parse(result.content);
            if (newPersonality && newPersonality.name && newPersonality.traits)
            {
                this.updatePersonality(newPersonality);
                console.log('[PersonalityManager] 人格已重写:', newPersonality.name);
                return newPersonality;
            }
            return null;
        }
        catch (e)
        {
            console.warn('[PersonalityManager] 人格重写失败:', e);
            return null;
        }
    }

    getMoodState()
    {
        return { ...this._mood };
    }

    updateMood(delta)
    {
        if (delta.pleasure !== undefined)
        {
            this._mood.pleasure = Math.max(0, Math.min(1, this._mood.pleasure + delta.pleasure));
        }
        if (delta.energy !== undefined)
        {
            this._mood.energy = Math.max(0, Math.min(1, this._mood.energy + delta.energy));
        }
        if (delta.curiosity !== undefined)
        {
            this._mood.curiosity = Math.max(0, Math.min(1, this._mood.curiosity + delta.curiosity));
        }
    }
}
