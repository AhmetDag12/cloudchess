import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import type { ChatMessage } from '../../../shared/protocol';

export function ChatBox({
  messages,
  onSend,
}: {
  messages: ChatMessage[];
  onSend: (t: string) => void;
}) {
  const [text, setText] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };

  return (
    <div className="flex flex-col h-56 bg-[#12171e] border border-slate-800 rounded-xl overflow-hidden">
      <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
        {messages.length === 0 && (
          <p className="text-slate-500 text-center py-8">Henüz mesaj yok.</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className="leading-relaxed">
            <span className="font-semibold text-[#e5a93c]">{m.sender}</span>
            {m.role === 'spectator' && (
              <span className="ml-1 text-[10px] text-slate-500">(izleyici)</span>
            )}
            <span className="text-slate-500">: </span>
            <span className="text-slate-200 break-words">{m.text}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={submit} className="flex border-t border-slate-800 bg-[#0b0e11]/70">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Mesaj yaz..."
          maxLength={240}
          className="flex-1 bg-transparent px-3 py-2.5 text-xs text-white focus:outline-none"
        />
        <button
          className="px-3.5 text-xs font-medium bg-[#1b222c] hover:bg-slate-700 text-slate-100 flex items-center gap-1"
          aria-label="Gönder"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
