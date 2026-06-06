import { TILE_SIZE, GRID_COLS, GRID_ROWS } from './renderer.js';

const TILE_NONE = 0;
const TILE_WALL = 1;
const TILE_DOOR = 2;
const TILE_FURNITURE = 3;

const DIRECTION_DELTA = {
    up: { dc: 0, dr: -1 },
    down: { dc: 0, dr: 1 },
    left: { dc: -1, dr: 0 },
    right: { dc: 1, dr: 0 },
    north: { dc: 0, dr: -1 },
    south: { dc: 0, dr: 1 },
    west: { dc: -1, dr: 0 },
    east: { dc: 1, dr: 0 },
};

export const ZONES = {
    LIVING_ROOM: { name: '客厅', colRange: [25, 40], rowRange: [2, 10] },
    BEDROOM: { name: '卧室', colRange: [2, 7], rowRange: [11, 18] },
    BEDROOM2: { name: '卧室2', colRange: [2, 7], rowRange: [2, 9] },
    KITCHEN: { name: '厨房', colRange: [13, 22], rowRange: [12, 18] },
    HALLWAY: { name: '走廊', colRange: [8, 12], rowRange: [2, 18] },
    BALCONY: { name: '阳台', colRange: [25, 40], rowRange: [12, 18] },
    OFFICE: { name: '办公区', colRange: [30, 40], rowRange: [12, 18] },
    BATHROOM: { name: '卫生间', colRange: [2, 7], rowRange: [17, 19] },
    SHOWER_ROOM: { name: '浴室', colRange: [3, 5], rowRange: [17, 19] },
};

export const FURNITURE = [
    // === 客厅 ===
    { id: 'sofa', name: '沙发', col: 26, row: 7, propIndex: 0, actions: ['sit', 'watch_tv', 'read', 'think'] },
    { id: 'sofa2', name: '沙发', col: 27, row: 7, propIndex: 0, actions: ['sit'] },
    { id: 'tv', name: '电视', col: 30, row: 4, propIndex: 1, actions: ['watch_tv'] },
    { id: 'tv_cabinet', name: '电视柜', col: 30, row: 5, propIndex: 1, actions: [] },
    { id: 'coffee_table', name: '茶几', col: 28, row: 9, propIndex: 19, actions: ['drink', 'eat'] },
    { id: 'plant_living', name: '绿植', col: 38, row: 3, propIndex: 19, actions: ['water_plants'] },
    { id: 'lamp', name: '落地灯', col: 38, row: 8, propIndex: 14, actions: ['read'] },

    // === 卧室 ===
    { id: 'bed', name: '床', col: 5, row: 13, propIndex: 3, actions: ['sleep', 'read', 'think'] },
    { id: 'desk', name: '书桌', col: 5, row: 16, propIndex: 4, actions: ['read', 'think', 'use_computer'] },
    { id: 'desk_lamp', name: '台灯', col: 4, row: 17, propIndex: 4, actions: ['read'] },
    { id: 'bookshelf', name: '书架', col: 3, row: 8, propIndex: 10, actions: ['read'] },

    // === 厨房 ===
    { id: 'stove', name: '灶台', col: 18, row: 14, propIndex: 6, actions: ['cook'] },
    { id: 'fridge', name: '冰箱', col: 18, row: 16, propIndex: 7, actions: ['eat', 'drink', 'cook'] },
    { id: 'table', name: '餐桌', col: 14, row: 16, propIndex: 8, actions: ['sit', 'eat', 'drink', 'think'] },
    { id: 'table2', name: '餐桌', col: 15, row: 16, propIndex: 8, actions: ['sit', 'eat', 'drink'] },
    { id: 'sink', name: '水槽', col: 20, row: 14, propIndex: 10, actions: ['drink', 'clean'] },
    { id: 'cabinet', name: '橱柜', col: 20, row: 17, propIndex: 10, actions: ['cook'] },
    { id: 'cupboard', name: '碗柜', col: 19, row: 17, propIndex: 10, actions: [] },

    // === 办公区 ===
    { id: 'computer', name: '电脑桌', col: 32, row: 5, propIndex: 4, actions: ['use_computer', 'think', 'read'] },
    { id: 'office_chair', name: '办公椅', col: 33, row: 5, propIndex: 4, actions: ['sit', 'think'] },
    { id: 'whiteboard', name: '白板', col: 35, row: 5, propIndex: 14, actions: ['think'] },
    { id: 'office_shelf', name: '书架', col: 33, row: 8, propIndex: 10, actions: ['read'] },
    { id: 'printer', name: '打印机', col: 34, row: 8, propIndex: 11, actions: [] },

    // === 阳台 ===
    { id: 'plant_balcony', name: '绿植', col: 34, row: 15, propIndex: 10, actions: ['water_plants'] },
    { id: 'balcony_chair', name: '阳台椅', col: 27, row: 15, propIndex: 0, actions: ['sit', 'think', 'read'] },
    { id: 'balcony_chair2', name: '阳台椅', col: 28, row: 15, propIndex: 1, actions: ['sit'] },
    { id: 'balcony_table', name: '小茶几', col: 30, row: 15, propIndex: 14, actions: ['drink', 'sit'] },
    { id: 'laundry', name: '洗衣机', col: 36, row: 15, propIndex: 17, actions: ['clean'] },

    // === 卫浴/走廊 ===
    { id: 'shower', name: '淋浴', col: 3, row: 17, propIndex: 10, actions: ['shower', 'clean'] },
    { id: 'mirror', name: '镜子', col: 4, row: 17, propIndex: 17, actions: ['look'] },
    { id: 'bath_mat', name: '浴垫', col: 3, row: 18, propIndex: 7, actions: [] },
    { id: 'shoe_rack', name: '鞋柜', col: 9, row: 2, propIndex: 17, actions: ['sit'] },
    { id: 'coat_hook', name: '衣帽架', col: 10, row: 3, propIndex: 10, actions: [] },
    { id: 'hall_mirror', name: '穿衣镜', col: 10, row: 5, propIndex: 17, actions: ['look'] },
];

export class SceneManager
{
    constructor(mapData)
    {
        this.mapData = mapData;
    }

    worldToGrid(worldX, worldY)
    {
        const col = Math.floor(worldX / TILE_SIZE + GRID_COLS / 2);
        const row = Math.floor(worldY / TILE_SIZE + GRID_ROWS / 2);
        return { col, row };
    }

    gridToWorld(col, row)
    {
        const worldX = (col - GRID_COLS / 2 + 0.5) * TILE_SIZE;
        const worldY = (row - GRID_ROWS / 2 + 0.5) * TILE_SIZE;
        return { x: worldX, y: worldY };
    }

    getZone(worldX, worldY)
    {
        const { col, row } = this.worldToGrid(worldX, worldY);
        for (const zone of Object.values(ZONES))
        {
            if (col >= zone.colRange[0] && col <= zone.colRange[1] &&
                row >= zone.rowRange[0] && row <= zone.rowRange[1])
            {
                return zone.name;
            }
        }
        return '未知区域';
    }

    getTileAt(worldX, worldY)
    {
        const { col, row } = this.worldToGrid(worldX, worldY);
        if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS)
        {
            return TILE_WALL;
        }
        return this.mapData[row][col];
    }

    canMove(worldX, worldY, direction)
    {
        const { col, row } = this.worldToGrid(worldX, worldY);
        const delta = DIRECTION_DELTA[direction];
        if (!delta)
        {
            return false;
        }

        const targetCol = col + delta.dc;
        const targetRow = row + delta.dr;

        if (targetCol < 0 || targetCol >= GRID_COLS ||
            targetRow < 0 || targetRow >= GRID_ROWS)
        {
            return false;
        }

        const tile = this.mapData[targetRow][targetCol];
        if (tile === TILE_WALL)
        {
            return false;
        }

        for (const furn of FURNITURE)
        {
            if (furn.col === targetCol && furn.row === targetRow)
            {
                return false;
            }
        }

        return true;
    }

    getNearbyFurniture(worldX, worldY, range)
    {
        if (range === undefined)
        {
            range = TILE_SIZE * 2;
        }

        const result = [];
        for (const furn of FURNITURE)
        {
            const pos = this.gridToWorld(furn.col, furn.row);
            const dx = pos.x - worldX;
            const dy = pos.y - worldY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist <= range)
            {
                result.push({
                    id: furn.id,
                    name: furn.name,
                    col: furn.col,
                    row: furn.row,
                    propIndex: furn.propIndex,
                    actions: furn.actions,
                    worldX: pos.x,
                    worldY: pos.y,
                    distance: dist,
                });
            }
        }

        result.sort((a, b) => a.distance - b.distance);
        return result;
    }

    getSurroundingsDescription(worldX, worldY)
    {
        const zone = this.getZone(worldX, worldY);
        const { col, row } = this.worldToGrid(worldX, worldY);

        const parts = [`你位于${zone}`];

        const dirMap = [
            { label: '北边', dc: 0, dr: -1 },
            { label: '南边', dc: 0, dr: 1 },
            { label: '西边', dc: -1, dr: 0 },
            { label: '东边', dc: 1, dr: 0 },
        ];

        for (const dir of dirMap)
        {
            const targetCol = col + dir.dc;
            const targetRow = row + dir.dr;

            let description = '';
            if (targetCol < 0 || targetCol >= GRID_COLS ||
                targetRow < 0 || targetRow >= GRID_ROWS)
            {
                description = '墙壁';
            }
            else
            {
                const tile = this.mapData[targetRow][targetCol];
                if (tile === TILE_WALL)
                {
                    description = '墙壁';
                }
                else
                {
                    let furnName = null;
                    for (const furn of FURNITURE)
                    {
                        if (furn.col === targetCol && furn.row === targetRow)
                        {
                            furnName = furn.name;
                            break;
                        }
                    }

                    if (furnName)
                    {
                        description = furnName;
                    }
                    else
                    {
                        const adjZone = this._getZoneAtGrid(targetCol, targetRow);
                        if (adjZone && adjZone !== zone)
                        {
                            description = adjZone;
                        }
                        else
                        {
                            description = '空地';
                        }
                    }
                }
            }

            parts.push(`${dir.label}是${description}`);
        }

        return parts.join('，');
    }

    _getZoneAtGrid(col, row)
    {
        for (const zone of Object.values(ZONES))
        {
            if (col >= zone.colRange[0] && col <= zone.colRange[1] &&
                row >= zone.rowRange[0] && row <= zone.rowRange[1])
            {
                return zone.name;
            }
        }
        return null;
    }

    isWalkable(worldX, worldY)
    {
        const { col, row } = this.worldToGrid(worldX, worldY);
        if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS)
        {
            return false;
        }

        const tile = this.mapData[row][col];
        if (tile === TILE_WALL)
        {
            return false;
        }

        for (const furn of FURNITURE)
        {
            if (furn.col === col && furn.row === row)
            {
                return false;
            }
        }

        return true;
    }

    isWall(worldX, worldY)
    {
        const { col, row } = this.worldToGrid(worldX, worldY);
        if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS)
        {
            return true;
        }
        return this.mapData[row][col] === TILE_WALL;
    }

    getNearestFurniture(worldX, worldY, type)
    {
        const candidates = type
            ? FURNITURE.filter(f => f.actions.includes(type))
            : FURNITURE;

        let nearest = null;
        let minDist = Infinity;

        for (const furn of candidates)
        {
            const pos = this.gridToWorld(furn.col, furn.row);
            const dx = pos.x - worldX;
            const dy = pos.y - worldY;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < minDist)
            {
                minDist = dist;
                nearest = {
                    id: furn.id,
                    name: furn.name,
                    col: furn.col,
                    row: furn.row,
                    propIndex: furn.propIndex,
                    actions: furn.actions,
                    worldX: pos.x,
                    worldY: pos.y,
                    distance: dist,
                };
            }
        }

        return nearest;
    }

    getEnvironmentInfo(worldX, worldY)
    {
        const { col, row } = this.worldToGrid(worldX, worldY);
        const directions = {
            north: { col, row: row - 1 },
            south: { col, row: row + 1 },
            west: { col: col - 1, row },
            east: { col: col + 1, row },
        };

        const result = {};
        for (const [dir, pos] of Object.entries(directions))
        {
            result[dir] = this._describeCell(pos.col, pos.row);
        }

        return result;
    }

    _describeCell(col, row)
    {
        if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS)
        {
            return '墙壁';
        }

        const tile = this.mapData[row][col];
        if (tile === TILE_WALL)
        {
            return '墙壁';
        }

        if (tile === TILE_DOOR)
        {
            return '门';
        }

        for (const furn of FURNITURE)
        {
            if (furn.col === col && furn.row === row)
            {
                return furn.name;
            }
        }

        const zone = this._getZoneAtGrid(col, row);
        if (zone)
        {
            return zone;
        }

        return '空地';
    }
}
