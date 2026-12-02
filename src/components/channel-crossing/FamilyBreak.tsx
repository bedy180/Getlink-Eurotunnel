'use client';

import { useEffect, useMemo, useState } from 'react';
import { MEMORY_PAIRS, QUIZ, WORD_CHALLENGES, type Language } from '@/data/crossingData';

type Mode = 'hunt' | 'trivia' | 'words';
type Tile = { key: string; pair: string; label: string };
const HIGH_SCORE_KEY = 'channel-crossing-memory-best-v1';
const CHALLENGE_SCORE_KEY = 'channel-crossing-quiz-score-v2';
const WORD_STARS_KEY = 'channel-crossing-word-stars-v1';

function makeTiles(language: Language): Tile[] {
  return MEMORY_PAIRS.flatMap((pair) => [
    { key: `${pair.id}-a`, pair: pair.id, label: pair.label[language] },
    { key: `${pair.id}-b`, pair: pair.id, label: pair.match[language] },
  ]).sort(() => Math.random() - 0.5);
}

const answerBase = 'group flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-[15px] font-medium transition disabled:cursor-default';
const answerIdle = 'border-cyan-300/15 bg-white/[0.04] text-slate-100 hover:border-cyan-300/50 hover:bg-cyan-300/10';
const answerCorrect = 'border-emerald-400 bg-emerald-400/20 text-emerald-50 shadow-[0_0_0_1px_rgba(52,211,153,.5),0_0_24px_rgba(52,211,153,.25)]';
const answerWrong = 'border-rose-400/70 bg-rose-500/15 text-rose-100';
const answerDim = 'border-white/5 bg-white/[0.02] text-slate-400';
const primaryBtn = 'inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-teal-300 px-5 py-3 text-sm font-bold text-slate-950 shadow-glow transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40';
const ghostBtn = 'inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-300/30 px-4 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-300/10 disabled:cursor-not-allowed disabled:opacity-40';

export function FamilyBreak({ language, onClose }: { language: Language; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('trivia');
  const [question, setQuestion] = useState(0);
  const [score, setScore] = useState(0);
  // `answer` is the chosen option, or -1 when the answer was revealed without choosing.
  const [answer, setAnswer] = useState<number | null>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [flipped, setFlipped] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [bestScore, setBestScore] = useState(0);
  const [wordIndex, setWordIndex] = useState(0);
  const [wordAnswer, setWordAnswer] = useState<number | null>(null);
  const [wordTime, setWordTime] = useState(15);
  const [wordStars, setWordStars] = useState(0);
  const item = QUIZ[question];
  const complete = matched.length === MEMORY_PAIRS.length;
  const revealed = answer !== null;
  const t = language === 'fr' ? {
    kicker: 'À VOUS DE JOUER', title: 'Une pause en famille', close: 'Fermer', challenge: 'Quiz du tunnel', hunt: 'Chasse aux paires', words: 'Mots express', points: 'pts', q: 'QUESTION', next: 'Question suivante', fact: 'Le saviez-vous ?', right: 'Bonne réponse !', wrong: 'Pas tout à fait !', revealedTitle: 'Réponse', choose: 'Choisissez une réponse', show: 'Afficher la réponse', correctIs: 'Bonne réponse', intro: 'Faits vérifiés sur le tunnel sous la Manche et LeShuttle.', huntIntro: 'Retournez les cartes et reliez chaque indice à sa paire.', moves: 'coups', best: 'Meilleur score', restart: 'Rejouer', done: 'Bravo, toutes les paires retrouvées !', instructions: 'Associez les lieux, le train et la traversée.', wordIntro: 'Trouvez la traduction avant la fin du compte à rebours.', stars: 'étoiles', seconds: 'secondes', target: 'Traduction', hidden: 'Carte cachée', sources: 'FAITS VÉRIFIÉS AUPRÈS DE', again: 'Recommencer le quiz', finish: 'Voir le bilan', final: 'Quiz terminé !'
  } : {
    kicker: 'YOUR TURN', title: 'Family break', close: 'Close', challenge: 'Tunnel quiz', hunt: 'Memory match', words: 'Word sprint', points: 'pts', q: 'QUESTION', next: 'Next question', fact: 'Did you know?', right: 'Correct!', wrong: 'Not quite!', revealedTitle: 'Answer', choose: 'Choose an answer', show: 'Show answer', correctIs: 'Correct answer', intro: 'Verified facts about the Channel Tunnel and LeShuttle.', huntIntro: 'Flip the cards and match each clue with its pair.', moves: 'moves', best: 'Best score', restart: 'Play again', done: 'Brilliant, you found every pair!', instructions: 'Match the places, the train and the crossing.', wordIntro: 'Find the translation before the countdown ends.', stars: 'stars', seconds: 'seconds', target: 'Translation', hidden: 'Hidden card', sources: 'FACTS CHECKED AGAINST', again: 'Restart quiz', finish: 'See results', final: 'Quiz complete!'
  };

  useEffect(() => {
    try {
      setBestScore(Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0);
      setScore(Number(localStorage.getItem(CHALLENGE_SCORE_KEY)) || 0);
      setWordStars(Number(localStorage.getItem(WORD_STARS_KEY)) || 0);
    } catch { /* Keep the activity playable without storage. */ }
    setTiles(makeTiles(language));
  }, [language]);

  useEffect(() => {
    if (mode !== 'words' || wordAnswer !== null) return;
    setWordTime(15);
    const timer = window.setInterval(() => setWordTime((value) => {
      if (value <= 1) { setWordAnswer(-1); return 0; }
      return value - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [mode, wordAnswer, wordIndex]);

  const saveScore = (value: number) => {
    try { localStorage.setItem(CHALLENGE_SCORE_KEY, String(value)); } catch { /* Current session score remains available. */ }
  };
  const choose = (index: number) => {
    if (revealed) return;
    setAnswer(index);
    if (index === item.answer) setScore((value) => { saveScore(value + 1); return value + 1; });
  };
  const nextQuestion = () => { setQuestion((current) => (current + 1) % QUIZ.length); setAnswer(null); };
  const restartQuiz = () => { setScore(0); saveScore(0); setQuestion(0); setAnswer(null); };
  const restartHunt = () => { setTiles(makeTiles(language)); setFlipped([]); setMatched([]); setMoves(0); };
  const flip = (tile: Tile) => {
    if (flipped.length === 2 || flipped.includes(tile.key) || matched.includes(tile.pair)) return;
    const next = [...flipped, tile.key];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((count) => count + 1);
      const first = tiles.find((candidate) => candidate.key === next[0]);
      if (first?.pair === tile.pair) {
        const nextMatched = [...matched, tile.pair];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === MEMORY_PAIRS.length) {
          const roundMoves = moves + 1;
          const nextBest = bestScore === 0 ? roundMoves : Math.min(bestScore, roundMoves);
          setBestScore(nextBest);
          try { localStorage.setItem(HIGH_SCORE_KEY, String(nextBest)); } catch { /* In-memory score still works. */ }
        }
      } else {
        window.setTimeout(() => setFlipped((current) => current.length === 2 ? [] : current), 850);
      }
    }
  };

  const progress = useMemo(() => `${matched.length}/${MEMORY_PAIRS.length}`, [matched.length]);
  const word = WORD_CHALLENGES[wordIndex % WORD_CHALLENGES.length];
  const sourceLanguage = wordIndex % 2 === 0 ? 'fr' : 'en';
  const targetLanguage = sourceLanguage === 'fr' ? 'en' : 'fr';
  const wordOptions = useMemo(() => {
    const correctIndex = wordIndex % WORD_CHALLENGES.length;
    const indices = [correctIndex, (correctIndex + 1) % WORD_CHALLENGES.length, (correctIndex + 3) % WORD_CHALLENGES.length, (correctIndex + 5) % WORD_CHALLENGES.length];
    if (wordIndex % 3 === 1) indices.reverse();
    return indices.map((index) => ({ index, label: WORD_CHALLENGES[index][targetLanguage] }));
  }, [targetLanguage, wordIndex]);
  const wordCorrect = wordIndex % WORD_CHALLENGES.length;
  const lastQuestion = question === QUIZ.length - 1;
  const tab = (active: boolean) => `flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition ${active ? 'bg-cyan-300 text-slate-950 shadow-glow' : 'text-slate-300 hover:bg-white/10'}`;

  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-cyan-300/20 bg-gradient-to-b from-[#0d2440] to-[#07111f] p-5 text-slate-100 shadow-[0_30px_120px_rgba(0,0,0,.7)] sm:rounded-3xl sm:p-7" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
      <div className="flex items-start justify-between gap-4">
        <div><span className="font-mono text-[11px] tracking-[.25em] text-cyan-300">{t.kicker}</span><h2 id="quiz-title" className="mt-1 text-2xl font-extrabold sm:text-3xl">{t.title}</h2></div>
        <button className="grid h-10 w-10 place-items-center rounded-full border border-white/15 text-xl text-slate-300 transition hover:bg-white/10" onClick={onClose} aria-label={t.close}>×</button>
      </div>
      <div className="mt-5 flex gap-1 rounded-xl border border-white/10 bg-black/25 p-1" role="tablist" aria-label={t.title}>
        <button role="tab" aria-selected={mode === 'trivia'} className={tab(mode === 'trivia')} onClick={() => setMode('trivia')}>🌊 {t.challenge}</button>
        <button role="tab" aria-selected={mode === 'hunt'} className={tab(mode === 'hunt')} onClick={() => setMode('hunt')}>🧩 {t.hunt}</button>
        <button role="tab" aria-selected={mode === 'words'} className={tab(mode === 'words')} onClick={() => setMode('words')}>🔤 {t.words}</button>
      </div>

      {mode === 'trivia' ? <div className="mt-5">
        <div className="flex items-center justify-between gap-3 text-sm text-slate-300"><p>{t.intro}</p><span className="shrink-0 rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 font-mono text-xs font-bold text-amber-200">✦ {score} {t.points}</span></div>
        <div className="mt-4 flex gap-1" aria-hidden="true">{QUIZ.map((q, i) => <span key={q.id} className={`h-1.5 flex-1 rounded-full ${i < question ? 'bg-cyan-300' : i === question ? 'bg-cyan-300/70' : 'bg-white/10'}`} />)}</div>
        <p className="mt-3 flex justify-between font-mono text-[11px] tracking-widest text-cyan-300/80"><span>{t.q} {question + 1} / {QUIZ.length}</span><span>{revealed ? '' : t.choose}</span></p>
        <h3 className="mt-2 text-xl font-bold leading-snug sm:text-[22px]">{item.question[language]}</h3>
        <div className="mt-4 grid gap-2.5">{item.options[language].map((option, index) => {
          const isCorrect = index === item.answer;
          const state = !revealed ? answerIdle : isCorrect ? answerCorrect : answer === index ? answerWrong : answerDim;
          return <button key={`${question}-${option}`} disabled={revealed} onClick={() => choose(index)} className={`${answerBase} ${state}`}>
            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg font-mono text-xs font-bold ${revealed && isCorrect ? 'bg-emerald-400 text-slate-950' : revealed && answer === index ? 'bg-rose-400 text-slate-950' : 'bg-white/10 text-cyan-200'}`}>{revealed && isCorrect ? '✓' : revealed && answer === index ? '✕' : String.fromCharCode(65 + index)}</span>
            <span className="flex-1">{option}</span>
          </button>;
        })}</div>
        {!revealed && <button className={`${ghostBtn} mt-3`} onClick={() => setAnswer(-1)}>👁 {t.show}</button>}
        {revealed && <div className={`mt-4 rounded-2xl border p-4 ${answer === item.answer ? 'border-emerald-400/50 bg-emerald-400/10' : answer === -1 ? 'border-cyan-300/40 bg-cyan-300/10' : 'border-amber-300/40 bg-amber-300/10'}`} role="status" aria-live="polite">
          <p className="text-sm font-extrabold">{answer === item.answer ? `✅ ${t.right}` : answer === -1 ? `💡 ${t.revealedTitle}` : `❌ ${t.wrong}`}</p>
          <p className="mt-2 text-sm text-slate-200"><span className="font-mono text-[11px] tracking-widest text-emerald-300">{t.correctIs.toUpperCase()}</span><br /><strong className="text-lg text-emerald-200">{item.headline[language]}</strong></p>
          <p className="mt-3 border-t border-white/10 pt-3 text-sm leading-relaxed text-slate-200"><span className="mr-1 font-bold text-cyan-200">{t.fact}</span>{item.fact[language]}</p>
        </div>}
        <div className="mt-4 flex gap-2">
          <button className={`${primaryBtn} flex-1`} disabled={!revealed} onClick={lastQuestion ? restartQuiz : nextQuestion}>{lastQuestion ? t.again : t.next}<span>{lastQuestion ? '↻' : '→'}</span></button>
        </div>
      </div> : mode === 'hunt' ? <div className="mt-5">
        <div className="flex items-center justify-between gap-3 text-sm text-slate-300"><p>{t.huntIntro}</p><span className="shrink-0 rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 font-mono text-xs font-bold text-amber-200">{progress}</span></div>
        <div className="mt-3 flex justify-between font-mono text-xs text-slate-400"><span>✦ {t.best}: <strong className="text-slate-200">{bestScore || '—'} {bestScore ? t.moves : ''}</strong></span><span>{moves} {t.moves}</span></div>
        <div className="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4">{tiles.map((tile) => {
          const isRevealed = flipped.includes(tile.key) || matched.includes(tile.pair);
          const isMatched = matched.includes(tile.pair);
          return <button key={tile.key} className={`flex min-h-[78px] items-center justify-center rounded-xl border p-2 text-center text-sm font-semibold transition ${isMatched ? 'border-emerald-400 bg-emerald-400/15 text-emerald-100' : isRevealed ? 'border-cyan-300 bg-cyan-300/15 text-cyan-50' : 'border-white/10 bg-white/[0.04] text-cyan-300/60 hover:border-cyan-300/40'}`} onClick={() => flip(tile)} aria-label={isRevealed ? tile.label : t.hidden} aria-pressed={isRevealed}>
            {isRevealed ? tile.label : <span className="text-2xl">✳</span>}
          </button>;
        })}</div>
        <p className="mt-3 text-center text-sm text-slate-300">{complete ? t.done : t.instructions}</p>
        <button className={`${primaryBtn} mt-4 w-full`} onClick={restartHunt}>{t.restart}<span>↻</span></button>
      </div> : <div className="mt-5">
        <div className="flex items-center justify-between gap-3 text-sm text-slate-300"><p>{t.wordIntro}</p><span className="shrink-0 rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 font-mono text-xs font-bold text-amber-200">✦ {wordStars} {t.stars}</span></div>
        <div className="relative mt-4 h-3 overflow-hidden rounded-full bg-white/10" aria-label={`${wordTime} ${t.seconds}`}><span className="block h-full rounded-full bg-gradient-to-r from-amber-300 to-cyan-300 transition-all duration-1000 ease-linear" style={{ width: `${(wordTime / 15) * 100}%` }} /></div>
        <p className="mt-3 flex justify-between font-mono text-[11px] tracking-widest text-cyan-300/80"><span>{t.target} · {sourceLanguage.toUpperCase()} → {targetLanguage.toUpperCase()}</span><span>{wordTime}s</span></p>
        <h3 className="mt-2 text-3xl font-extrabold">{word[sourceLanguage]}</h3>
        <div className="mt-4 grid gap-2.5">{wordOptions.map((option, index) => {
          const isCorrect = option.index === wordCorrect;
          const state = wordAnswer === null ? answerIdle : isCorrect ? answerCorrect : wordAnswer === index ? answerWrong : answerDim;
          return <button key={`${wordIndex}-${option.index}`} disabled={wordAnswer !== null} onClick={() => {
            setWordAnswer(index);
            if (isCorrect) setWordStars((value) => {
              const nextStars = value + 1;
              try { localStorage.setItem(WORD_STARS_KEY, String(nextStars)); } catch { /* Keep this round playable without storage. */ }
              return nextStars;
            });
          }} className={`${answerBase} ${state}`}><span className="grid h-7 w-7 place-items-center rounded-lg bg-white/10 font-mono text-xs font-bold text-cyan-200">{String.fromCharCode(65 + index)}</span><span className="flex-1">{option.label}</span>{wordAnswer !== null && isCorrect && <b>✓</b>}</button>;
        })}</div>
        {wordAnswer !== null && <div className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3 text-sm font-semibold" role="status">{wordAnswer >= 0 && wordOptions[wordAnswer]?.index === wordCorrect ? `⭐ ${t.right} +1` : `${t.wrong} · ${word[targetLanguage]}`}</div>}
        <button className={`${primaryBtn} mt-4 w-full`} disabled={wordAnswer === null} onClick={() => { setWordIndex((value) => value + 1); setWordAnswer(null); }}>{t.next}<span>→</span></button>
      </div>}
      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 pt-4 font-mono text-[10px] tracking-widest text-slate-400"><span>{t.sources}</span><a className="text-cyan-300 underline-offset-2 hover:underline" href="https://www.leshuttle.com/uk-en/discover/why-choose-leshuttle/build/the-channel-tunnel" target="_blank" rel="noreferrer">LeShuttle · {language === 'fr' ? 'Tunnel sous la Manche' : 'Channel Tunnel'}</a><a className="text-cyan-300 underline-offset-2 hover:underline" href="https://www.getlinkgroup.com/en/our-group/eurotunnel/channel-tunnel/" target="_blank" rel="noreferrer">Getlink / Eurotunnel · {language === 'fr' ? 'Infrastructures' : 'Infrastructure'}</a></div>
    </section>
  </div>;
}
