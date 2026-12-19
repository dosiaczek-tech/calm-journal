import React, { useEffect, useRef, useState } from 'react';
import { Check, Send, Settings, Sparkles, Trash2, X } from 'lucide-react';
import { Translations } from '../i18n';
import { AiConfig, ChatMessage } from '../types';

interface AiDrawerProps {
  open: boolean;
  onClose: () => void;
  aiConfig: AiConfig;
  messages: ChatMessage[];
  sending: boolean;
  onSend: (text: string) => void;
  onClearChat: () => void;
  onOpenSettings: () => void;
  t: Translations;
}

export const AiDrawer: React.FC<AiDrawerProps> = ({
  open,
  onClose,
  aiConfig,
  messages,
  sending,
  onSend,
  onClearChat,
  onOpenSettings,
  t,
}) => {
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const hasKey = Boolean((aiConfig.apiKeys[aiConfig.provider] || '').trim());
  const providerName = t.providers[aiConfig.provider].name;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || sending || !hasKey) return;
    onSend(cleaned);
    setDraft('');
  };

  return (
    <aside className={`ai-drawer ${open ? '' : 'closed'}`} aria-label={t.aiAssistant}>
      <div className="ai-drawer-header">
        <div>
          <div className="ai-drawer-title">
            <Sparkles size={16} color="var(--accent)" />
            <span>{t.aiAssistant}</span>
          </div>
          <div className="muted-text" style={{ fontSize: '0.73rem', marginTop: 2 }}>
            {t.aiDrawerSubtitle}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          <span className="pill lavender" style={{ fontSize: '0.7rem', padding: '2px 8px' }}>
            {providerName}
          </span>
          {messages.length > 0 && (
            <button
              type="button"
              className="icon-btn"
              onClick={onClearChat}
              title={t.aiClearChat}
            >
              <Trash2 size={14} />
            </button>
          )}
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="ai-messages">
        {!hasKey ? (
          <div className="ai-empty-connect">
            <span className="pill peach">{providerName}</span>
            <h3>{t.aiNotConnectedTitle}</h3>
            <p>{t.aiNotConnectedDesc}</p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onOpenSettings}
            >
              <Settings size={14} />
              <span>{t.aiGoToSettings}</span>
            </button>
          </div>
        ) : (
          <>
            {messages.length === 0 && (
              <div className="chat-bubble assistant">{t.aiWelcomeMsg}</div>
            )}
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-bubble ${msg.role}`}>
                <div>{msg.content}</div>
                {msg.savedAction && (
                  <div className="chat-saved">
                    <Check size={12} />
                    <span>{msg.savedAction}</span>
                  </div>
                )}
              </div>
            ))}
            {sending && <div className="chat-bubble assistant">{t.aiThinking}</div>}
            <div ref={endRef} />
          </>
        )}
      </div>

      <form className="ai-input-area" onSubmit={handleSubmit}>
        <input
          type="text"
          className="input-soft"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t.aiInputPlaceholder}
          disabled={!hasKey || sending}
        />
        <button
          type="submit"
          className="btn btn-primary btn-sm"
          disabled={!hasKey || sending || !draft.trim()}
          aria-label="Send"
        >
          <Send size={15} />
        </button>
      </form>
    </aside>
  );
};
