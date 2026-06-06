const NPC_GREETINGS = [
    ['嗨，今天天气真不错！', '是啊，适合出去走走~'],
    ['你吃饭了吗？', '刚吃完，今天的菜不错！'],
    ['最近在看什么书？', '一本很有意思的小说~'],
    ['今天工作怎么样？', '挺顺利的，你呢？'],
    ['周末有什么计划？', '想去看场电影！'],
    ['这公寓住着真舒服', '确实，室友们也很好'],
    ['你看到我的杯子了吗？', '好像在厨房的桌上'],
    ['今晚一起做饭吗？', '好啊，我正想学新菜呢'],
    ['你知道WiFi密码是多少吗？', '贴在冰箱上了~'],
    ['刚运动完回来', '真自律！向你学习'],
    ['这个沙发真软', '是啊，躺着就不想起来了'],
    ['阳台的花开了', '真的吗？我去看看！'],
    ['新买了些零食', '分我一点呗~'],
    ['好困啊，昨晚熬夜了', '要注意身体啊'],
    ['这周的卫生谁打扫？', '该我了，马上就去'],
    ['厨房飘来香味了', '小红又在做好吃的了'],
    ['最近有什么好看的剧吗？', '推荐一部悬疑片，超好看！'],
    ['我学会了个新菜', '真的吗？教教我！'],
    ['外面下雨了吗？', '好像没有，今天晴天'],
    ['帮我把衣服收了', '好的，马上帮你'],
];

const TOPICS_BY_ZONE = {
    '客厅': ['电视节目', '电影', '游戏', '天气', '日常'],
    '厨房': ['美食', '烹饪', '食谱', '零食', '饮料'],
    '卧室': ['睡眠', '梦想', '书籍', '音乐', '心事'],
    '办公区': ['工作', '技术', '学习', '项目', '邮件'],
    '阳台': ['植物', '天气', '风景', '运动', '茶'],
    '走廊': ['问路', '问候', '天气', '日常', '八卦'],
};

const PLAYER_DIALOG_REPLIES = {
    '你好': ['嗨！今天过得怎么样？', '你好呀~有什么事吗？', '哈喽！很高兴见到你'],
    '你是谁': ['我是你的室友呀！', '我是这里的老住户了~', '你忘了吗？我们住一起的'],
    '吃饭': ['刚吃过，你呢？', '还没呢，一起做饭？', '冰箱里还有剩菜'],
    '帮忙': ['需要帮什么忙？', '说吧，我能帮你什么？', '没问题，尽管说！'],
    '谢谢': ['不客气！', '应该的~', '举手之劳啦'],
    '再见': ['拜拜~', '回头见！', '嗯，待会聊'],
    '睡觉': ['晚安！', '早点休息吧', '做个好梦~'],
    '工作': ['加油！今天也要努力', '工作别太拼哦', '有什么进展吗？'],
    '运动': ['一起跑步？', '我刚运动完回来', '阳台有瑜伽垫'],
    '爱好': ['我喜欢看书和做饭', '最近在学编程', '我超爱看电影'],
    '心情': ['今天心情不错！', '有点累，但是还好', '心情随天气变化，哈哈'],
    '天气': ['今天阳光很好', '好像要下雨了', '温度正合适'],
    'default': ['嗯，有道理', '我想想...', '你说的对', '有意思', '哈哈，确实', '我也觉得', '哦？展开说说', '然后呢？'],
};

export function generateDialogBetweenNPCs(npcA, npcB)
{
    const zone = npcA.zone || npcB.zone || '客厅';
    const topics = TOPICS_BY_ZONE[zone] || ['日常', '天气'];

    if (Math.random() < 0.3)
    {
        const g = NPC_GREETINGS[Math.floor(Math.random() * NPC_GREETINGS.length)];
        return [
            { speaker: npcA.name, text: g[0], action: 'wave' },
            { speaker: npcB.name, text: g[1], action: 'wave' },
        ];
    }

    const topic = topics[Math.floor(Math.random() * topics.length)];
    const topicDialogs = {
        '美食': [
            ['今天的菜真香', '是啊，厨艺越来越好了'],
            ['你知道怎么做红烧肉吗？', '我知道，回头教你'],
            ['好饿啊，什么时候开饭？', '马上就好，再等五分钟'],
        ],
        '电视节目': [
            ['昨晚那个剧太好看了', '我还没看呢，别剧透'],
            ['有什么推荐的纪录片吗？', '最近有个关于海洋的，很不错'],
            ['遥控器在哪？', '在沙发垫子下面'],
        ],
        '电影': [
            ['最近有部新片上映了', '周末一起去看？'],
            ['你喜欢什么类型的电影？', '悬疑和喜剧都喜欢'],
            ['上次看的那个结局太意外了', '对啊，没想到！'],
        ],
        '技术': [
            ['这个bug好难修', '让我帮你看看'],
            ['你在学什么新东西？', '最近在研究AI'],
            ['Python还是JavaScript？', '都挺好，看你做什么'],
        ],
        '植物': [
            ['这盆花长得好快啊', '我每天早上浇水'],
            ['你知道怎么种香菜吗？', '很简单，买个种子就行'],
            ['阳台上多了盆新花', '是我刚买的，好看吧'],
        ],
        '天气': [
            ['今天天气真适合出门', '可惜要在家工作'],
            ['是不是要变天了？', '看天气预报说明天有雨'],
            ['太阳晒得真暖', '去阳台坐着喝杯茶'],
        ],
        '日常': [
            ['今天有什么安排？', '宅家看电影，你呢？'],
            ['快递到了吗？', '还没，说是下午'],
            ['楼下便利店新开了', '真的吗？回头去看看'],
        ],
    };

    const dialogs = topicDialogs[topic] || [['今天过得怎么样？', '挺好的，感觉很充实'], ['有什么新鲜事吗？', '没什么特别的，一切正常']];
    const picked = dialogs[Math.floor(Math.random() * dialogs.length)];

    return [
        { speaker: npcA.name, text: picked[0], action: 'think' },
        { speaker: npcB.name, text: picked[1], action: 'wave' },
    ];
}

export function generatePlayerDialogReply(playerMessage, npc)
{
    const msg = playerMessage.trim();
    if (msg.length === 0) return { reply: '...', action: 'idle', thought: '？' };

    for (const [keyword, replies] of Object.entries(PLAYER_DIALOG_REPLIES))
    {
        if (keyword === 'default') continue;
        if (msg.includes(keyword))
        {
            const r = replies[Math.floor(Math.random() * replies.length)];
            return { reply: r, action: 'wave', thought: `在和玩家聊${keyword}` };
        }
    }

    const defaults = PLAYER_DIALOG_REPLIES.default;
    const r = defaults[Math.floor(Math.random() * defaults.length)];
    return { reply: r, action: 'think', thought: '玩家和我说话了' };
}

export function generateNPCThoughtOnInteraction(npc, other)
{
    const thoughts = [
        `${other.name}看起来心情不错`,
        `和${other.name}聊天很开心`,
        `${other.name}真是个好人`,
        `下次再找${other.name}聊聊`,
    ];
    return thoughts[Math.floor(Math.random() * thoughts.length)];
}

export function formatDialogBubble(text, maxLen)
{
    maxLen = maxLen || 30;
    if (text.length <= maxLen) return text;
    return text.substring(0, maxLen - 3) + '...';
}
