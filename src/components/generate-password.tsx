"use client";
// Fills the login_password field in the same form with a random password the
// admin can read out / copy and hand to the team member.
export function GeneratePasswordButton() {
  const gen = (e: React.MouseEvent<HTMLButtonElement>) => {
    const form = e.currentTarget.closest("form");
    const input = form?.querySelector<HTMLInputElement>('input[name="login_password"]');
    if (!input) return;
    const words = ["imhoq", "canning", "digital", "growth", "team", "work", "smart", "bazar"];
    const w = words[Math.floor(Math.random() * words.length)];
    const n = Math.floor(1000 + Math.random() * 9000);
    input.value = `${w}@${n}`;
    input.focus();
    input.select();
    navigator.clipboard?.writeText(input.value).catch(() => {});
  };
  return (
    <button type="button" onClick={gen} className="mt-1.5 rounded-lg border border-(--crm-border) bg-(--crm-surface2) px-3 py-1.5 text-xs font-bold text-(--crm-ink)">
      Generate password (copy hoye jabe)
    </button>
  );
}
