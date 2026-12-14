"use client";
import { useRef, useState } from "react";
type Msg = { role: "user" | "assistant"; content: string };
const hello: Msg = { role: "assistant", content: "Hi! I am the ImHoq assistant. Ask me about services, courses or booking a session." };

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([hello]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  async function send(q: string) {
    const t = q.trim();
    if (!t || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: t }];
    setMsgs(next); setText(""); setBusy(true);
    try {
      const r = await fetch("/api/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: next.slice(1) }) });
      const d = await r.json();
      setMsgs([...next, { role: "assistant", content: d.reply }]);
    } catch {
      setMsgs([...next, { role: "assistant", content: "Network problem. Please try again." }]);
    }
    setBusy(false);
    setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth" }), 50);
  }
  return (
    <>
      {open && (
        <section aria-label="Assistant chat" className="fixed bottom-40 right-5 z-40 flex h-[460px] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-2xl">
          <div className="flex items-center justify-between bg-ink px-4 py-3 text-white">
            <p className="font-semibold">Chat with us</p>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="text-2xl leading-none">×</button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
            {msgs.map((m, i) => (
              <p key={i} className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-[15px] ${m.role === "user" ? "ml-auto bg-ember text-ink" : "bg-mist text-ink"}`}>{m.content}</p>
            ))}
            {busy && <p className="text-sm">Typing...</p>}
            <div ref={end} />
          </div>
          <p className="px-4 pb-1 text-xs">AI assistant. It can make mistakes, so please confirm prices with us.</p>
          <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="flex gap-2 border-t border-line p-3">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Type your question" aria-label="Your message" className="min-w-0 flex-1 rounded-full border border-line px-4 py-2" />
            <button disabled={busy} className="btn btn-primary !px-5 !py-2">Send</button>
          </form>
        </section>
      )}
      <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={open ? "Close chat" : "Open chat"} className="fixed bottom-24 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-ink text-white shadow-lg">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.5 7.2L3 21l1.8-5.5A8 8 0 1 1 21 12Z" /><circle cx="8.500" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="15.500" cy="12" r="1" fill="currentColor" /></svg>
      </button>
    </>
  );
}
