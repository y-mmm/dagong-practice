"use client";

import { useEffect, useMemo, useState } from "react";
import { deviceProfile } from "@/lib/profile";
import { ResumeDialog, usePracticeSession } from "@/lib/practice-session";

type Mode = "SINGLE" | "MULTIPLE";
type View = "practice" | "mistakes" | "overview" | "memorize";
type Question = { id: string; source: string; sourceName: string; chapter: number; position: number; selectionMode: Mode; stem: string; options: string[] };
type CatalogQuestion = Question & { correctAnswers: string[] };
type Feedback = { isCorrect: boolean; correctAnswers: string[]; explanation: string };
type PracticeSession = { questions: Question[]; index: number; selected: string[]; feedback: Feedback | null; correct: number; available: number | null };
type Mistake = { id: string; targetId: string; source: string; chapter: number; position: number; selectionMode: Mode; stem: string; options: string[]; selected: string[]; correctAnswers: string[]; wrongCount: number };

const chapters = Array.from({ length: 6 }, (_, index) => index);
const letters = ["A", "B", "C", "D", "E", "F"];

export default function InnovationPage() {
  const [catalog, setCatalog] = useState<CatalogQuestion[]>([]);
  const [catalogChapter, setCatalogChapter] = useState<number | "all">("all");
  const [search, setSearch] = useState("");
  const [memoryIndex, setMemoryIndex] = useState(0);
  const [view, setView] = useState<View>("practice");
  const [selectedChapters, setSelectedChapters] = useState<number[]>(chapters);
  const [count, setCount] = useState("20");
  const [all, setAll] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [mistakeChapter, setMistakeChapter] = useState<number | "all">("all");
  const [loading, setLoading] = useState(false);
  const [mistakesLoading, setMistakesLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [finished, setFinished] = useState(false);
  const [available, setAvailable] = useState<number | null>(null);
  const session = usePracticeSession<PracticeSession>("dagong-mayuan-session", questions.length && !finished ? { questions, index, selected, feedback, correct, available } : null);
  const deviceId = useMemo(() => (typeof window === "undefined" ? "" : deviceProfile("mayuan-practice-device")), []);
  const current = questions[index];
  const practicing = questions.length > 0 && !finished;

  const loadMistakes = async () => {
    setMistakesLoading(true);
    try {
      const response = await fetch(`/api/mayuan/mistakes?deviceId=${deviceId}`);
      if (!response.ok) throw new Error("错题加载失败。");
      setMistakes((await response.json()).items);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "错题加载失败。");
    } finally {
      setMistakesLoading(false);
    }
  };
  const removeMistake = async (item: Mistake) => {
    try {
      const response = await fetch("/api/mayuan/mistakes", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deviceId, targetId: item.targetId }) });
      if (!response.ok) throw new Error("删除错题失败。");
      setMistakes((current) => current.filter((mistake) => mistake.id !== item.id));
    } catch (error) { setMessage(error instanceof Error ? error.message : "删除错题失败。"); }
  };

  useEffect(() => { if (view === "mistakes") void loadMistakes(); }, [view]);

  useEffect(() => { if ((view === "overview" || view === "memorize") && !catalog.length) fetch("/api/mayuan/catalog").then(r => { if (!r.ok) throw new Error(); return r.json(); }).then(d => setCatalog(d.items)).catch(() => setMessage("题目加载失败，请重试。")); }, [view, catalog.length]);
  const filteredCatalog = catalog.filter(q => (catalogChapter === "all" || q.chapter === catalogChapter) && `${q.stem} ${q.options.join(" ")}`.toLowerCase().includes(search.trim().toLowerCase()));
  const navigate = (next: View) => {
    if (next === "practice" && view !== "practice") session.offer();
    setView(next); setQuestions([]); setFinished(false); setFeedback(null); setMessage(null);
  };
  const toggleChapter = (chapter: number) => setSelectedChapters((items) => items.includes(chapter) ? items.filter((item) => item !== chapter) : [...items, chapter]);
  const start = async (mistakesOnly = false, chapterScope = selectedChapters) => {
    if (!chapterScope.length) { setMessage("请至少选择一个章节。"); return; }
    setLoading(true); setMessage(null);
    try {
      const params = new URLSearchParams({
        chapters: chapterScope.join(","), count: all ? "all" : String(Math.min(500, Math.max(1, Number(count) || 20))), deviceId,
        ...(mistakesOnly ? { mistakes: "1" } : {}),
      });
      const response = await fetch(`/api/mayuan/practice?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "题目加载失败。");
      if (!data.items.length) throw new Error(mistakesOnly ? "所选章节暂无错题可练。" : "所选章节暂无题目。");
      setAvailable(data.available); setQuestions(data.items); setIndex(0); setSelected([]); setFeedback(null); setCorrect(0); setFinished(false); setView("practice");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "题目加载失败。");
    } finally {
      setLoading(false);
    }
  };
  const choose = (option: string) => {
    if (!current || feedback) return;
    setSelected((items) => current.selectionMode === "SINGLE" ? [option] : items.includes(option) ? items.filter((item) => item !== option) : [...items, option]);
  };
  const submit = async () => {
    if (!current || !selected.length || feedback) return;
    try {
      const response = await fetch("/api/mayuan/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deviceId, questionId: current.id, selected }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "提交失败。");
      setFeedback(data); if (data.isCorrect) setCorrect((value) => value + 1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "提交失败。");
    }
  };
  const next = () => {
    if (index + 1 >= questions.length) { session.discard(); setFinished(true); return; }
    setIndex((value) => value + 1); setSelected([]); setFeedback(null);
  };

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="/">大工刷题</a>
      <nav aria-label="科目导航">
        <p className="nav-caption">科目</p>
        <a className="subject-link" href="/">综合日语3</a>
        <a className="subject-link" href="/innovation">创造性思维与创新方法</a>
        <div className="subject-group active">
          <button className="subject-link" onClick={() => navigate("practice")}>马克思主义基本原理</button>
          <div className="subject-subnav">
            <button className={view === "practice" ? "nav-item active" : "nav-item"} onClick={() => navigate("practice")}>章节练习</button>
            <button className={view === "overview" ? "nav-item active" : "nav-item"} onClick={() => navigate("overview")}>题目总览</button>
            <button className={view === "memorize" ? "nav-item active" : "nav-item"} onClick={() => { setSearch(""); setMemoryIndex(0); navigate("memorize"); }}>背题模式</button>
            <button className={view === "mistakes" ? "nav-item active" : "nav-item"} onClick={() => navigate("mistakes")}>错题本{mistakes.length ? ` · ${mistakes.length}` : ""}</button>
          </div>
        </div>
      </nav>
    </aside>
    <main className="workspace">
      <header className="topbar"><div><p className="eyebrow">马克思主义基本原理</p><h1>{view === "mistakes" ? "错题本" : view === "overview" ? "题目总览" : view === "memorize" ? "背题模式" : "章节刷题"}</h1></div><p className="coverage">{available ? <>当前范围 <strong>{available}</strong> 题</> : "机考题库"}</p></header>
      {message && <div className="notice" role="alert">{message}<button onClick={() => setMessage(null)} aria-label="关闭提示">×</button></div>}
      {view === "practice" && !practicing && !finished && <section className="setup"><div className="setup-heading"><h2>开始练习</h2></div><fieldset><legend>选择章节</legend><div className="choice-grid lessons">{chapters.map((chapter) => <label key={chapter} className={selectedChapters.includes(chapter) ? "selected" : ""}><input type="checkbox" checked={selectedChapters.includes(chapter)} onChange={() => toggleChapter(chapter)} />{chapter === 0 ? "绪论" : chapter === 5 ? "复习试卷" : `第 ${chapter} 章`}</label>)}</div></fieldset><fieldset><legend>题量</legend><div className="quantity-row"><label className="quantity-input">题数<input type="number" min="1" max="500" value={count} disabled={all} onChange={(event) => setCount(event.target.value)} /></label><button className={all ? "count selected" : "count"} onClick={() => setAll((value) => !value)}>全部练习</button></div><p className="source-note">题目来自马原机考题库及复习试卷；多选题需选全正确答案。</p></fieldset><button className="primary" onClick={() => start()} disabled={loading}>{loading ? "正在组卷…" : "开始练习"}</button></section>}
      {view === "practice" && practicing && current && <section className="paper innovation-paper"><div className="paper-meta"><span>{current.sourceName} · {current.chapter === 0 ? "绪论" : current.chapter === 5 ? "复习试卷" : `第 ${current.chapter} 章`} · 第 {current.chapter < 5 && current.position > 100 ? current.position - 100 : current.position} 题 · {current.selectionMode === "MULTIPLE" ? "多选题" : "单选题"}</span><span>{index + 1} / {questions.length}</span></div><div className="progress"><i style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div><p className="section-kicker">{current.selectionMode === "MULTIPLE" ? "多选题：请选择所有正确答案。" : "单选题：请选择一个最合适的答案。"}</p><h2 className="question-stem chinese-stem">{current.stem}</h2><div className="answers">{current.options.map((option, optionIndex) => { const chosen = selected.includes(option); const right = feedback?.correctAnswers.includes(option); const className = ["answer", chosen ? "chosen" : "", feedback && right ? "right" : "", feedback && chosen && !right ? "wrong" : ""].filter(Boolean).join(" "); return <button key={option} className={className} onClick={() => choose(option)} disabled={Boolean(feedback)}><b>{letters[optionIndex]}</b><span>{option}</span></button>; })}</div>{!feedback && <button className="primary submit-answer" disabled={!selected.length} onClick={submit}>提交答案</button>}{feedback && <div className={feedback.isCorrect ? "feedback correct" : "feedback incorrect"}><p><strong>{feedback.isCorrect ? "回答正确" : "回答错误"}</strong>{!feedback.isCorrect && <>　正确答案：{feedback.correctAnswers.join("、")}</>}</p><p>{feedback.explanation}</p><button className="primary" onClick={next}>{index + 1 === questions.length ? "查看结果" : "下一题"}</button></div>}</section>}
      {view === "practice" && finished && <section className="result"><p className="section-kicker">本次练习完成</p><h2>{correct} <span>/ {questions.length}</span></h2><p>正确率 {questions.length ? Math.round((correct / questions.length) * 100) : 0}%</p><button className="primary" onClick={() => { setQuestions([]); setFinished(false); }}>返回开始</button></section>}
      {(view === "overview" || view === "memorize") && <section className="catalog"><div className="catalog-head"><h2>{view === "overview" ? "题目总览" : "背题模式"}</h2><span>{filteredCatalog.length} 题</span></div><div className="filter-row"><button className={catalogChapter === "all" ? "filter active" : "filter"} onClick={() => {setCatalogChapter("all");setMemoryIndex(0);}}>全部</button>{chapters.map(c => <button key={c} className={catalogChapter === c ? "filter active" : "filter"} onClick={() => {setCatalogChapter(c);setMemoryIndex(0);}}>{c === 0 ? "绪论" : c === 5 ? "复习试卷" : `第 ${c} 章`}</button>)}</div>{view === "overview" && <label className="catalog-search"><span>搜索</span><input value={search} onChange={e => setSearch(e.target.value)} placeholder="搜索题目或选项" /></label>}{view === "memorize" && filteredCatalog.length > 0 && <div className="quantity-row"><button className="count" disabled={memoryIndex === 0} onClick={() => setMemoryIndex(i => Math.max(0, i - 1))}>上一题</button><span>{Math.min(memoryIndex + 1, filteredCatalog.length)} / {filteredCatalog.length}</span><button className="count" disabled={memoryIndex >= filteredCatalog.length - 1} onClick={() => setMemoryIndex(i => Math.min(filteredCatalog.length - 1, i + 1))}>下一题</button></div>}<div className="mistake-cards">{(view === "overview" ? filteredCatalog : filteredCatalog.slice(memoryIndex, memoryIndex + 1)).map(q => <article className="mistake-card" key={q.id}><p className="section-kicker">{q.sourceName} · {q.chapter === 0 ? "绪论" : q.chapter === 5 ? "复习试卷" : `第 ${q.chapter} 章`} · {q.selectionMode === "MULTIPLE" ? "多选题" : "单选题"}</p><h3>{q.stem}</h3><div className="mistake-options">{q.options.map((option, i) => <p className={view === "memorize" && q.correctAnswers.includes(option) ? "right-text" : ""} key={i}>{letters[i]}．{option}</p>)}</div>{view === "memorize" && <p className="right-text">正确答案：{q.correctAnswers.join("、")}</p>}</article>)}</div>{!filteredCatalog.length && <p className="empty">暂无匹配题目。</p>}</section>}
      {view === "mistakes" && <InnovationMistakeBook loading={mistakesLoading} items={mistakes} chapter={mistakeChapter} setChapter={setMistakeChapter} count={count} setCount={setCount} all={all} setAll={setAll} loadingPractice={loading} onDelete={removeMistake} onPractice={() => { const scope = mistakeChapter === "all" ? selectedChapters : [mistakeChapter]; if (mistakeChapter !== "all") setSelectedChapters(scope); void start(true, scope); }} />}
    </main>
    {session.pending && <ResumeDialog onDiscard={session.discard} onResume={() => { const saved = session.pending; if (saved && Array.isArray(saved.questions) && saved.questions.length && Number.isInteger(saved.index) && saved.index >= 0 && saved.index < saved.questions.length) { setQuestions(saved.questions); setIndex(saved.index); setSelected(saved.selected); setFeedback(saved.feedback); setCorrect(saved.correct); setAvailable(saved.available); setFinished(false); setView("practice"); } session.resume(); }} />}
  </div>;
}

function InnovationMistakeBook({ loading, items, chapter, setChapter, count, setCount, all, setAll, loadingPractice, onDelete, onPractice }: { loading: boolean; items: Mistake[]; chapter: number | "all"; setChapter: (chapter: number | "all") => void; count: string; setCount: (count: string) => void; all: boolean; setAll: (all: boolean) => void; loadingPractice: boolean; onDelete: (item: Mistake) => void; onPractice: () => void }) {
  if (loading) return <section className="catalog"><p className="empty">正在加载…</p></section>;
  if (!items.length) return <section className="catalog empty-state"><h2>暂无错题</h2><p>完成章节练习后，答错的题目会出现在这里。</p></section>;
  const filtered = chapter === "all" ? items : items.filter((item) => item.chapter === chapter);
  return <section className="catalog innovation-mistakes"><div className="catalog-head"><h2>错题本</h2><span>{filtered.length} 题</span></div><p className="catalog-note">错题会持续保留；只有点击“删除此错题”才会移出。</p><div className="filter-row" aria-label="按章节筛选错题"><button className={chapter === "all" ? "filter active" : "filter"} onClick={() => setChapter("all")}>全部</button>{chapters.map((item) => <button key={item} className={chapter === item ? "filter active" : "filter"} onClick={() => setChapter(item)}>{item === 0 ? "绪论" : item === 5 ? "复习试卷" : `第 ${item} 章`}</button>)}</div>{filtered.length ? <><div className="mistake-practice-controls"><label className="quantity-input">再练题数<input type="number" min="1" max={filtered.length} value={Math.min(filtered.length, Math.max(1, Number(count) || 20))} disabled={all} onChange={(event) => setCount(event.target.value)} /></label><button className={all ? "count selected" : "count"} onClick={() => setAll(!all)}>全部练习（{filtered.length}）</button><button className="secondary" onClick={onPractice} disabled={loadingPractice}>{loadingPractice ? "正在组卷…" : "开始错题再练"}</button></div><div className="mistake-cards">{filtered.map((item) => <article key={item.id} className="mistake-card"><p className="section-kicker">{item.source} · {item.chapter === 0 ? "绪论" : item.chapter === 5 ? "复习试卷" : `第 ${item.chapter} 章`} · 第 {item.chapter < 5 && item.position > 100 ? item.position - 100 : item.position} 题 · {item.selectionMode === "MULTIPLE" ? "多选题" : "单选题"} · 累计错 {item.wrongCount} 次</p><h3>{item.stem}</h3><div className="mistake-options">{item.options.map((option, optionIndex) => <p key={option} className={[item.correctAnswers.includes(option) ? "right-text" : "", item.selected.includes(option) && !item.correctAnswers.includes(option) ? "wrong-text" : ""].filter(Boolean).join(" ")}>{letters[optionIndex]}．{option}</p>)}</div><p><span className="wrong-text">最近错答：{item.selected.join("、")}</span><span className="right-text">正确答案：{item.correctAnswers.join("、")}</span></p><button className="delete-mistake" onClick={() => onDelete(item)}>删除此错题</button></article>)}</div></> : <p className="empty">本章暂无错题。</p>}</section>;
}
