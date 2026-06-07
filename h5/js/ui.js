export class UIManager
{
    constructor()
    {
        this._timeDisplay = document.querySelector('#hud-top .time-display');
        this._dayLabel = document.querySelector('#hud-top .day-label');
        this._settingsPanel = document.getElementById('settings-panel');
        this._toastContainer = document.getElementById('toast-container');
    }

    updateTimeDisplay(clock)
    {
        if (!this._timeDisplay)
        {
            return;
        }

        const weekDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

        const baseDate = new Date(2024, 0, 1);
        const dayOffset = (clock.day - 1) + (clock.month - 1) * 30 + (clock.year - 2024) * 360;
        const currentDate = new Date(baseDate.getTime() + dayOffset * 24 * 60 * 60 * 1000);
        const weekDayStr = weekDays[currentDate.getDay()];

        const y = clock.year;
        const m = String(clock.month).padStart(2, '0');
        const d = String(Math.floor(clock.day)).padStart(2, '0');
        const h = String(Math.floor(clock.hour)).padStart(2, '0');
        const min = String(Math.floor(clock.minute)).padStart(2, '0');

        const hourNum = Math.floor(clock.hour);
        let emoji = '🌅';
        if (hourNum >= 6 && hourNum < 12)
        {
            emoji = '🌅';
        }
        else if (hourNum >= 12 && hourNum < 14)
        {
            emoji = '☀️';
        }
        else if (hourNum >= 14 && hourNum < 18)
        {
            emoji = '🌤️';
        }
        else if (hourNum >= 18 && hourNum < 21)
        {
            emoji = '🌆';
        }
        else
        {
            emoji = '🌙';
        }

        this._timeDisplay.textContent = `${weekDayStr} ${y}-${m}-${d} ${h}:${min} ${emoji}`;

        if (this._dayLabel)
        {
            this._dayLabel.textContent = `第 ${Math.floor(clock.day)} 天`;
        }
    }

    updateStatusBar(mood)
    {
        const labels = [
            { key: 'pleasure', label: '愉悦度', id: 'stat-pleasure' },
            { key: 'energy', label: '活力', id: 'stat-energy' },
            { key: 'curiosity', label: '探索欲', id: 'stat-curiosity' }
        ];

        for (const item of labels)
        {
            const valueEl = document.getElementById(item.id);
            if (valueEl)
            {
                const pct = Math.round((mood[item.key] || 0) * 100);
                valueEl.textContent = pct;
            }

            const barFill = document.querySelector(`#${item.id}-bar .stat-bar-fill`);
            if (barFill)
            {
                const pct = Math.round((mood[item.key] || 0) * 100);
                barFill.style.width = `${pct}%`;
            }
        }
    }

    showSettings()
    {
        if (this._settingsPanel)
        {
            this._settingsPanel.classList.remove('hidden');
        }
    }

    hideSettings()
    {
        if (this._settingsPanel)
        {
            this._settingsPanel.classList.add('hidden');
        }
    }

    setupSettingsPanel(personalityManager)
    {
        const timeScaleSelect = document.getElementById('setting-time-scale');
        if (timeScaleSelect)
        {
            timeScaleSelect.addEventListener('change', () =>
            {
                const val = parseFloat(timeScaleSelect.value);
                console.log('[Settings] 时间流速设置为:', val);
            });
        }

        const zoomSelect = document.getElementById('setting-zoom');
        if (zoomSelect)
        {
            zoomSelect.addEventListener('change', () =>
            {
                const val = parseFloat(zoomSelect.value);
                console.log('[Settings] 缩放设置为:', val);
            });
        }

        const closeBtn = document.getElementById('settings-close');
        if (closeBtn)
        {
            closeBtn.addEventListener('click', () =>
            {
                this.hideSettings();
            });
        }

        const settingsBtn = document.getElementById('settings-btn');
        if (settingsBtn)
        {
            settingsBtn.addEventListener('click', () =>
            {
                this.showSettings();
                if (personalityManager)
                {
                    this.showPersonalityEditor(personalityManager);
                }
            });
        }
    }

    showPersonalityEditor(personalityManager)
    {
        const container = document.getElementById('personality-display');
        if (!container)
        {
            return;
        }

        const p = personalityManager.getPersonality();
        if (p)
        {
            container.textContent = JSON.stringify(p, null, 2);
        }
        else
        {
            container.textContent = '暂无人格数据';
        }
    }

    showToast(message, duration)
    {
        if (!this._toastContainer)
        {
            return;
        }

        const toast = document.createElement('div');
        toast.className = 'toast';
        toast.textContent = message;

        this._toastContainer.appendChild(toast);

        const removeDelay = (duration || 3000) + 300;
        setTimeout(() =>
        {
            if (toast.parentNode)
            {
                toast.parentNode.removeChild(toast);
            }
        }, removeDelay);
    }

    setupKeyboardShortcuts()
    {
        document.addEventListener('keydown', (e) =>
        {
            if (e.key === 'Escape')
            {
                if (this._settingsPanel && !this._settingsPanel.classList.contains('hidden'))
                {
                    this.hideSettings();
                }
            }
        });
    }
}
