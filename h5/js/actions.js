const ACTION_DURATIONS = {
    idle: Infinity,
    walk: 0,
    sit: 2.0,
    sleep: Infinity,
    look_around: 1.0,
    think: 2.0,
    read: 3.0,
    cook: 2.5,
    eat: 2.5,
    drink: 1.0,
    watch_tv: 4.0,
    use_computer: 3.5,
    clean: 2.0,
    shower: 3.0,
    exercise: 2.0,
    water_plants: 1.5,
    look: 1.5,
    open_door: 0.8,
    wave: 1.2,
}

const MOVE_SPEED = 60

export class ActionManager
{
    constructor()
    {
        this.currentAction = null
        this.progress = 0
        this.startTime = 0
        this.startPosition = null
        this.targetPosition = null
        this._totalDistance = 0
        this._actionCompleteCallbacks = []
        this._done = false
    }

    getCurrentAction()
    {
        if (!this.currentAction)
        {
            return null
        }

        return {
            name: this.currentAction,
            progress: this.progress,
            startTime: this.startTime,
            done: this._done,
        }
    }

    startAction(actionName, targetPosition)
    {
        if (this.currentAction === actionName)
        {
            return
        }

        this.currentAction = actionName
        this.progress = 0
        this.startTime = performance.now()
        this._done = false

        if (actionName === 'walk' && targetPosition)
        {
            this.startPosition = targetPosition.start || { x: 0, y: 0 }
            this.targetPosition = targetPosition.end || targetPosition
            const dx = this.targetPosition.x - this.startPosition.x
            const dy = this.targetPosition.y - this.startPosition.y
            this._totalDistance = Math.sqrt(dx * dx + dy * dy)
        }
        else
        {
            this.startPosition = null
            this.targetPosition = null
            this._totalDistance = 0
        }
    }

    update(deltaTime)
    {
        if (!this.currentAction)
        {
            return { done: true }
        }

        const action = this.currentAction
        const duration = ACTION_DURATIONS[action]

        if (action === 'idle')
        {
            return { done: false }
        }

        if (action === 'walk')
        {
            if (this._totalDistance <= 0)
            {
                this.progress = 1
                this._done = true
                return {
                    done: true,
                    position: this.targetPosition
                        ? { x: this.targetPosition.x, y: this.targetPosition.y }
                        : { x: 0, y: 0 },
                }
            }

            const moveAmount = MOVE_SPEED * deltaTime
            this.progress += moveAmount / this._totalDistance

            if (this.progress >= 1)
            {
                this.progress = 1
                this._done = true
                this._fireComplete()
                return {
                    done: true,
                    position: { x: this.targetPosition.x, y: this.targetPosition.y },
                }
            }

            const currentPos = {
                x: this.startPosition.x
                    + (this.targetPosition.x - this.startPosition.x) * this.progress,
                y: this.startPosition.y
                    + (this.targetPosition.y - this.startPosition.y) * this.progress,
            }

            return { done: false, position: currentPos }
        }

        if (action === 'sleep')
        {
            return { done: false }
        }

        if (action === 'sit')
        {
            this.progress += deltaTime / duration
            if (this.progress >= 1)
            {
                this.progress = 1
                this._done = true
                this._fireComplete()
                return { done: true }
            }
            return { done: false }
        }

        this.progress += deltaTime / duration

        if (this.progress >= 1)
        {
            this.progress = 1
            this._done = true
            this._fireComplete()
            return { done: true }
        }

        if (action === 'look_around')
        {
            let direction = 'up'
            const p = this.progress
            if (p >= 0 && p < 0.25)
            {
                direction = 'up'
            }
            else if (p >= 0.25 && p < 0.5)
            {
                direction = 'right'
            }
            else if (p >= 0.5 && p < 0.75)
            {
                direction = 'down'
            }
            else
            {
                direction = 'left'
            }
            return { done: false, direction }
        }

        return { done: false }
    }

    onActionComplete(callback)
    {
        if (typeof callback === 'function')
        {
            this._actionCompleteCallbacks.push(callback)
        }
    }

    _fireComplete()
    {
        while (this._actionCompleteCallbacks.length > 0)
        {
            const cb = this._actionCompleteCallbacks.shift()
            cb(this.currentAction)
        }
    }
}

export function getActionSpriteInfo(actionName, progress, frame)
{
    const info = {
        direction: null,
        bodyScaleX: 1,
        bodyScaleY: 1,
        armSwing: 0,
        legSpread: 0,
        bobOffset: 0,
        alpha: 1,
    }

    switch (actionName)
    {
    case 'walk':
        info.armSwing = Math.sin(frame * 1.6) * 5
        info.legSpread = Math.sin(frame * 1.6) * 4
        info.bobOffset = Math.sin(frame * 1.6) * 1.5
        break

    case 'sit':
        info.bodyScaleY = 0.8
        break

    case 'sleep':
        info.bodyScaleX = 1.3
        info.bodyScaleY = 0.5
        break

    case 'look_around':
        if (progress >= 0 && progress < 0.25)
        {
            info.direction = 'up'
        }
        else if (progress >= 0.25 && progress < 0.5)
        {
            info.direction = 'right'
        }
        else if (progress >= 0.5 && progress < 0.75)
        {
            info.direction = 'down'
        }
        else
        {
            info.direction = 'left'
        }
        break

    case 'wave':
        info.armSwing = Math.sin(frame * 3) * 8
        break

    case 'cook':
        info.armSwing = Math.sin(frame * 2.5) * 6
        break

    case 'read':
        info.bobOffset = -1
        break

    case 'think':
        info.bobOffset = -2
        break

    default:
        break
    }

    return info
}

export function getDayOfWeek(year, month, day)
{
    const date = new Date(year, month - 1, day)
    const days = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
    return days[date.getDay()]
}

export function getTimePeriod(hour, minute)
{
    const time = hour + minute / 60

    if (time >= 23 || time < 7)
    {
        return '深夜'
    }
    if (time >= 7 && time < 9)
    {
        return '早晨'
    }
    if (time >= 9 && time < 12)
    {
        return '上午'
    }
    if (time >= 12 && time < 14)
    {
        return '中午'
    }
    if (time >= 14 && time < 17)
    {
        return '下午'
    }
    if (time >= 17 && time < 19)
    {
        return '傍晚'
    }
    return '晚上'
}

export function getTimeEmoji(hour)
{
    if (hour >= 6 && hour <= 8)
    {
        return '\u{1F305}'
    }
    if (hour >= 9 && hour <= 11)
    {
        return '\u{2600}\u{FE0F}'
    }
    if (hour >= 12 && hour <= 14)
    {
        return '\u{1F324}\u{FE0F}'
    }
    if (hour >= 15 && hour <= 17)
    {
        return '\u{1F325}\u{FE0F}'
    }
    if (hour >= 18 && hour <= 20)
    {
        return '\u{1F306}'
    }
    if (hour >= 21 && hour <= 23)
    {
        return '\u{1F319}'
    }
    return '\u{1F303}'
}
