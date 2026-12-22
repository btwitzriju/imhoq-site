"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Same 0.5s fade-up everywhere: sections/cards reveal as they scroll into view.
export function ScrollReveal() {
  const path = usePathname();
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>(
      "main section, main .card, main figure, main details, footer > div > div"
    )).filter((el) => !el.classList.contains("fade-up") && !el.closest(".fade-up"));
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add("revealed"); io.unobserve(e.target); }
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    const seen = new Map<Element, number>();
    for (const el of els) {
      el.classList.add("reveal");
      const parent = el.parentElement ?? document.body;
      const i = seen.get(parent) ?? 0; seen.set(parent, i + 1);
      el.style.transitionDelay = `${Math.min(i, 4) * 0.08}s`; // gentle stagger
      io.observe(el);
    }
    return () => io.disconnect();
  }, [path]);
  return null;
}
