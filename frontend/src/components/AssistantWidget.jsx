import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Sparkles, Trash2, X } from 'lucide-react';
import { api } from '../api/client';

const INITIAL_PROMPTS = [
  'What is the plant status?',
  'Check turbine-01 readings',
  'Show recent alerts',
  'Create rule: boiler-04 temp > 85 SMS'
];

function renderFormattedLine(line, idx) {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return (
    <div key={idx} style={{ marginTop: idx === 0 ? 0 : 4, lineHeight: 1.45 }}>
      {parts.map((part, i) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return <strong key={i}>{part.slice(2, -2)}</strong>;
        }
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={i}
              className="mono"
              style={{
                background: 'var(--bg-surface)',
                padding: '1px 4px',
                borderRadius: 4,
                fontSize: 11
              }}
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={i}>{part}</span>;
      })}
    </div>
  );
}

export function AssistantWidget({ onNavigate, onLoadRuleDraft, onStartSim, onInjectSpike }) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [modeLabel, setModeLabel] = useState('Plant Assistant');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Hi! Ask me about device health, live readings, recent alerts, or say **"Create rule: turbine-01 temp > 85 SMS"** to draft a visual rule.',
      suggestions: INITIAL_PROMPTS,
      actions: []
    }
  ]);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, loading]);

  const sendMessage = async (textToSend) => {
    const clean = String(textToSend || input).trim();
    if (!clean || loading) return;

    const userMsg = { id: `u-${Date.now()}`, role: 'user', text: clean };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const res = await api.chatAssistant({
        message: clean,
        history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text }))
      });

      if (res.mode === 'gemini-ai') {
        setModeLabel('Gemini AI + Live Data');
      } else {
        setModeLabel('Live Plant Engine');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          actions: res.actions || [],
          suggestions: res.suggestions || [],
          ruleDraft: res.ruleDraft || null
        }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Could not reach assistant: ${err.message}`,
          actions: [],
          suggestions: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleActionClick = (action, msg) => {
    if (action.type === 'load_rule_draft' && msg.ruleDraft) {
      onLoadRuleDraft?.(msg.ruleDraft);
      setOpen(false);
    } else if (action.type === 'navigate' && action.page) {
      onNavigate?.(action.page);
    } else if (action.type === 'start_sim') {
      onStartSim?.();
    } else if (action.type === 'inject_spike') {
      onInjectSpike?.('turbine-01', 'temperature');
    }
  };

  const handleClear = () => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: 'Conversation cleared. How can I help with your plant operations?',
        suggestions: INITIAL_PROMPTS,
        actions: []
      }
    ]);
  };

  return (
    <>
      {/* Floating Launcher Button */}
      {!open && (
        <button
          type="button"
          className="nf-fab-btn"
          onClick={() => setOpen(true)}
          style={{
            position: 'fixed',
            right: 22,
            bottom: 22,
            zIndex: 70,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '11px 16px',
            borderRadius: 999,
            border: 'none',
            background: 'var(--accent-blue)',
            color: '#ffffff',
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
            boxShadow: 'var(--shadow-lg)'
          }}
        >
          <Bot size={18} />
          <span>AI Assistant</span>
        </button>
      )}

      {/* Chat Drawer */}
      {open && (
        <div
          className="nf-card nf-drawer-enter"
          style={{
            position: 'fixed',
            right: 20,
            bottom: 20,
            zIndex: 75,
            width: 'min(400px, calc(100vw - 24px))',
            height: 'min(560px, calc(100vh - 90px))',
            display: 'flex',
            flexDirection: 'column',
            boxShadow: 'var(--shadow-lg)',
            overflow: 'hidden'
          }}
        >
          {/* Header */}
          <div
            style={{
              padding: '12px 14px',
              background: 'var(--bg-elevated)',
              borderBottom: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: 8,
                  background: 'var(--accent-blue)',
                  color: '#ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Sparkles size={15} />
              </div>
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>NexusFlow Assistant</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>
                  {modeLabel}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                className="nf-btn"
                style={{ padding: '5px 7px' }}
                title="Clear chat"
                onClick={handleClear}
              >
                <Trash2 size={13} />
              </button>
              <button
                type="button"
                className="nf-btn"
                style={{ padding: '5px 7px' }}
                title="Close"
                onClick={() => setOpen(false)}
              >
                <X size={14} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 12
            }}
          >
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className="nf-msg-enter"
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: isUser ? 'flex-end' : 'flex-start',
                    gap: 6
                  }}
                >
                  <div
                    style={{
                      maxWidth: '88%',
                      padding: '10px 12px',
                      borderRadius: 11,
                      fontSize: 12.5,
                      background: isUser ? 'var(--accent-blue)' : 'var(--bg-elevated)',
                      color: isUser ? '#ffffff' : 'var(--text-primary)',
                      border: isUser ? 'none' : '1px solid var(--border-subtle)'
                    }}
                  >
                    {msg.text.split('\n').map((line, i) => renderFormattedLine(line, i))}
                  </div>

                  {/* Action Buttons */}
                  {!isUser && msg.actions?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxWidth: '90%' }}>
                      {msg.actions.map((act, idx) => (
                        <button
                          key={`${act.type}-${idx}`}
                          type="button"
                          className={`nf-btn ${act.type === 'load_rule_draft' ? 'nf-btn-primary' : ''}`}
                          style={{ padding: '5px 10px', fontSize: 11 }}
                          onClick={() => handleActionClick(act, msg)}
                        >
                          {act.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Quick Prompt Suggestions */}
                  {!isUser && msg.suggestions?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, maxWidth: '92%' }}>
                      {msg.suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => sendMessage(s)}
                          style={{
                            background: 'var(--bg-panel)',
                            border: '1px solid var(--border-strong)',
                            borderRadius: 999,
                            padding: '4px 9px',
                            fontSize: 11,
                            color: 'var(--accent-blue)',
                            cursor: 'pointer',
                            fontWeight: 600
                          }}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div
                className="nf-msg-enter"
                style={{
                  alignSelf: 'flex-start',
                  padding: '9px 13px',
                  borderRadius: 10,
                  background: 'var(--bg-elevated)',
                  border: '1px solid var(--border-subtle)',
                  fontSize: 12,
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8
                }}
              >
                <span className="nf-typing-dots">
                  <span />
                  <span />
                  <span />
                </span>
                <span>Checking live telemetry...</span>
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            style={{
              padding: 10,
              borderTop: '1px solid var(--border-subtle)',
              background: 'var(--bg-panel)',
              display: 'flex',
              gap: 8
            }}
          >
            <input
              type="text"
              className="nf-input"
              placeholder="Ask about devices, alerts, or draft a rule..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button
              type="submit"
              className="nf-btn nf-btn-primary"
              disabled={loading || !input.trim()}
              style={{ padding: '8px 12px' }}
              title="Send"
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
