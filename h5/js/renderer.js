const TILE_SIZE = 32;
const GRID_COLS = 44;
const GRID_ROWS = 20;
const TILE_NONE = 0;
const TILE_WALL = 1;
const TILE_DOOR = 2;
const TILE_FURNITURE = 3;

function createMapData()
{
    const map = [];
    for (let y = 0; y < GRID_ROWS; y++)
    {
        map[y] = new Array(GRID_COLS).fill(TILE_NONE);
    }

    for (let x = 0; x < GRID_COLS; x++)
    {
        map[0][x] = TILE_WALL;
        map[GRID_ROWS - 1][x] = TILE_WALL;
    }
    for (let y = 0; y < GRID_ROWS; y++)
    {
        map[y][0] = TILE_WALL;
        map[y][GRID_COLS - 1] = TILE_WALL;
    }

    for (let x = 10; x <= 21; x++)
    {
        map[11][x] = TILE_WALL;
    }
    for (let x = 10; x <= 21; x++)
    {
        map[12][x] = TILE_WALL;
    }

    for (let y = 11; y <= 18; y++)
    {
        map[y][2] = TILE_WALL;
    }
    map[15][2] = TILE_DOOR;

    for (let y = 11; y <= 18; y++)
    {
        map[y][9] = TILE_WALL;
    }
    map[15][9] = TILE_DOOR;

    for (let y = 11; y <= 16; y++)
    {
        map[y][10] = TILE_WALL;
    }
    map[14][10] = TILE_DOOR;

    return map;
}

class TileManager
{
    constructor()
    {
        this.floorTiles = [];
        this.wallTiles = [];
        this.propTiles = {};
        this.loaded = false;
        this._loadPromise = null;
    }

    loadTiles()
    {
        if (this._loadPromise)
        {
            return this._loadPromise;
        }

        const basePath = 'assets/images/';

        this._loadPromise = new Promise((resolve) => {
            let pending = 2 + 20;
            let settled = 0;

            const checkDone = () => {
                settled++;
                if (settled >= pending)
                {
                    this.loaded = true;
                    resolve();
                }
            };

            this._loadFloorTiles(basePath + 'floor_tiles.png', checkDone);
            this._loadWallTiles(basePath + 'wall_tiles.png', checkDone);

            for (let i = 0; i < 20; i++)
            {
                const idx = String(i).padStart(4, '0');
                this._loadPropTile(basePath + 'props/tile_' + idx + '.png', i, checkDone);
            }
        });

        return this._loadPromise;
    }

    _loadFloorTiles(src, done)
    {
        // 生成不同色调的变体地板
        const colors = [
            { base: '#8B7355', light: '#9B8365', dark: '#7A6345', stroke: '#6B5335' },  // 暖木
            { base: '#A09070', light: '#B0A080', dark: '#908060', stroke: '#807050' },  // 浅木
            { base: '#7B6B55', light: '#8B7B65', dark: '#6B5B45', stroke: '#5B4B35' },  // 深木
            { base: '#958575', light: '#A59585', dark: '#857565', stroke: '#756555' },  // 客厅
            { base: '#8A9A7A', light: '#9AAA8A', dark: '#7A8A6A', stroke: '#6A7A5A' },  // 办公区偏冷
            { base: '#A89878', light: '#B8A888', dark: '#988868', stroke: '#887858' },  // 厨房
            { base: '#8A8A7A', light: '#9A9A8A', dark: '#7A7A6A', stroke: '#6A6A5A' },  // 阳台
            { base: '#908070', light: '#A09080', dark: '#807060', stroke: '#706050' },  // 走廊
        ];
        for (const col of colors)
        {
            const c = document.createElement('canvas');
            c.width = TILE_SIZE;
            c.height = TILE_SIZE;
            const ctx = c.getContext('2d');
            ctx.fillStyle = col.base;
            ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
            ctx.fillStyle = col.light;
            ctx.fillRect(0, 1, TILE_SIZE, 2);
            ctx.fillRect(0, 14, TILE_SIZE, 2);
            ctx.fillRect(0, 27, TILE_SIZE, 2);
            ctx.fillStyle = col.dark;
            ctx.fillRect(0, 8, TILE_SIZE, 1);
            ctx.fillRect(0, 21, TILE_SIZE, 1);
            ctx.strokeStyle = col.stroke;
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(TILE_SIZE, TILE_SIZE);
            ctx.stroke();
            this.floorTiles.push(c);
        }
        done();
    }

    _loadWallTiles(src, done)
    {
        for (let i = 0; i < 4; i++)
        {
            this.wallTiles.push(this._createFallbackWallTile());
        }
        done();
    }

    _loadPropTile(src, index, done)
    {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
            this.propTiles[index] = img;
            done();
        };
        img.onerror = () => {
            done();
        };
        img.src = src;
    }

    _createFallbackFloorTile()
    {
        const c = document.createElement('canvas');
        c.width = TILE_SIZE;
        c.height = TILE_SIZE;
        const ctx = c.getContext('2d');
        // 温暖木纹地板
        ctx.fillStyle = '#8B7355';
        ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#9B8365';
        ctx.fillRect(0, 1, TILE_SIZE, 2);
        ctx.fillRect(0, 14, TILE_SIZE, 2);
        ctx.fillRect(0, 27, TILE_SIZE, 2);
        ctx.fillStyle = '#7A6345';
        ctx.fillRect(0, 8, TILE_SIZE, 1);
        ctx.fillRect(0, 21, TILE_SIZE, 1);
        // 木纹线条
        ctx.strokeStyle = '#6B5335';
        ctx.lineWidth = 0.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(TILE_SIZE, TILE_SIZE);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(8, 0);
        ctx.lineTo(TILE_SIZE, TILE_SIZE - 8);
        ctx.stroke();
        return c;
    }

    _createFallbackWallTile()
    {
        const c = document.createElement('canvas');
        c.width = TILE_SIZE;
        c.height = TILE_SIZE;
        const ctx = c.getContext('2d');
        // 砖墙纹理
        ctx.fillStyle = '#A09080';
        ctx.fillRect(0, 0, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#B0A090';
        ctx.fillRect(1, 1, 14, 14);
        ctx.fillRect(17, 1, 14, 14);
        ctx.fillRect(9, 17, 14, 14);
        ctx.fillRect(1, 17, 6, 14);
        ctx.fillRect(25, 17, 6, 14);
        ctx.strokeStyle = '#908070';
        ctx.lineWidth = 1;
        ctx.strokeRect(1, 1, 14, 14);
        ctx.strokeRect(17, 1, 14, 14);
        ctx.strokeRect(9, 17, 14, 14);
        ctx.strokeRect(1, 17, 6, 14);
        ctx.strokeRect(25, 17, 6, 14);
        return c;
    }

    getTile(type, variant)
    {
        if (type === 'floor')
        {
            const idx = (variant || 0) % this.floorTiles.length;
            return this.floorTiles[idx] || null;
        }
        if (type === 'wall')
        {
            const idx = (variant || 0) % this.wallTiles.length;
            return this.wallTiles[idx] || null;
        }
        if (type === 'prop')
        {
            return this.propTiles[variant] || null;
        }
        return null;
    }
}

class Renderer
{
    constructor(canvas)
    {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false;

        this.mapData = null;
        this.camera = { x: 0, y: 0, zoom: 2, targetX: 0, targetY: 0 };
        this.character = { x: 0, y: 0, direction: 'down', action: 'idle', actionProgress: 0, thought: null };
        this.dayNight = { opacity: 0, color: 'rgba(10, 10, 40, 0.5)' };
        this.tileManager = new TileManager();
        this.animFrame = 0;
        this.lastTime = 0;
        this.npcs = [];
        this.bubbles = [];
    }

    setMapData(mapData)
    {
        this.mapData = mapData;
    }

    setTileManager(tileManager)
    {
        if (tileManager)
        {
            this.tileManager = tileManager;
        }
    }

    setCamera(camera)
    {
        this.camera.targetX = camera.x;
        this.camera.targetY = camera.y;
        if (camera.zoom !== undefined)
        {
            this.camera.zoom = camera.zoom;
        }
    }

    setCharacterState(state)
    {
        if (state.x !== undefined)
        {
            this.character.x = state.x;
        }
        if (state.y !== undefined)
        {
            this.character.y = state.y;
        }
        if (state.direction !== undefined)
        {
            this.character.direction = state.direction;
        }
        if (state.action !== undefined)
        {
            this.character.action = state.action;
        }
        if (state.actionProgress !== undefined)
        {
            this.character.actionProgress = state.actionProgress;
        }
        if (state.thought !== undefined)
        {
            this.character.thought = state.thought;
        }
    }

    setNPCs(npcs)
    {
        this.npcs = npcs || [];
    }

    setBubbles(bubbles)
    {
        this.bubbles = bubbles || [];
    }

    setDayNightOverlay(opacity, color)
    {
        this.dayNight.opacity = opacity;
        if (color)
        {
            this.dayNight.color = color;
        }
    }

    render(timestamp)
    {
        if (!timestamp)
        {
            timestamp = performance.now();
        }

        const dt = this.lastTime === 0 ? 0.016 : Math.min((timestamp - this.lastTime) / 1000, 0.1);
        this.lastTime = timestamp;
        this.animFrame += dt * 10;

        this._updateCamera(dt);

        const ctx = this.ctx;
        const w = this.canvas.width;
        const h = this.canvas.height;

        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#1a1814';
        ctx.fillRect(0, 0, w, h);

        if (!this.mapData)
        {
            return;
        }

        const zoom = this.camera.zoom;
        const cx = this.camera.x;
        const cy = this.camera.y;

        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-cx, -cy);

        this._drawFloorLayer();
        this._drawFurnitureLayer();
        this._drawWallLayer();
        this._drawCharacters();
        this._drawDayNightOverlay();
        this._drawAllBubbles();

        ctx.restore();
    }

    _updateCamera(dt)
    {
        const lerpFactor = 1 - Math.exp(-6 * dt);
        this.camera.x += (this.camera.targetX - this.camera.x) * lerpFactor;
        this.camera.y += (this.camera.targetY - this.camera.y) * lerpFactor;
    }

    _gridToWorld(col, row)
    {
        const worldX = (col - GRID_COLS / 2 + 0.5) * TILE_SIZE;
        const worldY = (row - GRID_ROWS / 2 + 0.5) * TILE_SIZE;
        return { x: worldX, y: worldY };
    }

    _getVisibleRange()
    {
        const zoom = this.camera.zoom;
        const camW = this.canvas.width / zoom;
        const camH = this.canvas.height / zoom;
        const left = this.camera.x - camW / 2;
        const top = this.camera.y - camH / 2;
        const right = this.camera.x + camW / 2;
        const bottom = this.camera.y + camH / 2;

        const margin = TILE_SIZE;
        const startCol = Math.max(0, Math.floor((left - margin) / TILE_SIZE + GRID_COLS / 2));
        const endCol = Math.min(GRID_COLS - 1, Math.ceil((right + margin) / TILE_SIZE + GRID_COLS / 2));
        const startRow = Math.max(0, Math.floor((top - margin) / TILE_SIZE + GRID_ROWS / 2));
        const endRow = Math.min(GRID_ROWS - 1, Math.ceil((bottom + margin) / TILE_SIZE + GRID_ROWS / 2));

        return { startCol, endCol, startRow, endRow };
    }

    _getZoneForTile(col, row)
    {
        // 卧室: cols 3-8, rows 11-18
        if (col >= 3 && col <= 8 && row >= 12 && row <= 18) return 'bedroom';
        // 厨房: cols 13-22, rows 12-18
        if (col >= 13 && col <= 22 && row >= 12 && row <= 18) return 'kitchen';
        // 走廊: cols 9-12, rows 2-18
        if (col >= 9 && col <= 12 && row >= 2 && row <= 18) return 'hallway';
        // 阳台: cols 25-40, rows 12-18
        if (col >= 25 && col <= 40 && row >= 12 && row <= 18) return 'balcony';
        // 办公区: cols 30-40, rows 2-10
        if (col >= 30 && col <= 40 && row >= 2 && row <= 10) return 'office';
        // 客厅: cols 25-40, rows 2-10
        if (col >= 25 && col <= 40 && row >= 2 && row <= 10) return 'living_room';
        return 'default';
    }

    _getFloorVariantForZone(zone, col, row)
    {
        const baseHash = (col * 7 + row * 13);
        switch (zone)
        {
            case 'bedroom':
                return 0 + (baseHash % 2);
            case 'kitchen':
                return 5;
            case 'living_room':
                return 3;
            case 'hallway':
                return 7;
            case 'balcony':
                return 6;
            case 'office':
                return 4;
            default:
                return 2;
        }
    }

    _drawFloorLayer()
    {
        const range = this._getVisibleRange();
        const ctx = this.ctx;

        for (let row = range.startRow; row <= range.endRow; row++)
        {
            for (let col = range.startCol; col <= range.endCol; col++)
            {
                const tile = this.mapData[row][col];
                if (tile === TILE_WALL)
                {
                    continue;
                }

                const pos = this._gridToWorld(col, row);
                const x = pos.x - TILE_SIZE / 2;
                const y = pos.y - TILE_SIZE / 2;

                const zone = this._getZoneForTile(col, row);
                const variant = this._getFloorVariantForZone(zone, col, row);
                const floorImg = this.tileManager.getTile('floor', variant);

                if (floorImg)
                {
                    ctx.drawImage(floorImg, x, y, TILE_SIZE, TILE_SIZE);
                }
                else
                {
                    // 按区域有不同的兜底颜色
                    const zoneColors = {
                        bedroom: '#6b5a4a',
                        kitchen: '#7a6d5b',
                        living_room: '#8b7a5e',
                        hallway: '#6b6050',
                        balcony: '#7a7a6a',
                        office: '#5a6a5a',
                        default: '#5c4a3a'
                    };
                    ctx.fillStyle = zoneColors[zone] || zoneColors.default;
                    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                }
            }
        }
    }

    _drawFurnitureLayer()
    {
        const range = this._getVisibleRange();

        // 丰富的家具布局 - 所有房间都有对应的家具
        const furniture = [
            // ===== 客厅 (living room) =====
            { col: 26, row: 7, propIndex: 0 },   // 沙发左
            { col: 27, row: 7, propIndex: 0 },   // 沙发右
            { col: 30, row: 4, propIndex: 1 },   // 电视
            { col: 30, row: 5, propIndex: 1 },   // 电视柜
            { col: 34, row: 8, propIndex: 10 },  // 书架
            { col: 35, row: 8, propIndex: 11 },
            { col: 36, row: 8, propIndex: 12 },
            { col: 37, row: 8, propIndex: 13 },
            { col: 26, row: 3, propIndex: 14 },  // 装饰
            { col: 28, row: 3, propIndex: 15 },
            { col: 38, row: 3, propIndex: 19 },  // 小桌子
            { col: 38, row: 4, propIndex: 19 },

            // ===== 卧室 (bedroom) =====
            { col: 4, row: 14, propIndex: 3 },   // 床头
            { col: 5, row: 14, propIndex: 5 },   // 床
            { col: 6, row: 14, propIndex: 6 },   // 床尾
            { col: 7, row: 14, propIndex: 7 },
            { col: 4, row: 15, propIndex: 8 },
            { col: 5, row: 15, propIndex: 8 },
            { col: 4, row: 17, propIndex: 4 },   // 书桌
            { col: 5, row: 17, propIndex: 4 },
            { col: 7, row: 17, propIndex: 10 },  // 小书架
            { col: 7, row: 18, propIndex: 11 },

            // ===== 厨房 (kitchen) =====
            { col: 15, row: 17, propIndex: 17 }, // 炉灶
            { col: 16, row: 17, propIndex: 17 },
            { col: 13, row: 17, propIndex: 18 }, // 冰箱
            { col: 14, row: 17, propIndex: 18 },
            { col: 18, row: 17, propIndex: 19 }, // 餐桌
            { col: 19, row: 17, propIndex: 19 },
            { col: 18, row: 14, propIndex: 14 }, // 橱柜
            { col: 19, row: 14, propIndex: 14 },
            { col: 20, row: 14, propIndex: 15 },
            { col: 20, row: 17, propIndex: 19 },

            // ===== 办公区 (office) =====
            { col: 32, row: 5, propIndex: 4 },   // 办公桌
            { col: 33, row: 5, propIndex: 4 },
            { col: 34, row: 5, propIndex: 14 },
            { col: 35, row: 5, propIndex: 15 },
            { col: 32, row: 8, propIndex: 10 },
            { col: 33, row: 8, propIndex: 11 },

            // ===== 阳台 (balcony) =====
            { col: 27, row: 15, propIndex: 0 },  // 休闲椅
            { col: 28, row: 15, propIndex: 1 },
            { col: 30, row: 15, propIndex: 14 }, // 小桌
            { col: 34, row: 15, propIndex: 10 },

            // ===== 走廊 (hallway) =====
            { col: 10, row: 14, propIndex: 14 }, // 装饰
            { col: 10, row: 5, propIndex: 15 },
            { col: 10, row: 6, propIndex: 19 },
        ];

        const ctx = this.ctx;

        for (const furn of furniture)
        {
            if (furn.col < range.startCol || furn.col > range.endCol)
            {
                continue;
            }
            if (furn.row < range.startRow || furn.row > range.endRow)
            {
                continue;
            }

            const pos = this._gridToWorld(furn.col, furn.row);
            const x = pos.x - TILE_SIZE / 2;
            const y = pos.y - TILE_SIZE / 2;

            const propImg = this.tileManager.getTile('prop', furn.propIndex);

            if (propImg)
            {
                ctx.drawImage(propImg, x, y, TILE_SIZE, TILE_SIZE);
            }
            else
            {
                ctx.fillStyle = 'rgba(139, 119, 90, 0.6)';
                ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
                ctx.strokeStyle = '#6b5a3e';
                ctx.lineWidth = 2;
                ctx.strokeRect(x + 4, y + 4, TILE_SIZE - 8, TILE_SIZE - 8);
            }
        }
    }

    _drawWallLayer()
    {
        const range = this._getVisibleRange();
        const ctx = this.ctx;

        for (let row = range.startRow; row <= range.endRow; row++)
        {
            for (let col = range.startCol; col <= range.endCol; col++)
            {
                const tile = this.mapData[row][col];
                if (tile !== TILE_WALL && tile !== TILE_DOOR)
                {
                    continue;
                }

                const pos = this._gridToWorld(col, row);
                const x = pos.x - TILE_SIZE / 2;
                const y = pos.y - TILE_SIZE / 2;

                if (tile === TILE_WALL)
                {
                    const variant = (col * 3 + row * 7) % this.tileManager.wallTiles.length;
                    const wallImg = this.tileManager.getTile('wall', variant);

                    if (wallImg)
                    {
                        ctx.drawImage(wallImg, x, y, TILE_SIZE, TILE_SIZE);
                    }
                    else
                    {
                        ctx.fillStyle = '#8b7d6b';
                        ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                        ctx.strokeStyle = '#5a4d3b';
                        ctx.lineWidth = 1;
                        ctx.strokeRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
                    }
                }
                else if (tile === TILE_DOOR)
                {
                    ctx.fillStyle = '#6b5a3e';
                    ctx.fillRect(x, y, TILE_SIZE, TILE_SIZE);
                    ctx.fillStyle = '#8b7a5e';
                    ctx.fillRect(x + 4, y + 2, TILE_SIZE - 8, TILE_SIZE - 4);
                    ctx.fillStyle = '#c8b878';
                    ctx.beginPath();
                    ctx.arc(x + TILE_SIZE / 2, y + TILE_SIZE / 2 - 2, 3, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillStyle = '#5a4a38';
                    ctx.fillRect(x + TILE_SIZE / 2 + 2, y + TILE_SIZE / 2 - 6, 2, 6);
                }
            }
        }
    }

    _drawCharacters()
    {
        const ctx = this.ctx;
        const frame = this.animFrame;

        if (this.npcs)
        {
            for (const npc of this.npcs)
            {
                const dx = npc.x - this.character.x;
                const dy = npc.y - this.character.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist > 600) continue;

                drawCharacterSprite(ctx, npc.x, npc.y, npc.direction,
                    npc.action, frame, npc.actionProgress, npc.skin, npc.hair);

                ctx.fillStyle = '#333';
                ctx.font = '10px "PingFang SC", "Microsoft YaHei", sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(npc.name, npc.x, npc.y - 28);
            }
        }

        const ch = this.character;
        drawCharacterSprite(ctx, ch.x, ch.y, ch.direction, ch.action, frame, ch.actionProgress);
    }

    _drawAllBubbles()
    {
        const ch = this.character;
        if (ch.thought)
        {
            this._drawBubbleAt(ch.x, ch.y, ch.thought);
        }

        if (this.bubbles)
        {
            for (const b of this.bubbles)
            {
                this._drawBubbleAt(b.x, b.y, b.text, b.isDialog);
            }
        }

        if (this.npcs)
        {
            for (const npc of this.npcs)
            {
                if (npc.thought)
                {
                    const dx = npc.x - ch.x;
                    const dy = npc.y - ch.y;
                    if (Math.sqrt(dx * dx + dy * dy) > 600) continue;
                    this._drawBubbleAt(npc.x, npc.y, npc.thought);
                }
            }
        }
    }

    _drawBubbleAt(px, py, text, isDialog)
    {
        if (!text) return;
        const ctx = this.ctx;
        const bubbleY_center = py - 28;
        const fullText = text;

        ctx.font = 'bold 11px "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif';
        const metrics = ctx.measureText(fullText);
        const textWidth = Math.max(metrics.width, 20);
        const bubbleW = textWidth + 20;
        const bubbleH = 26;
        const bubbleX = px - bubbleW / 2;
        const bubbleY = bubbleY_center - bubbleH - 8;

        if (isDialog)
        {
            ctx.fillStyle = 'rgba(255, 250, 235, 0.97)';
            ctx.strokeStyle = 'rgba(100, 80, 50, 0.7)';
        }
        else
        {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.93)';
            ctx.strokeStyle = 'rgba(60, 50, 40, 0.5)';
        }
        ctx.lineWidth = 2;

        const r = 8;
        ctx.beginPath();
        ctx.moveTo(bubbleX + r, bubbleY);
        ctx.lineTo(bubbleX + bubbleW - r, bubbleY);
        ctx.arcTo(bubbleX + bubbleW, bubbleY, bubbleX + bubbleW, bubbleY + r, r);
        ctx.lineTo(bubbleX + bubbleW, bubbleY + bubbleH - r);
        ctx.arcTo(bubbleX + bubbleW, bubbleY + bubbleH, bubbleX + bubbleW - r, bubbleY + bubbleH, r);
        ctx.lineTo(bubbleX + bubbleW / 2 + 5, bubbleY + bubbleH);
        ctx.lineTo(bubbleX + bubbleW / 2, bubbleY + bubbleH + 8);
        ctx.lineTo(bubbleX + bubbleW / 2 - 5, bubbleY + bubbleH);
        ctx.lineTo(bubbleX + r, bubbleY + bubbleH);
        ctx.arcTo(bubbleX, bubbleY + bubbleH, bubbleX, bubbleY + bubbleH - r, r);
        ctx.lineTo(bubbleX, bubbleY + r);
        ctx.arcTo(bubbleX, bubbleY, bubbleX + r, bubbleY, r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#2D2D2D';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(fullText, px, bubbleY + bubbleH / 2);
    }

    _drawDayNightOverlay()
    {
        if (this.dayNight.opacity <= 0.01)
        {
            return;
        }

        const zoom = this.camera.zoom;
        const camW = this.canvas.width / zoom;
        const camH = this.canvas.height / zoom;
        const minX = this.camera.x - camW / 2;
        const minY = this.camera.y - camH / 2;

        this.ctx.fillStyle = this.dayNight.color;
        this.ctx.globalAlpha = this.dayNight.opacity;
        this.ctx.fillRect(minX, minY, camW, camH);
        this.ctx.globalAlpha = 1;
    }

    _drawThoughtBubble()
    {
        const ch = this.character;
        if (!ch.thought)
        {
            return;
        }

        const ctx = this.ctx;
        const px = ch.x;
        const py = ch.y - 28;

        ctx.font = 'bold 11px "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif';
        const metrics = ctx.measureText(ch.thought);
        const textWidth = Math.max(metrics.width, 20);
        const bubbleW = textWidth + 20;
        const bubbleH = 26;
        const bubbleX = px - bubbleW / 2;
        const bubbleY = py - bubbleH - 8;

        // 气泡背景
        ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.strokeStyle = 'rgba(60, 50, 40, 0.6)';
        ctx.lineWidth = 2;

        const r = 8;
        ctx.beginPath();
        ctx.moveTo(bubbleX + r, bubbleY);
        ctx.lineTo(bubbleX + bubbleW - r, bubbleY);
        ctx.arcTo(bubbleX + bubbleW, bubbleY, bubbleX + bubbleW, bubbleY + r, r);
        ctx.lineTo(bubbleX + bubbleW, bubbleY + bubbleH - r);
        ctx.arcTo(bubbleX + bubbleW, bubbleY + bubbleH, bubbleX + bubbleW - r, bubbleY + bubbleH, r);
        ctx.lineTo(bubbleX + bubbleW / 2 + 5, bubbleY + bubbleH);
        ctx.lineTo(bubbleX + bubbleW / 2, bubbleY + bubbleH + 8);
        ctx.lineTo(bubbleX + bubbleW / 2 - 5, bubbleY + bubbleH);
        ctx.lineTo(bubbleX + r, bubbleY + bubbleH);
        ctx.arcTo(bubbleX, bubbleY + bubbleH, bubbleX, bubbleY + bubbleH - r, r);
        ctx.lineTo(bubbleX, bubbleY + r);
        ctx.arcTo(bubbleX, bubbleY, bubbleX + r, bubbleY, r);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 高光条
        const grad = ctx.createLinearGradient(bubbleX, bubbleY, bubbleX, bubbleY + 6);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.6)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(bubbleX + r + 2, bubbleY + 1);
        ctx.lineTo(bubbleX + bubbleW - r - 2, bubbleY + 1);
        ctx.arcTo(bubbleX + bubbleW, bubbleY + 1, bubbleX + bubbleW, bubbleY + r + 1, r - 1);
        ctx.lineTo(bubbleX + bubbleW - 1, bubbleY + r + 1);
        ctx.arcTo(bubbleX + bubbleW - 1, bubbleY + 2, bubbleX + bubbleW - r - 1, bubbleY + 2, r - 2);
        ctx.lineTo(bubbleX + r + 2, bubbleY + 2);
        ctx.arcTo(bubbleX + 1, bubbleY + 2, bubbleX + 1, bubbleY + r + 1, r - 1);
        ctx.lineTo(bubbleX + 1, bubbleY + r + 1);
        ctx.arcTo(bubbleX + 1, bubbleY + 1, bubbleX + r + 1, bubbleY + 1, r - 1);
        ctx.closePath();
        ctx.fill();

        // 文字
        ctx.fillStyle = '#2D2D2D';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ch.thought, px, bubbleY + bubbleH / 2);
    }
}

function drawCharacterSprite(ctx, cx, cy, direction, action, frame, actionProgress, customSkin, customHair)
{
    ctx.save();

    const walkCycle = (action === 'walk') ? Math.sin(frame * 1.6) : 0;
    const bobY = Math.sin(frame * 0.8) * 2;
    const px = Math.round(cx);
    const py = Math.round(cy + bobY);
    const s = TILE_SIZE;

    const skinColor = customSkin || '#f5cba7';
    const hairColor = customHair || '#2c1810';

    ctx.translate(px, py);

    if (direction === 'left' || direction === 'right')
    {
        const flip = direction === 'left' ? -1 : 1;
        ctx.scale(flip, 1);
    }

    // 阴影
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, s / 2 - 4, 10, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    const isFacingSide = (direction === 'left' || direction === 'right');
    const isFacingBack = (direction === 'up');
    const isFacingFront = (direction === 'down');

    // ====== 鞋子 ======
    const shoeY = s / 2 - 4;
    ctx.fillStyle = '#2d1f14';
    if (!isFacingSide)
    {
        const legSpread = walkCycle * 3;
        ctx.fillRect(-6 + legSpread * 0.5, shoeY, 5, 4);
        ctx.fillRect(2 - legSpread * 0.5, shoeY, 5, 4);
    }
    else
    {
        ctx.fillRect(-5, shoeY, 10, 4);
    }

    // ====== 腿 ======
    ctx.fillStyle = '#3a4a5c';
    const legTop = s / 2 - 14;
    const legH = 10;
    if (!isFacingSide)
    {
        const legSpread = walkCycle * 3;
        ctx.fillRect(-5 + legSpread * 0.4, legTop, 4, legH);
        ctx.fillRect(2 - legSpread * 0.4, legTop, 4, legH);
    }
    else
    {
        ctx.fillRect(-6, legTop, 12, legH);
    }

    // ====== 身体/上衣 ======
    const bodyTop = -s / 2 + 22;
    const bodyH = legTop - bodyTop;

    // 上衣主色
    ctx.fillStyle = '#4A90D9';
    ctx.fillRect(-6, bodyTop, 12, bodyH);

    // 衣领
    if (isFacingFront)
    {
        ctx.fillStyle = '#F5F0E8';
        ctx.beginPath();
        ctx.moveTo(0, bodyTop);
        ctx.lineTo(-5, bodyTop + 6);
        ctx.lineTo(0, bodyTop + 4);
        ctx.lineTo(5, bodyTop + 6);
        ctx.closePath();
        ctx.fill();
    }

    // 衣服纹理
    ctx.fillStyle = '#3A7BC8';
    ctx.fillRect(-4, bodyTop + 8, 1, 4);
    ctx.fillRect(3, bodyTop + 8, 1, 4);

    // 袖子
    const armSwing = walkCycle * 4;
    ctx.fillStyle = '#3A7BC8';
    if (isFacingSide)
    {
        ctx.fillRect(-9, bodyTop + 2, 3, 8 + armSwing * 0.5);
        ctx.fillRect(6, bodyTop + 2, 3, 8 - armSwing * 0.5);
    }
    else if (isFacingFront)
    {
        ctx.fillRect(-9, bodyTop + 2, 3, 8);
        ctx.fillRect(6, bodyTop + 2, 3, 8);
    }

    // 手臂/手
    if (isFacingFront)
    {
        ctx.fillStyle = skinColor;
        ctx.fillRect(-9, bodyTop + 10, 3, 4);
        ctx.fillRect(6, bodyTop + 10, 3, 4);
    }

    // ====== 头发（背面层） ======
    const headCY = -s / 2 + 12;
    ctx.fillStyle = hairColor;

    if (isFacingBack)
    {
        // 后脑勺头发
        ctx.beginPath();
        ctx.arc(0, headCY, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-9, headCY - 2, 18, 8);
    }
    else
    {
        // 侧面/前面的后发
        ctx.fillRect(-9, headCY - 6, 18, 5);
        ctx.fillRect(-9, headCY - 3, 3, 10);
        ctx.fillRect(6, headCY - 3, 3, 10);
    }

    // ====== 脸部 ======
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(0, headCY, 8, 0, Math.PI * 2);
    ctx.fill();

    // 耳朵
    ctx.fillStyle = skinColor;
    ctx.fillRect(-10, headCY - 2, 2, 4);
    ctx.fillRect(8, headCY - 2, 2, 4);

    // ====== 眼睛 ======
    if (isFacingFront)
    {
        // 正面眼睛
        ctx.fillStyle = '#fff';
        ctx.fillRect(-5, headCY - 3, 4, 4);
        ctx.fillRect(2, headCY - 3, 4, 4);
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(-3, headCY - 2, 2, 2);
        ctx.fillRect(4, headCY - 2, 2, 2);
        // 高光
        ctx.fillStyle = '#fff';
        ctx.fillRect(-2, headCY - 1, 1, 1);
        ctx.fillRect(5, headCY - 1, 1, 1);
    }
    else if (isFacingSide)
    {
        // 侧面眼睛
        ctx.fillStyle = '#fff';
        ctx.fillRect(2, headCY - 3, 5, 4);
        ctx.fillStyle = '#1a1a2e';
        ctx.fillRect(3, headCY - 2, 3, 3);
        ctx.fillStyle = '#fff';
        ctx.fillRect(4, headCY - 1, 1, 1);
    }

    // 眉毛
    if (!isFacingBack)
    {
        ctx.fillStyle = hairColor;
        if (isFacingFront)
        {
            ctx.fillRect(-5, headCY - 5, 4, 1);
            ctx.fillRect(2, headCY - 5, 4, 1);
        }
        else
        {
            ctx.fillRect(2, headCY - 5, 5, 1);
        }
    }

    // 嘴
    if (isFacingFront)
    {
        ctx.fillStyle = '#d4907a';
        ctx.fillRect(-2, headCY + 3, 5, 1);
    }

    // 腮红
    if (!isFacingBack)
    {
        ctx.fillStyle = 'rgba(255, 182, 168, 0.4)';
        ctx.fillRect(-7, headCY + 0, 2, 2);
        if (isFacingFront)
        {
            ctx.fillRect(6, headCY + 0, 2, 2);
        }
    }

    // ====== 头发（前面层） ======
    if (!isFacingBack)
    {
        ctx.fillStyle = hairColor;
        // 刘海
        ctx.fillRect(-7, headCY - 8, 14, 5);
        ctx.fillRect(-8, headCY - 6, 3, 4);
        ctx.fillRect(-5, headCY - 6, 3, 4);
        ctx.fillRect(0, headCY - 6, 3, 4);
        ctx.fillRect(5, headCY - 6, 3, 4);
    }

    // ====== 特殊动作 ======
    if (action === 'sit')
    {
        ctx.fillStyle = 'rgba(139, 119, 90, 0.4)';
        ctx.fillRect(-8, s / 2 - 6, 16, 6);
    }
    else if (action === 'sleep')
    {
        ctx.fillStyle = '#88CCEE';
        ctx.globalAlpha = 0.6;
        ctx.fillRect(-12, -s / 2 + 4, 24, s - 8);
        ctx.globalAlpha = 1;
    }
    else if (action === 'read')
    {
        ctx.fillStyle = '#F5F0E8';
        ctx.fillRect(5, bodyTop + 2, 6, 8);
        ctx.fillStyle = '#D4C9B8';
        ctx.fillRect(6, bodyTop + 3, 4, 6);
    }

    ctx.restore();
}

export { Renderer, TileManager, createMapData, GRID_COLS, GRID_ROWS, TILE_SIZE, drawCharacterSprite };
