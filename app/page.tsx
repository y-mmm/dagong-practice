"use client";

import { useEffect, useMemo, useState } from "react";
import { deviceProfile } from "@/lib/profile";
import { ResumeDialog, usePracticeSession } from "@/lib/practice-session";

type Kind = "WRITING" | "READING" | "KATAKANA";
type View = "home" | "list" | "overview" | "mistakes";
type Question = { vocabularyId?: string; courseQuestionId?: string; source: "AUTO" | "COURSE"; lesson: number; kind: Kind; prompt: string; stem: string; options: string[] };
type Overview = { total: number; covered: number; attempts: number; correct: number; mistakes: number };
type Feedback = { isCorrect: boolean; correctAnswer: string; explanation: string };
type PracticeSession = { questions: Question[]; index: number; choice: string | null; feedback: Feedback | null; correctCount: number };
type Vocabulary = { id: string; lesson: number; surface: string; reading: string; meaning: string; category: string; questionTypes: { writing: boolean; reading: boolean; katakana: boolean } };
type CoursePoint = { id: string; lesson: number; position: number; focusTerm: string; focusReading: string; focusMeaning: string };
type Mistake = { id: string; scope: "vocabulary" | "course"; targetId: string; targetKind: string; lesson: number; kindLabel: string; prompt: string; stem: string; options: string[] | null; selected: string; correctAnswer: string; wrongCount: number; attemptedAt: string };

const lessons = [44, 45, 46, 47, 48, 49, 50];
const letters = ["A", "B", "C", "D"];
const modes: { key: Kind; title: string; detail: string }[] = [
  { key: "READING", title: "汉字 → 平假名", detail: "看汉字，选择读音" },
  { key: "WRITING", title: "平假名 → 汉字", detail: "看读音，选择汉字" },
  { key: "KATAKANA", title: "片假名习题", detail: "片假名与情境填空" },
];

export default function Home() {
  const [view, setView] = useState<View>("home");
  const [selectedLessons, setSelectedLessons] = useState<number[]>(lessons);
  const [selectedKinds, setSelectedKinds] = useState<Kind[]>(["READING", "WRITING", "KATAKANA"]);
  const [questionCount, setQuestionCount] = useState("20");
  const [allPractice, setAllPractice] = useState(false);
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [vocabulary, setVocabulary] = useState<Vocabulary[]>([]);
  const [coursePoints, setCoursePoints] = useState<CoursePoint[]>([]);
  const [mistakes, setMistakes] = useState<Mistake[]>([]);
  const [mistakeLesson, setMistakeLesson] = useState<number | "all">("all");
  const [mistakeQuestionCount, setMistakeQuestionCount] = useState("20");
  const [mistakeAllPractice, setMistakeAllPractice] = useState(false);
  const [catalogLesson, setCatalogLesson] = useState<number | "all">("all");
  const [catalogQuery, setCatalogQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [mistakesLoading, setMistakesLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const session = usePracticeSession<PracticeSession>("dagong-vocabulary-session", questions.length && !finished ? { questions, index, choice, feedback, correctCount } : null);
  const deviceId = useMemo(() => (typeof window === "undefined" ? "" : deviceProfile("zongri-practice-device")), []);

  const refreshOverview = async () => {
    try {
      const response = await fetch(`/api/overview?deviceId=${deviceId}`);
      if (response.ok) setOverview(await response.json());
    } catch { /* shown only after an action requires the database */ }
  };
  const loadVocabulary = async () => {
    if (vocabulary.length || catalogLoading) return;
    setCatalogLoading(true);
    try {
      const [response, courseResponse] = await Promise.all([fetch("/api/vocabulary"), fetch("/api/course-vocabulary")]);
      if (!response.ok || !courseResponse.ok) throw new Error("词表加载失败。");
      const [wordData, courseData] = await Promise.all([response.json(), courseResponse.json()]);
      setVocabulary(wordData.items); setCoursePoints(courseData.items);
    } catch (error) { setMessage(error instanceof Error ? error.message : "词表加载失败。"); }
    finally { setCatalogLoading(false); }
  };
  const loadMistakes = async () => {
    setMistakesLoading(true);
    try {
      const response = await fetch(`/api/mistakes?deviceId=${deviceId}`);
      if (!response.ok) throw new Error("错题加载失败。");
      setMistakes((await response.json()).items);
    } catch (error) { setMessage(error instanceof Error ? error.message : "错题加载失败。"); }
    finally { setMistakesLoading(false); }
  };
  const removeMistake = async (item: Mistake) => {
    try {
      const response = await fetch("/api/mistakes", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deviceId, scope: item.scope, targetId: item.targetId, targetKind: item.targetKind }) });
      if (!response.ok) throw new Error("删除错题失败。");
      setMistakes((current) => current.filter((mistake) => mistake.id !== item.id));
      void refreshOverview();
    } catch (error) { setMessage(error instanceof Error ? error.message : "删除错题失败。"); }
  };
  useEffect(() => { void refreshOverview(); }, []);
  useEffect(() => { const requested = new URLSearchParams(window.location.search).get('view'); if (requested === 'list' || requested === 'overview' || requested === 'mistakes') setView(requested); }, []);
  useEffect(() => { if (view !== "home") void loadVocabulary(); }, [view]);
  useEffect(() => { if (view === "mistakes") void loadMistakes(); }, [view]);

  const navigate = (next: View) => { if (next === "home" && view !== "home") session.offer(); setView(next); setQuestions([]); setFinished(false); setMessage(null); };
  const toggleLesson = (lesson: number) => setSelectedLessons((current) => current.includes(lesson) ? current.filter((item) => item !== lesson) : [...current, lesson]);
  const toggleKind = (kind: Kind) => setSelectedKinds((current) => current.includes(kind) ? current.filter((item) => item !== kind) : [...current, kind]);
  const start = async ({ lessonsScope = selectedLessons, kindsScope = selectedKinds, onlyMistakes = mistakesOnly, requestedCount = questionCount, practiceAll = allPractice, returnToHome = false }: { lessonsScope?: number[]; kindsScope?: Kind[]; onlyMistakes?: boolean; requestedCount?: string; practiceAll?: boolean; returnToHome?: boolean } = {}) => {
    if (!lessonsScope.length || !kindsScope.length) { setMessage("请至少选择一个课次和一种题型。"); return; }
    const parsedCount = Math.max(1, Math.min(1000, Number(requestedCount) || 20));
    setLoading(true); setMessage(null);
    try {
      const params = new URLSearchParams({ lessons: lessonsScope.join(","), kinds: kindsScope.join(","), count: practiceAll ? "all" : String(parsedCount), deviceId, mode: onlyMistakes ? "mistakes" : "all" });
      const response = await fetch(`/api/practice?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "题目加载失败。");
      setQuestions(data.questions); setIndex(0); setChoice(null); setFeedback(null); setCorrectCount(0); setFinished(false); if (returnToHome) setView("home");
    } catch (error) { setMessage(error instanceof Error ? error.message : "题目加载失败。"); }
    finally { setLoading(false); }
  };
  const submit = async (selected: string) => {
    if (feedback || !questions[index]) return;
    setChoice(selected);
    try {
      const response = await fetch("/api/attempts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ deviceId, vocabularyId: questions[index].vocabularyId, courseQuestionId: questions[index].courseQuestionId, kind: questions[index].kind, selected }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "提交失败。");
      setFeedback(result); if (result.isCorrect) setCorrectCount((value) => value + 1); void refreshOverview();
    } catch (error) { setMessage(error instanceof Error ? error.message : "提交失败。"); setChoice(null); }
  };
  const next = () => {
    if (index + 1 >= questions.length) { session.discard(); setFinished(true); return; }
    setIndex((value) => value + 1); setChoice(null); setFeedback(null);
  };

  const practicing = questions.length > 0 && !finished;
  const current = questions[index];
  const lessonItems = catalogLesson === "all" ? vocabulary : vocabulary.filter((word) => word.lesson === catalogLesson);
  const catalogItems = lessonItems.filter((word) => {
    const keyword = catalogQuery.trim().toLowerCase();
    if (!keyword) return true;
    return [word.surface, word.reading, word.meaning, word.category].join(" ").toLowerCase().includes(keyword);
  });
  const questionItems = lessonItems.filter((word) => word.questionTypes.writing || word.questionTypes.reading || word.questionTypes.katakana);
  const totalQuestions = vocabulary.reduce((sum, word) => sum + Number(word.questionTypes.writing) + Number(word.questionTypes.reading) + Number(word.questionTypes.katakana), 0);
  const typeCount = (type: keyof Vocabulary["questionTypes"]) => vocabulary.filter((word) => word.questionTypes[type]).length;

  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={() => navigate("home")}>大工刷题</button>
      <nav aria-label="科目导航">
        <p className="nav-caption">科目</p>
        <div className="subject-group active japanese-group">
          <button className="subject-link" onClick={() => navigate("home")}>综合日语3</button>
          <div className="subject-subnav">
            <p className="nav-section-label">单词</p>
            <button className={view === "home" ? "nav-item active" : "nav-item"} onClick={() => navigate("home")}>单词练习</button>
            <button className={view === "list" ? "nav-item active" : "nav-item"} onClick={() => navigate("list")}>单词表</button>
            <button className={view === "overview" ? "nav-item active" : "nav-item"} onClick={() => navigate("overview")}>单词题目总览</button>
            <button className={view === "mistakes" ? "nav-item active" : "nav-item"} onClick={() => navigate("mistakes")}>单词错题本</button>
            <p className="nav-section-label">语法</p>
            <a className="nav-item" href="/grammar">语法练习</a>
            <a className="nav-item" href="/grammar?view=overview">语法题目总览</a>
            <a className="nav-item" href="/grammar?view=mistakes">语法错题本</a>
          </div>
        </div>
        <a className="subject-link" href="/innovation">创造性思维与创新方法</a>
      <a className="subject-link" href="/mayuan">马克思主义基本原理</a></nav>
    </aside>
    <main className="workspace">
      <header className="topbar"><div><p className="eyebrow">综合日语3 · 单词</p><h1>{view === "list" ? "单词表" : view === "overview" ? "题目总览" : view === "mistakes" ? "错题本" : "单词刷题"}</h1></div>{overview && <p className="coverage">已练 <strong>{overview.covered}</strong> / {overview.total} 词</p>}</header>
      {message && <div className="notice" role="alert">{message}<button onClick={() => setMessage(null)} aria-label="关闭提示">×</button></div>}
      {view === "home" && !practicing && !finished && <section className="setup" aria-labelledby="setup-title">
        <div className="setup-heading"><h2 id="setup-title">开始练习</h2></div>
        <fieldset><legend>选择课次</legend><div className="choice-grid lessons">{lessons.map((lesson) => <label key={lesson} className={selectedLessons.includes(lesson) ? "selected" : ""}><input type="checkbox" checked={selectedLessons.includes(lesson)} onChange={() => toggleLesson(lesson)} />第 {lesson} 课</label>)}</div></fieldset>
        <fieldset><legend>选择题型</legend><div className="mode-list">{modes.map((mode) => <label key={mode.key} className={selectedKinds.includes(mode.key) ? "selected" : ""}><input type="checkbox" checked={selectedKinds.includes(mode.key)} onChange={() => toggleKind(mode.key)} /><span><strong>{mode.title}</strong><small>{mode.detail}</small></span></label>)}</div></fieldset>
        <fieldset><legend>题量</legend><div className="quantity-row"><label className="quantity-input">题数<input type="number" min="1" max="1000" value={questionCount} disabled={allPractice} onChange={(event) => setQuestionCount(event.target.value)} /></label><button className={allPractice ? "count selected" : "count"} onClick={() => setAllPractice((value) => !value)}>全部练习</button></div><p className="source-note">已导入可回看的学习通词汇小测，组卷时优先出现；其余词条由课后生词自动补全。</p>{overview && overview.mistakes > 0 && <label className="mistake-toggle"><input type="checkbox" checked={mistakesOnly} onChange={() => setMistakesOnly((value) => !value)} />只练错题（{overview.mistakes}）</label>}</fieldset>
        <button className="primary" onClick={() => start()} disabled={loading}>{loading ? "正在组卷…" : "开始练习"}</button>
      </section>}
      {view === "home" && practicing && current && <section className="paper" aria-live="polite">
        <div className="paper-meta"><span>第 {current.lesson} 课{current.source === "COURSE" && " · 学习通词汇小测"}</span><span>{index + 1} / {questions.length}</span></div><div className="progress"><i style={{ width: `${((index + 1) / questions.length) * 100}%` }} /></div>
        <p className="section-kicker">{current.prompt}</p><h2 className="question-stem">{current.stem}</h2>
        <div className="answers">{current.options.map((option, optionIndex) => { const selected = choice === option; const isCorrect = feedback?.correctAnswer === option; const className = ["answer", selected ? "chosen" : "", feedback && isCorrect ? "right" : "", feedback && selected && !feedback.isCorrect ? "wrong" : ""].filter(Boolean).join(" "); return <button key={`${option}-${optionIndex}`} className={className} onClick={() => submit(option)} disabled={Boolean(feedback)}><b>{letters[optionIndex]}</b><span>{option}</span></button>; })}</div>
        {feedback && <div className={feedback.isCorrect ? "feedback correct" : "feedback incorrect"}><p><strong>{feedback.isCorrect ? "回答正确" : "回答错误"}</strong>{!feedback.isCorrect && <>　正确答案：{feedback.correctAnswer}</>}</p><p>{feedback.explanation}</p><button className="primary" onClick={next}>{index + 1 === questions.length ? "查看结果" : "下一题"}</button></div>}
      </section>}
      {view === "home" && finished && <section className="result"><p className="section-kicker">本次练习完成</p><h2>{correctCount} <span>/ {questions.length}</span></h2><p>正确率 {questions.length ? Math.round((correctCount / questions.length) * 100) : 0}%</p><button className="primary" onClick={() => { setQuestions([]); setFinished(false); void refreshOverview(); }}>返回主页</button></section>}
      {view === "list" && <><CoursePointCatalog loading={catalogLoading} items={coursePoints} lesson={catalogLesson} /><Catalog title="课后生词表" note={`第 44–50 课 · 当前收录 ${vocabulary.length} 词`} loading={catalogLoading} items={catalogItems} lesson={catalogLesson} setLesson={setCatalogLesson} query={catalogQuery} setQuery={setCatalogQuery} /></>}
      {view === "overview" && <section className="catalog"><div className="summary-grid"><div><strong>{vocabulary.length}</strong><span>词条</span></div><div><strong>{totalQuestions + 40}</strong><span>题目</span></div><div><strong>40</strong><span>学习通词汇题</span></div><div><strong>{typeCount("reading")}</strong><span>汉字 → 平假名</span></div><div><strong>{typeCount("writing")}</strong><span>平假名 → 汉字</span></div><div><strong>{typeCount("katakana")}</strong><span>片假名题</span></div></div><Catalog title="题目明细（课后生词自动题）" loading={catalogLoading} items={questionItems} lesson={catalogLesson} setLesson={setCatalogLesson} showTypes /></section>}
      {view === "mistakes" && <MistakeBook loading={mistakesLoading} items={mistakes} lesson={mistakeLesson} setLesson={setMistakeLesson} count={mistakeQuestionCount} setCount={setMistakeQuestionCount} all={mistakeAllPractice} setAll={setMistakeAllPractice} loadingPractice={loading} onDelete={removeMistake} onPractice={() => { const scope = mistakeLesson === "all" ? lessons : [mistakeLesson]; setSelectedLessons(scope); void start({ lessonsScope: scope, onlyMistakes: true, requestedCount: mistakeQuestionCount, practiceAll: mistakeAllPractice, returnToHome: true }); }} />}
    </main>
    {session.pending && <ResumeDialog onDiscard={session.discard} onResume={() => { const saved = session.pending; if (saved && Array.isArray(saved.questions) && saved.questions.length && Number.isInteger(saved.index) && saved.index >= 0 && saved.index < saved.questions.length) { setQuestions(saved.questions); setIndex(saved.index); setChoice(saved.choice); setFeedback(saved.feedback); setCorrectCount(saved.correctCount); setFinished(false); setView("home"); } session.resume(); }} />}
  </div>;
}

function MistakeBook({ loading, items, lesson, setLesson, count, setCount, all, setAll, loadingPractice, onDelete, onPractice }: { loading: boolean; items: Mistake[]; lesson: number | "all"; setLesson: (lesson: number | "all") => void; count: string; setCount: (count: string) => void; all: boolean; setAll: (all: boolean) => void; loadingPractice: boolean; onDelete: (item: Mistake) => void; onPractice: () => void }) {
  if (loading) return <section className="catalog"><p className="empty">正在加载…</p></section>;
  if (!items.length) return <section className="catalog empty-state"><h2>暂无错题</h2><p>完成练习后，答错的具体题目会显示在这里。</p></section>;
  const filtered = lesson === "all" ? items : items.filter((item) => item.lesson === lesson);
  return <section className="catalog mistake-book"><div className="catalog-head"><h2>错题本</h2><span>{filtered.length} 题</span></div><p className="catalog-note">错题会持续保留；只有点击“删除此错题”才会移出。</p><div className="filter-row" aria-label="按课次筛选错题"><button className={lesson === "all" ? "filter active" : "filter"} onClick={() => setLesson("all")}>全部</button>{lessons.map((item) => <button key={item} className={lesson === item ? "filter active" : "filter"} onClick={() => setLesson(item)}>第 {item} 课</button>)}</div>{filtered.length ? <><div className="mistake-practice-controls"><label className="quantity-input">再练题数<input type="number" min="1" max={filtered.length} value={Math.min(filtered.length, Math.max(1, Number(count) || 20))} disabled={all} onChange={(event) => setCount(event.target.value)} /></label><button className={all ? "count selected" : "count"} onClick={() => setAll(!all)}>全部练习（{filtered.length}）</button><button className="secondary" onClick={onPractice} disabled={loadingPractice}>{loadingPractice ? "正在组卷…" : "开始错题再练"}</button></div><div className="mistake-cards">{filtered.map((item) => <article key={item.id} className="mistake-card"><p className="section-kicker">第 {item.lesson} 课 · {item.kindLabel} · 累计错 {item.wrongCount} 次</p><h3><small>{item.prompt}</small>{item.stem}</h3>{item.options && <div className="mistake-options">{item.options.map((option) => <p key={option} className={option === item.correctAnswer ? "right-text" : option === item.selected ? "wrong-text" : ""}>{option}</p>)}</div>}<p><span className="wrong-text">最近错答：{item.selected}</span><span className="right-text">正确答案：{item.correctAnswer}</span></p><button className="delete-mistake" onClick={() => onDelete(item)}>删除此错题</button></article>)}</div></> : <p className="empty">本课暂无错题。</p>}</section>;
}

function Catalog({ title, note, loading, items, lesson, setLesson, query, setQuery, showTypes = false }: { title: string; note?: string; loading: boolean; items: Vocabulary[]; lesson: number | "all"; setLesson: (value: number | "all") => void; query?: string; setQuery?: (value: string) => void; showTypes?: boolean }) {
  return <section className="catalog">
    <div className="catalog-head"><h2>{title}</h2><span>{items.length} 项</span></div>
    {note && <p className="catalog-note">{note}</p>}
    {setQuery && <label className="catalog-search"><span>检索</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="日语、读音或中文释义" aria-label="检索单词" /></label>}
    <div className="filter-row">
      <button className={lesson === "all" ? "filter active" : "filter"} onClick={() => setLesson("all")}>全部</button>
      {lessons.map((item) => <button key={item} className={lesson === item ? "filter active" : "filter"} onClick={() => setLesson(item)}>第 {item} 课</button>)}
    </div>
    {loading ? <p className="empty">正在加载…</p> : !items.length ? <p className="empty">没有找到匹配的单词。</p> : <div className="table-wrap"><table>
      <thead><tr><th>课次</th><th>单词</th><th>读音</th><th>释义</th>{showTypes && <th>题型</th>}</tr></thead>
      <tbody>{items.map((word) => <tr key={word.id}>
        <td>{word.lesson}</td><td>{word.surface}</td><td>{word.reading}</td><td>{word.meaning}</td>
        {showTypes && <td className="type-tags">{word.questionTypes.reading && <span>读音</span>}{word.questionTypes.writing && <span>汉字</span>}{word.questionTypes.katakana && <span>片假名</span>}</td>}
      </tr>)}</tbody>
    </table></div>}
  </section>;
}

function CoursePointCatalog({ loading, items, lesson }: { loading: boolean; items: CoursePoint[]; lesson: number | "all" }) {
  const filtered = lesson === "all" ? items : items.filter((item) => item.lesson === lesson);
  return <section className="catalog course-points">
    <div className="catalog-head"><h2>学习通词汇小测考点</h2><span>{filtered.length} 项</span></div>
    <p className="catalog-note">保留小测中出现的活用形、简略形与实际考法；完整规范词条见下方课后生词表。</p>
    {loading ? <p className="empty">正在加载…</p> : <div className="table-wrap"><table><thead><tr><th>课次</th><th>考点词</th><th>读音</th><th>释义</th></tr></thead><tbody>{filtered.map((item) => <tr key={item.id}><td>{item.lesson}</td><td>{item.focusTerm}</td><td>{item.focusReading}</td><td>{item.focusMeaning}</td></tr>)}</tbody></table></div>}
  </section>;
}
