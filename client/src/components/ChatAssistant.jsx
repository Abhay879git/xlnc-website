import React, { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../services/api';

export default function ChatAssistant() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState('');
  const bottomRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending, open]);

  if (pathname.startsWith('/admin')) return null;

  const sendMessage = async (event) => {
    event.preventDefault();
    const message = draft.trim();
    if (!message || sending) return;

    const nextMessages = [...messages, { role: 'user', content: message }].slice(-12);
    setMessages(nextMessages);
    setDraft('');
    setError('');
    setSending(true);
    try {
      const result = await api.chatAssistant(nextMessages);
      setMessages((current) => [...current, { role: 'assistant', content: result.reply }].slice(-12));
    } catch (sendError) {
      setError(sendError.message || 'The chat is unavailable right now. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <section id="xlnc-chat-panel" aria-label="Chat with XLNC Prime" className="flex h-[min(34rem,calc(100vh-7rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden border border-gold/35 bg-charcoal shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between border-b border-white/10 bg-obsidian px-5 py-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-gold">XLNC Prime Developers</p>
              <h2 className="mt-1 font-serif text-xl text-champagne">How can I help?</h2>
            </div>
            <button type="button" aria-label="Close chat" onClick={() => setOpen(false)} className="p-2 text-ivory/70 hover:text-champagne">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="max-w-[90%] border border-white/10 bg-obsidian/70 p-3.5 text-sm leading-relaxed text-ivory/85">
                  Hi, I can help with our developments, project details, photos, and construction updates.
                </p>
                <p className="px-1 text-xs text-muted">Ask me anything, or <Link to="/contact" onClick={() => setOpen(false)} className="text-gold underline underline-offset-2 hover:text-champagne">contact the team</Link>.</p>
              </div>
            )}
            {messages.map((item, index) => (
              <p key={`${item.role}-${index}`} className={`max-w-[92%] whitespace-pre-wrap border p-3.5 text-sm leading-relaxed ${item.role === 'user' ? 'ml-auto border-gold/30 bg-gold/10 text-champagne' : 'border-white/10 bg-obsidian/70 text-ivory/85'}`}>
                {item.content}
              </p>
            ))}
            {sending && <p className="text-xs text-muted" role="status">One moment…</p>}
            {error && <p className="border border-red-400/25 bg-red-950/20 p-3 text-xs leading-relaxed text-red-200" role="alert">{error} <Link to="/contact" onClick={() => setOpen(false)} className="underline underline-offset-2">Contact the team</Link>.</p>}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={sendMessage} className="flex items-end gap-2 border-t border-white/10 p-3">
            <textarea
              aria-label="Your message"
              placeholder="Ask about a project…"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendMessage(event); } }}
              maxLength={800}
              rows={2}
              className="max-h-28 min-h-11 flex-1 resize-y border border-white/15 bg-obsidian px-3 py-2.5 text-sm text-ivory outline-none placeholder:text-muted focus:border-gold/60"
            />
            <button type="submit" aria-label="Send message" disabled={!draft.trim() || sending} className="inline-flex h-11 w-11 shrink-0 items-center justify-center bg-gold text-obsidian transition-colors hover:bg-champagne disabled:cursor-not-allowed disabled:opacity-50">
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}
      <button type="button" aria-label={open ? 'Close chat' : 'Open chat'} aria-expanded={open} aria-controls="xlnc-chat-panel" title="Chat with XLNC Prime" onClick={() => setOpen((value) => !value)} className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-gold bg-gold text-obsidian shadow-xl shadow-black/30 transition-colors hover:bg-champagne focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold">
        {open ? <X className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
      </button>
    </div>
  );
}
