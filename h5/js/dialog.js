export class DialogManager
{
    constructor()
    {
        this._panel = document.getElementById('chat-panel');
        this._messagesContainer = document.getElementById('chat-messages');
        this._input = document.getElementById('chat-input');
        this._sendBtn = document.getElementById('chat-send');
    }

    show()
    {
        if (this._panel)
        {
            this._panel.classList.remove('hidden');
        }
        if (this._input)
        {
            this._input.focus();
        }
    }

    hide()
    {
        if (this._panel)
        {
            this._panel.classList.add('hidden');
        }
    }

    isVisible()
    {
        if (!this._panel)
        {
            return false;
        }
        return !this._panel.classList.contains('hidden');
    }

    toggle()
    {
        if (this.isVisible())
        {
            this.hide();
        }
        else
        {
            this.show();
        }
    }

    addMessage(role, content)
    {
        if (!this._messagesContainer)
        {
            return;
        }

        const msgDiv = document.createElement('div');
        msgDiv.className = 'msg';

        const speakerSpan = document.createElement('span');
        speakerSpan.className = 'speaker';
        speakerSpan.textContent = role === 'user' ? '你' : '小明';

        msgDiv.appendChild(speakerSpan);
        msgDiv.appendChild(document.createTextNode(content));

        this._messagesContainer.appendChild(msgDiv);
        this._messagesContainer.scrollTop = this._messagesContainer.scrollHeight;
    }

    clearMessages()
    {
        if (this._messagesContainer)
        {
            this._messagesContainer.innerHTML = '';
        }
    }

    setupEventListeners(chatApi)
    {
        if (!this._sendBtn || !this._input)
        {
            return;
        }

        const send = () =>
        {
            const text = this._input.value.trim();
            if (!text)
            {
                return;
            }

            this.addMessage('user', text);

            chatApi({
                userMessage: text,
                context: null,
                personality: null,
                memory: null
            });

            this._input.value = '';
        };

        this._sendBtn.addEventListener('click', send);

        this._input.addEventListener('keydown', (e) =>
        {
            if (e.key === 'Enter' && !e.shiftKey)
            {
                e.preventDefault();
                send();
            }
        });
    }
}
