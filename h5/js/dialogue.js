const GREETINGS = {
    'friendly': [
        ['嘿！今天气色不错啊~', '哈哈谢谢，你也是！'],
        ['吃饭了吗？', '刚吃完，你做的？闻着好香！'],
        ['哇你今天好精神！', '昨晚睡得特别好~'],
    ],
    'neutral': [
        ['嗨，早啊', '早~'],
        ['今天怎么样？', '还行，你呢？'],
        ['你好呀', '你好！'],
    ],
    'affectionate': [
        ['今天特别想你~', '我也是！好巧遇到了'],
        ['你今天穿得真好看', '被夸得不好意思了'],
        ['要不要一起吃晚饭？', '当然啦！我正好想做新菜'],
    ],
    'cold': [
        ['嗯', '...'],
        ['好', ''],
        ['没什么事我先走了', '哦'],
    ],
};

const TOPIC_DIALOGS = {
    '美食': [
        ['今天的菜真香', '是啊，厨艺越来越好了', '厨艺', 2],
        ['你会做红烧肉吗？', '当然会！晚上做给你尝尝', '厨艺', 3],
        ['好饿啊该做饭了', '我帮你一起做吧', '厨艺', 2],
        ['冰箱里还有食材吗？', '刚买了好多，想吃什么？', '关心', 2],
    ],
    '电视': [
        ['昨晚的剧太好看了', '别剧透啊我还没看！', '娱乐', 2],
        ['有什么好电影推荐？', '最近悬疑片《迷雾》超赞', '娱乐', 2],
        ['遥控器去哪里了？', '好像在沙发垫子下面', '日常', 1],
    ],
    '电影': [
        ['最近有部新片上映，一起去看？', '好啊好啊！周末约！', '娱乐', 3],
        ['你喜欢什么类型的电影？', '悬疑和爱情片都喜欢', '兴趣', 2],
    ],
    '技术': [
        ['这个bug修了我一上午', '让我帮你看看？', '帮助', 3],
        ['Python还是JavaScript好？', '各有千秋，看你想做什么', '技术', 2],
        ['你编程好厉害啊', '没有啦，只是喜欢捣鼓', '谦虚', 2],
    ],
    '植物': [
        ['你的花养得真好', '每天早上浇水就行了', '园艺', 2],
        ['阳台的花开了，快来！', '真的吗？我马上去看！', '惊喜', 3],
    ],
    '天气': [
        ['今天阳光真好', '去阳台喝茶吧！', '日常', 2],
        ['好像要下雨了', '把窗户关上了已经', '关心', 2],
    ],
    '运动': [
        ['要不要一起跑步？', '好！正好想活动活动', '运动', 3],
        ['你今天锻炼了吗？', '刚做完瑜伽，好舒服', '运动', 2],
    ],
    '心事': [
        ['最近压力有点大...', '可以跟我说说哦', '关心', 3],
        ['我最近在学新东西好难', '加油！我相信你可以的', '鼓励', 3],
        ['昨晚做了个奇怪的梦', '梦到什么了？说来听听', '好奇', 2],
    ],
    '工作': [
        ['今天效率好高', '太棒了！奖励自己一下', '鼓励', 2],
        ['项目终于上线了', '恭喜恭喜！值得庆祝', '庆祝', 3],
    ],
    '八卦': [
        ['你听说了吗？隔壁的事', '什么事？快说快说！', '八卦', 2],
        ['好像有新室友要搬来了', '真的吗？男生女生？', '好奇', 2],
    ],
    '音乐': [
        ['你听歌吗？', '当然！推荐一首给你', '音乐', 2],
        ['这首歌好好听', '是什么歌？我也听听', '音乐', 2],
    ],
    '爱情': [
        ['你觉得公寓里谁最好看？', '这个嘛...不告诉你', '暧昧', 3],
        ['你谈过恋爱吗？', '你怎么突然问这个！', '害羞', 2],
        ['我觉得你人特别好', '谢谢你这么说...', '感动', 4],
    ],
    '梦想': [
        ['你的梦想是什么？', '我想开一家自己的店', '深度', 3],
        ['你觉得未来会怎样？', '只要努力一定会好', '积极', 3],
    ],
    '游戏': [
        ['打游戏吗？', '好啊！来一局！', '游戏', 2],
        ['你玩游戏好厉害', '都是练出来的啦', '谦虚', 1],
    ],
};

const PLAYER_DIALOG_REPLIES = {
    '你好': [
        { reply: '嗨！今天过得怎么样？', tone: 'friendly', emote: 'wave' },
        { reply: '你好呀~有什么事吗？', tone: 'friendly', emote: 'wave' },
        { reply: '哈喽！很高兴见到你', tone: 'friendly', emote: 'wave' },
    ],
    '你是谁': [
        { reply: '我叫{name}，住这里的~', tone: 'friendly', emote: 'think' },
        { reply: '我是你的室友{name}呀！', tone: 'friendly', emote: 'wave' },
    ],
    '吃饭': [
        { reply: '刚吃完，今天味道不错！', tone: 'friendly', emote: 'think' },
        { reply: '还没呢，一起吃？', tone: 'friendly', emote: 'wave' },
    ],
    '谢谢': [
        { reply: '不客气！举手之劳', tone: 'friendly', emote: 'wave' },
        { reply: '应该的~互相帮助嘛', tone: 'friendly', emote: 'idle' },
    ],
    '再见': [
        { reply: '拜拜~回头见！', tone: 'friendly', emote: 'wave' },
        { reply: '嗯，待会聊', tone: 'neutral', emote: 'idle' },
    ],
    '晚安': [
        { reply: '晚安！做个好梦~', tone: 'affectionate', emote: 'wave' },
        { reply: '早点休息哦', tone: 'friendly', emote: 'idle' },
    ],
    '工作': [
        { reply: '今天效率不错！', tone: 'friendly', emote: 'think' },
        { reply: '加油！别太累', tone: 'friendly', emote: 'wave' },
    ],
    '心情': [
        { reply: '今天心情特别好！', tone: 'friendly', emote: 'wave' },
        { reply: '有点累但是还好~', tone: 'neutral', emote: 'idle' },
    ],
    '喜欢你': [
        { reply: '啊...谢谢！你人真好', tone: 'affectionate', emote: 'idle' },
        { reply: '我也觉得你很特别哦', tone: 'affectionate', emote: 'idle' },
    ],
    'default': [
        { reply: '嗯，有道理', tone: 'neutral', emote: 'think' },
        { reply: '哈哈确实', tone: 'friendly', emote: 'idle' },
        { reply: '有意思，展开说说', tone: 'friendly', emote: 'think' },
        { reply: '我也觉得', tone: 'neutral', emote: 'idle' },
        { reply: '哦？', tone: 'neutral', emote: 'think' },
    ],
};

export function generateDialogBetweenNPCs(npcA, npcB, relationshipSys)
{
    const rel = relationshipSys.getRelation(npcA.id, npcB.id);
    const tone = relationshipSys.getDialogueTone(npcA.id, npcB.id);

    const greetRoll = Math.random();
    if (greetRoll < 0.25)
    {
        const g = GREETINGS[tone] || GREETINGS.neutral;
        const picked = g[Math.floor(Math.random() * g.length)];
        const extra = rel.status === 'lover' ? ' 💕' : rel.status === 'close_friend' ? ' 🌟' : '';
        return [
            {
                speaker: npcA.name, text: picked[0] + extra,
                action: 'wave', tone: tone, affinityChange: 2,
            },
            {
                speaker: npcB.name, text: picked[1] + extra,
                action: 'wave', tone: tone, affinityChange: 2,
            },
        ];
    }

    const topicKeys = Object.keys(TOPIC_DIALOGS);
    let topicKey = topicKeys[Math.floor(Math.random() * topicKeys.length)];

    if (rel.status === 'lover' && Math.random() < 0.4)
    {
        topicKey = Math.random() < 0.5 ? '爱情' : Math.random() < 0.5 ? '心事' : '梦想';
    }

    const dialogs = TOPIC_DIALOGS[topicKey] || TOPIC_DIALOGS['日常'];
    const picked = dialogs[Math.floor(Math.random() * dialogs.length)];

    const affinityChange = picked[3] || 1;

    return [
        {
            speaker: npcA.name, text: picked[0],
            action: 'think', tone: tone, affinityChange,
        },
        {
            speaker: npcB.name, text: picked[1],
            action: 'wave', tone: tone, affinityChange,
        },
    ];
}

export function generatePlayerDialogReply(playerMessage, npc)
{
    const msg = playerMessage.trim();
    if (msg.length === 0) return { reply: '...', action: 'idle', thought: '？', tone: 'neutral' };

    for (const [keyword, replies] of Object.entries(PLAYER_DIALOG_REPLIES))
    {
        if (keyword === 'default') continue;
        if (msg.includes(keyword))
        {
            const r = replies[Math.floor(Math.random() * replies.length)];
            return {
                reply: r.reply.replace('{name}', npc.name),
                action: r.emote || 'wave',
                thought: `在和玩家聊${keyword}`,
                tone: r.tone || 'friendly',
            };
        }
    }

    const defaults = PLAYER_DIALOG_REPLIES.default;
    const r = defaults[Math.floor(Math.random() * defaults.length)];
    return {
        reply: r.reply,
        action: r.emote || 'think',
        thought: '玩家和我说话了',
        tone: r.tone || 'neutral',
    };
}

export function getNPCEmotionThought(npc, emotionType)
{
    const thoughts = {
        happy: ['今天真开心', '心情特别好', '生活真美好'],
        excited: ['好期待啊', '激动！', '太棒了！'],
        calm: ['今天很平静', '岁月静好', '舒服'],
        lonely: ['有点想找人说说话', '好安静啊', '大家在做什么呢'],
        tired: ['有点累了', '该休息一下', '精力不太够'],
        curious: ['想学点新东西', '那是什么？', '有意思'],
    };
    const list = thoughts[emotionType] || thoughts.calm;
    return list[Math.floor(Math.random() * list.length)];
}

export function getNPCEmotionFromAffinity(affinity)
{
    if (affinity >= 60) return 'lover_or_bestfriend';
    if (affinity >= 30) return 'friend';
    if (affinity >= 10) return 'like';
    if (affinity <= -20) return 'dislike';
    return 'neutral';
}

export function formatDialogBubble(text, maxLen)
{
    maxLen = maxLen || 25;
    if (text.length <= maxLen) return text;
    return text.substring(0, maxLen - 2) + '..';
}
