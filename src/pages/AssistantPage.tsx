import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Send, Trash2 } from 'lucide-react';
import { useNuvora } from '../context/NuvoraContext';
import { postJson } from '../lib/api';
import type { ChatMessage } from '../types/nuvora';

const STARTER_PROMPTS = [
  'How can I reuse this item creatively?',
  'What can I make from this material with basic tools?',
  'Is this object worth repairing or replacing?',
  'How should I prepare it for responsible recycling?',
  'What sustainable alternative should I buy if replacing?',
];

export const AssistantPage: React.FC = () => {
  const { currentObject, chatMessages, setChatMessages } = useNuvora();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, sending]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setErrorMsg('');

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [...chatMessages, userMsg];
    setChatMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await postJson<{ reply?: string; suggestedFollowUps?: string[] }>(
        '/api/assistant',
        {
          message: trimmed,
          history: nextHistory.slice(-10).map((m) => ({
            role: m.role,
            content: m.content,
          })),
          objectContext: currentObject
            ? {
                objectName: currentObject.objectName,
                category: currentObject.category,
                likelyMaterials: currentObject.likelyMaterials,
                visibleCondition: currentObject.visibleCondition,
                summary: currentObject.summary,
              }
            : null,
        }
      );
      if (!res.ok || !res.data) {
        setErrorMsg(res.error || 'Could not reach the sustainability assistant.');
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: String(res.data.reply || 'No reply received.'),
        suggestedFollowUps: Array.isArray(res.data.suggestedFollowUps)
          ? res.data.suggestedFollowUps
          : [],
        createdAt: new Date().toISOString(),
      };
      setChatMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setErrorMsg('Network error communicating with NUVORA AI Assistant.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-10 py-10 flex flex-col min-h-[calc(100vh-8rem)] gap-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <p className="text-xs font-medium text-emerald-300 mb-1.5">NUVORA AI Assistant</p>
          <h1 className="font-display font-bold text-3xl text-white">
            Sustainability guidance
          </h1>
          <p className="text-xs text-[#9fb0a8] mt-1.5">
            {currentObject
              ? `Active context: ${currentObject.objectName} (${currentObject.category})`
              : 'No active object selected yet — ask any general reuse, repair, or recycling question.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setChatMessages([
              {
                id: 'reset-msg',
                role: 'assistant',
                content: 'Conversation cleared. How can I help with your next object?',
                suggestedFollowUps: STARTER_PROMPTS.slice(0, 3),
                createdAt: new Date().toISOString(),
              },
            ])
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-[#b8c5bf] hover:text-white self-start whitespace-nowrap"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Clear chat
        </button>
      </div>

      {/* Chat thread */}
      <div className="flex-1 space-y-4 overflow-y-auto pr-1">
        {chatMessages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-5 py-3.5 text-sm leading-relaxed whitespace-pre-line ${
                msg.role === 'user'
                  ? 'bg-emerald-500 text-[#050b09] font-medium'
                  : 'nuvora-surface text-[#e4ece8]'
              }`}
            >
              {msg.content}
              {msg.role === 'assistant' &&
                msg.suggestedFollowUps &&
                msg.suggestedFollowUps.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-white/10">
                    {msg.suggestedFollowUps.map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => sendMessage(f)}
                        className="text-left text-xs px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/12 border border-white/10 text-emerald-200 transition-colors"
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="nuvora-surface rounded-2xl px-4 py-3 text-xs text-[#a2b2ab] inline-flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              Thinking through options…
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {errorMsg && (
        <p className="text-xs text-red-300 bg-red-500/10 border border-red-400/25 rounded-xl p-3">
          {errorMsg}
        </p>
      )}

      {/* Quick starters */}
      {chatMessages.length <= 2 && (
        <div className="flex flex-wrap gap-2">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => sendMessage(prompt)}
              className="px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/10 border border-white/10 text-xs text-[#c5d2cc] transition-colors"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage(input);
        }}
        className="flex items-center gap-2.5 pt-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about reuse, repair, materials, donation, or recycling…"
          className="flex-1 rounded-xl bg-[#0c1713] border border-white/15 px-4 py-3 text-sm text-white placeholder:text-[#66756e] focus:border-emerald-400"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="px-5 py-3 rounded-xl bg-emerald-500 text-[#050b09] text-sm font-semibold hover:bg-emerald-400 disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
        >
          <Send className="w-4 h-4" />
          Send
        </button>
      </form>
    </div>
  );
};
