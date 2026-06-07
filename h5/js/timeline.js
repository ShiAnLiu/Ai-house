const TRANSITION_MINUTES = 30;

const PERIODS = [
    { id: 'dawn',       start: 360,  end: 480,  label: '拂晓', icon: '🌄', color: { r: 255, g: 200, b: 150, opacity: 0.15 } },
    { id: 'day',        start: 480,  end: 1020, label: '白天', icon: '☀️', color: { r: 0,   g: 0,   b: 0,   opacity: 0 }     },
    { id: 'evening',    start: 1020, end: 1140, label: '傍晚', icon: '🌅', color: { r: 255, g: 150, b: 50,  opacity: 0.2 }  },
    { id: 'night',      start: 1140, end: 1380, label: '夜晚', icon: '🌙', color: { r: 10,  g: 10,  b: 50,  opacity: 0.4 }  },
    { id: 'deep_night', start: 1380, end: 360,  label: '深夜', icon: '🌙', color: { r: 5,   g: 5,   b: 30,  opacity: 0.6 }  },
];

function getTotalMinutes(clock)
{
    return clock.hour * 60 + clock.minute;
}

function lerp(a, b, t)
{
    return a + (b - a) * Math.max(0, Math.min(1, t));
}

function lerpColor(c1, c2, t)
{
    return {
        r: lerp(c1.r, c2.r, t),
        g: lerp(c1.g, c2.g, t),
        b: lerp(c1.b, c2.b, t),
        opacity: lerp(c1.opacity, c2.opacity, t)
    };
}

function getPeriodAt(minutes)
{
    for (const p of PERIODS)
    {
        if (p.id === 'deep_night')
        {
            if (minutes >= p.start || minutes < p.end)
            {
                return p;
            }
        }
        else
        {
            if (minutes >= p.start && minutes < p.end)
            {
                return p;
            }
        }
    }
    return PERIODS[4];
}

function getNextPeriod(period)
{
    const idx = PERIODS.indexOf(period);
    return PERIODS[(idx + 1) % PERIODS.length];
}

function getPreviousPeriod(period)
{
    const idx = PERIODS.indexOf(period);
    return PERIODS[(idx - 1 + PERIODS.length) % PERIODS.length];
}

export class TimelineManager
{
    constructor(clock)
    {
        this._clock = clock;
    }

    setClock(clock)
    {
        this._clock = clock;
    }

    getPeriod()
    {
        const minutes = getTotalMinutes(this._clock);
        return getPeriodAt(minutes).id;
    }

    getOverlayColor()
    {
        const minutes = getTotalMinutes(this._clock);
        const current = getPeriodAt(minutes);
        let color;

        const distToStart = this._distanceToPeriodStart(minutes, current);
        const distToEnd   = this._distanceToPeriodEnd(minutes, current);

        if (distToStart < TRANSITION_MINUTES && distToStart >= 0)
        {
            const t = distToStart / TRANSITION_MINUTES;
            const prev = getPreviousPeriod(current);
            color = lerpColor(prev.color, current.color, t);
        }
        else if (distToEnd < TRANSITION_MINUTES && distToEnd >= 0)
        {
            const t = distToEnd / TRANSITION_MINUTES;
            const next = getNextPeriod(current);
            color = lerpColor(current.color, next.color, t);
        }
        else
        {
            color = { ...current.color };
        }

        color.opacity = Math.max(0, Math.min(1, color.opacity));
        return {
            r: Math.round(color.r),
            g: Math.round(color.g),
            b: Math.round(color.b),
            opacity: color.opacity
        };
    }

    getOverlayCSS()
    {
        const c = this.getOverlayColor();
        return `rgba(${c.r}, ${c.g}, ${c.b}, ${c.opacity.toFixed(3)})`;
    }

    _distanceToPeriodStart(minutes, period)
    {
        if (period.id === 'deep_night')
        {
            if (minutes >= period.start)
            {
                return minutes - period.start;
            }
            else
            {
                return minutes + (1440 - period.start);
            }
        }
        return minutes - period.start;
    }

    _distanceToPeriodEnd(minutes, period)
    {
        if (period.id === 'deep_night')
        {
            if (minutes < period.end)
            {
                return period.end - minutes;
            }
            else
            {
                return (1440 - minutes) + period.end;
            }
        }
        return period.end - minutes;
    }

    isSleepTime()
    {
        const minutes = getTotalMinutes(this._clock);
        return minutes >= 1380 || minutes < 420;
    }

    isWorkTime()
    {
        const minutes = getTotalMinutes(this._clock);
        return minutes >= 540 && minutes < 1020;
    }

    isFreeTime()
    {
        return !this.isSleepTime() && !this.isWorkTime();
    }

    getTimeLabel()
    {
        const h = this._clock.hour;
        if (h >= 6 && h < 12)
        {
            return '上午';
        }
        if (h >= 12 && h < 14)
        {
            return '中午';
        }
        if (h >= 14 && h < 18)
        {
            return '下午';
        }
        if (h >= 18 && h < 21)
        {
            return '傍晚';
        }
        return '夜晚';
    }

    getDayOfWeek()
    {
        const y = this._clock.year;
        const m = this._clock.month;
        const d = Math.floor(this._clock.day);
        const date = new Date(y, m - 1, d);
        const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
        return weekdays[date.getDay()];
    }

    getPeriodIcon()
    {
        const minutes = getTotalMinutes(this._clock);
        const period = getPeriodAt(minutes);
        return period.icon;
    }
}
