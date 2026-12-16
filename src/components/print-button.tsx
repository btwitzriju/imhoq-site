"use client";
export function PrintButton() {
  return <button onClick={() => window.print()} className="btn no-print">Print or save as PDF</button>;
}
