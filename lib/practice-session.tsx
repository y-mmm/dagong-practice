"use client";

import { useEffect, useState } from "react";

export function usePracticeSession<T>(key: string, snapshot: T | null) {
  const [pending, setPending] = useState<T | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved) setPending(JSON.parse(saved) as T);
    } catch { /* Ignore invalid or unavailable browser storage. */ }
    setReady(true);
  }, [key]);

  useEffect(() => {
    if (!ready || pending || !snapshot) return;
    try { localStorage.setItem(key, JSON.stringify(snapshot)); } catch { /* Storage may be unavailable. */ }
  }, [key, ready, pending, snapshot]);

  const discard = () => {
    try { localStorage.removeItem(key); } catch { /* Storage may be unavailable. */ }
    setPending(null);
  };
  const offer = () => {
    try { const saved = localStorage.getItem(key); if (saved) setPending(JSON.parse(saved) as T); } catch { /* Ignore invalid storage. */ }
  };
  return { pending, resume: () => setPending(null), discard, offer };
}

export function ResumeDialog({ onResume, onDiscard }: { onResume: () => void; onDiscard: () => void }) {
  return <div className="dialog-backdrop"><section className="resume-dialog" role="dialog" aria-modal="true" aria-labelledby="resume-title">
    <h2 id="resume-title">继续上次练习？</h2>
    <p>发现一份尚未完成的练习。</p>
    <div className="dialog-actions"><button className="count" onClick={onDiscard}>重新开始</button><button className="primary" onClick={onResume}>继续练习</button></div>
  </section></div>;
}
