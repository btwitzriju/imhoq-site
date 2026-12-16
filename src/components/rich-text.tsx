// Plain text from the admin panel: blank line = new paragraph, a line starting with ## = heading, **word** = bold.
function inline(s: string) {
  return s.split("**").map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}
export function RichText({ text, headingClass }: { text: string; headingClass?: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className="grid gap-4">
      {blocks.map((b, i) => b.startsWith("## ")
        ? <h2 key={i} className={headingClass ?? "mt-4 font-display text-2xl font-bold text-ink"}>{b.slice(3)}</h2>
        : <p key={i} className="whitespace-pre-line">{inline(b)}</p>)}
    </div>
  );
}
