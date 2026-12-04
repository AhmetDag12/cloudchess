import { useEffect, useRef, useState } from 'react';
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
    <div className="flex flex-col h-56 bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <div className="flex-1 overflow-y-auto p-3 space-y-1.5 text-xs">
        {messages.length === 0 && (
          <p className="text-zinc-500 text-center py-4">Henuz mesaj yok.</p>
        )}
        {messages.map((m) => (
          <div key={m.id}>
            <span className="font-semibold text-amber-400">{m.sender}: </span>
            <span className="text-zinc-200">{m.text}</span>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form onSubmit={submit} className="flex border-t border-zinc-800">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Mesaj yaz..."
          className="flex-1 bg-transparent px-3 py-2 text-xs text-white focus:outline-none"
        />
        <button className="px-3 text-xs font-medium bg-zinc-800 hover:bg-zinc-700 text-zinc-100">
          Gonder
        </button>
      </form>
    </div>
  );
}
