'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { MEMORY_PAIRS, QUIZ, WORD_CHALLENGES, type Language } from '@/data/crossingData';
import { COPY } from '@/lib/copy';
import { MARKERS, type MarkerId } from '@/lib/journey';
import { Icon } from '@/components/experience/Icons';
import type { FamilyMode } from '@/components/experience/Story';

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

const answerBase = 'flex w-full items-center gap-3 border px-4 py-3 text-left text-[15px] font-medium transition-colors duration-150 disabled:cursor-default';
const answerIdle = 'border-ink/20 bg-bg hover:border-ink hover:bg-bg2';
const answerCorrect = 'border-[#2f9e6b] bg-[#2f9e6b]/15';
const answerWrong = 'border-[#d1432f] bg-[#d1432f]/12';
const answerDim = 'border-ink/10 bg-bg text-ink2';

export function FamilyBreak({ language, onClose, initialMode = 'trivia', found }: { language: Language; onClose: () => void; initialMode?: FamilyMode; found: MarkerId[] }) {
  const [mode, setMode] = useState<FamilyMode>(initialMode);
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
  const dialog = useRef<HTMLElement>(null);
  const item = QUIZ[question];
  const complete = matched.length === MEMORY_PAIRS.length;
  const revealed = answer !== null;
  const c = COPY[language];
  const t = language === 'fr' ? {
    kicker: 'HORS CONNEXION', title: 'Pause en famille', close: 'Fermer', challenge: 'Quiz', memory: 'Paires', words: 'Mots express', hunt: 'Repères', points: 'pts', q: 'QUESTION', next: 'Question suivante', fact: 'Le saviez-vous ?', right: 'Bonne réponse !', wrong: 'Pas tout à fait.', revealedTitle: 'Réponse', choose: 'Choisissez une réponse', show: 'Afficher la réponse', correctIs: 'Bonne réponse', intro: 'Faits vérifiés sur le tunnel sous la Manche et LeShuttle.', huntIntro: 'Retournez les cartes et reliez chaque indice à sa paire.', moves: 'coups', best: 'Meilleur score', restart: 'Rejouer', done: 'Bravo, toutes les paires sont trouvées !', instructions: 'Associez les lieux, le train et la traversée.', wordIntro: 'Trouvez la traduction avant la fin du compte à rebours.', stars: 'étoiles', seconds: 'secondes', target: 'Traduction', hidden: 'Carte cachée', sources: 'FAITS VÉRIFIÉS AUPRÈS DE', again: 'Recommencer le quiz', markerIntro: 'Six repères brillent dans le décor pendant la traversée. Touchez-les pour les collecter.', toFind: 'À trouver', offline: 'disponible au retour du réseau',
  } : {
    kicker: 'OFFLINE', title: 'Family break', close: 'Close', challenge: 'Quiz', memory: 'Pairs', words: 'Word sprint', hunt: 'Markers', points: 'pts', q: 'QUESTION', next: 'Next question', fact: 'Did you know?', right: 'Correct!', wrong: 'Not quite.', revealedTitle: 'Answer', choose: 'Choose an answer', show: 'Show answer', correctIs: 'Correct answer', intro: 'Checked facts about the Channel Tunnel and LeShuttle.', huntIntro: 'Flip the cards and match each clue with its pair.', moves: 'moves', best: 'Best score', restart: 'Play again', done: 'Brilliant, you found every pair!', instructions: 'Match the places, the train and the crossing.', wordIntro: 'Find the translation before the countdown ends.', stars: 'stars', seconds: 'seconds', target: 'Translation', hidden: 'Hidden card', sources: 'FACTS CHECKED AGAINST', again: 'Restart quiz', markerIntro: 'Six markers glow in the scenery during the crossing. Tap them to collect them.', toFind: 'To find', offline: 'available when the signal returns',
  };

  useEffect(() => {
    try {
      setBestScore(Number(localStorage.getItem(HIGH_SCORE_KEY)) || 0);
      setScore(Number(localStorage.getItem(CHALLENGE_SCORE_KEY)) || 0);
      setWordStars(Number(localStorage.getItem(WORD_STARS_KEY)) || 0);
    } catch { /* Keep the activity playable without storage. */ }
    setTiles(makeTiles(language));
  }, [language]);

  // Modal behaviour: focus inside, Escape closes, focus returns to the opener.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && dialog.current) {
        const items = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]'));
        if (!items.length) return;
        if (e.shiftKey && document.activeElement === items[0]) { e.preventDefault(); items[items.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === items[items.length - 1]) { e.preventDefault(); items[0].focus(); }
      }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); opener?.focus(); };
  }, [onClose]);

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
  const online = typeof navigator === 'undefined' || navigator.onLine;
  const tab = (active: boolean) => `min-h-[44px] flex-1 px-3 text-[14px] font-semibold transition-colors duration-150 ${active ? 'bg-ink text-bg' : 'text-ink2 hover:text-ink'}`;
  const pill = 'num shrink-0 border border-ink/25 px-2.5 py-1 text-[12px] font-semibold';
  const tabs: [FamilyMode, string][] = [['trivia', t.challenge], ['memory', t.memory], ['words', t.words], ['hunt', t.hunt]];

  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#07080a]/60 backdrop-blur-sm sm:items-center sm:p-6" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }} data-lenis-prevent>
    <section ref={dialog} className="max-h-[94vh] w-full max-w-2xl overflow-y-auto border border-ink/15 bg-bg p-5 text-ink sm:p-7" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
      <div className="flex items-start justify-between gap-4">
        <div><span className="label">{t.kicker}</span><h2 id="quiz-title" className="display mt-2 text-[clamp(2rem,5vw,2.8rem)]">{t.title}</h2></div>
        <button className="grid h-11 w-11 place-items-center border border-ink/20 transition-colors hover:border-ink" onClick={onClose} aria-label={t.close}><Icon name="close" className="h-4 w-4" /></button>
      </div>
      <div className="mt-5 flex border border-ink/20 p-1" role="tablist" aria-label={t.title}>
        {tabs.map(([id, label]) => <button key={id} role="tab" aria-selected={mode === id} className={tab(mode === id)} onClick={() => setMode(id)}>{label}</button>)}
      </div>

      {mode === 'trivia' ? <div className="mt-5" role="tabpanel">
        <div className="flex items-center justify-between gap-3 text-[14px] text-ink2"><p>{t.intro}</p><span className={pill}>{score} {t.points}</span></div>
        <div className="mt-4 flex gap-1" aria-hidden="true">{QUIZ.map((q, i) => <span key={q.id} className={`h-1 flex-1 ${i < question ? 'bg-ink' : i === question ? 'bg-accent' : 'bg-ink/15'}`} />)}</div>
        <p className="label mt-3 flex justify-between"><span>{t.q} {question + 1} / {QUIZ.length}</span><span>{revealed ? '' : t.choose}</span></p>
        <h3 className="mt-2 text-[21px] font-bold leading-snug tracking-tight">{item.question[language]}</h3>
        <div className="mt-4 grid gap-2">{item.options[language].map((option, index) => {
          const isCorrect = index === item.answer;
          const state = !revealed ? answerIdle : isCorrect ? answerCorrect : answer === index ? answerWrong : answerDim;
          return <button key={`${question}-${option}`} disabled={revealed} onClick={() => choose(index)} className={`${answerBase} ${state}`}>
            <span className={`num grid h-7 w-7 shrink-0 place-items-center text-[12px] font-bold ${revealed && isCorrect ? 'bg-[#2f9e6b] text-white' : revealed && answer === index ? 'bg-[#d1432f] text-white' : 'bg-ink text-bg'}`}>{revealed && isCorrect ? <Icon name="check" className="h-4 w-4" /> : revealed && answer === index ? <Icon name="close" className="h-3.5 w-3.5" /> : String.fromCharCode(65 + index)}</span>
            <span className="flex-1">{option}</span>
          </button>;
        })}</div>
        {!revealed && <button className="btn-line mt-3" onClick={() => setAnswer(-1)}>{t.show}</button>}
        {revealed && <div className="mt-4 border-l-4 border-accent bg-bg2 p-4" role="status" aria-live="polite">
          <p className="text-[15px] font-bold">{answer === item.answer ? t.right : answer === -1 ? t.revealedTitle : t.wrong}</p>
          <p className="mt-2 text-[14px]"><span className="label">{t.correctIs}</span><br /><strong className="text-[18px]">{item.headline[language]}</strong></p>
          <p className="mt-3 border-t border-ink/15 pt-3 text-[14px] leading-relaxed text-ink2"><span className="mr-1 font-bold text-ink">{t.fact}</span>{item.fact[language]}</p>
        </div>}
        <button className="btn mt-4 w-full disabled:cursor-not-allowed disabled:opacity-40" disabled={!revealed} onClick={lastQuestion ? restartQuiz : nextQuestion}>{lastQuestion ? t.again : t.next}<Icon name="arrowR" className="h-4 w-4" /></button>
      </div> : mode === 'memory' ? <div className="mt-5" role="tabpanel">
        <div className="flex items-center justify-between gap-3 text-[14px] text-ink2"><p>{t.huntIntro}</p><span className={pill}>{progress}</span></div>
        <div className="label mt-3 flex justify-between"><span>{t.best}: {bestScore || '—'} {bestScore ? t.moves : ''}</span><span>{moves} {t.moves}</span></div>
        <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">{tiles.map((tile) => {
          const isRevealed = flipped.includes(tile.key) || matched.includes(tile.pair);
          const isMatched = matched.includes(tile.pair);
          return <button key={tile.key} className={`flex min-h-[80px] items-center justify-center border p-2 text-center text-[14px] font-semibold transition-colors duration-150 ${isMatched ? 'border-[#2f9e6b] bg-[#2f9e6b]/15' : isRevealed ? 'border-ink bg-bg2' : 'border-ink/15 bg-ink text-bg hover:bg-ink/85'}`} onClick={() => flip(tile)} aria-label={isRevealed ? tile.label : t.hidden} aria-pressed={isRevealed}>
            {isRevealed ? tile.label : <Icon name="tunnel" className="h-6 w-6 opacity-60" />}
          </button>;
        })}</div>
        <p className="mt-3 text-center text-[14px] text-ink2" role="status">{complete ? t.done : t.instructions}</p>
        <button className="btn mt-4 w-full" onClick={restartHunt}>{t.restart}</button>
      </div> : mode === 'words' ? <div className="mt-5" role="tabpanel">
        <div className="flex items-center justify-between gap-3 text-[14px] text-ink2"><p>{t.wordIntro}</p><span className={pill}>{wordStars} {t.stars}</span></div>
        <div className="relative mt-4 h-1.5 bg-ink/15" role="timer" aria-label={`${wordTime} ${t.seconds}`}><span className="block h-full bg-accent transition-[width] duration-1000 ease-linear" style={{ width: `${(wordTime / 15) * 100}%` }} /></div>
        <p className="label mt-3 flex justify-between"><span>{t.target} · {sourceLanguage.toUpperCase()} → {targetLanguage.toUpperCase()}</span><span>{wordTime}s</span></p>
        <h3 className="display mt-2 text-[clamp(2.2rem,6vw,3.2rem)]">{word[sourceLanguage]}</h3>
        <div className="mt-4 grid gap-2">{wordOptions.map((option, index) => {
          const isCorrect = option.index === wordCorrect;
          const state = wordAnswer === null ? answerIdle : isCorrect ? answerCorrect : wordAnswer === index ? answerWrong : answerDim;
          return <button key={`${wordIndex}-${option.index}`} disabled={wordAnswer !== null} onClick={() => {
            setWordAnswer(index);
            if (isCorrect) setWordStars((value) => {
              const nextStars = value + 1;
              try { localStorage.setItem(WORD_STARS_KEY, String(nextStars)); } catch { /* Keep this round playable without storage. */ }
              return nextStars;
            });
          }} className={`${answerBase} ${state}`}><span className="num grid h-7 w-7 place-items-center bg-ink text-[12px] font-bold text-bg">{String.fromCharCode(65 + index)}</span><span className="flex-1">{option.label}</span>{wordAnswer !== null && isCorrect && <Icon name="check" className="h-4 w-4" />}</button>;
        })}</div>
        {wordAnswer !== null && <div className="mt-4 border-l-4 border-accent bg-bg2 p-3 text-[14px] font-semibold" role="status">{wordAnswer >= 0 && wordOptions[wordAnswer]?.index === wordCorrect ? `${t.right} +1` : `${t.wrong} ${word[targetLanguage]}`}</div>}
        <button className="btn mt-4 w-full disabled:cursor-not-allowed disabled:opacity-40" disabled={wordAnswer === null} onClick={() => { setWordIndex((value) => value + 1); setWordAnswer(null); }}>{t.next}<Icon name="arrowR" className="h-4 w-4" /></button>
      </div> : <div className="mt-5" role="tabpanel">
        <div className="flex items-center justify-between gap-3 text-[14px] text-ink2"><p>{t.markerIntro}</p><span className={pill}>{found.length}/{MARKERS.length}</span></div>
        <ol className="mt-4 grid gap-px bg-ink/15">
          {MARKERS.map((m, i) => {
            const got = found.includes(m.id);
            const [title, fact] = c.markers[m.id];
            return <li key={m.id} className="flex gap-4 bg-bg p-4">
              <span className={`num grid h-9 w-9 shrink-0 place-items-center text-[13px] font-bold ${got ? 'bg-accent text-onaccent' : 'border border-dashed border-ink/40 text-ink2'}`}>{got ? <Icon name="check" className="h-4 w-4" /> : i + 1}</span>
              <div className="min-w-0">
                <p className="text-[16px] font-bold">{got ? title : `${t.toFind} · ${c.clue}`}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-ink2">{got ? fact : c.clues[m.id]}</p>
              </div>
            </li>;
          })}
        </ol>
      </div>}
      <div className="label mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-ink/15 pt-4 !text-[10px]"><span>{t.sources}</span>
        {online ? <><a className="underline underline-offset-2" href="https://www.leshuttle.com/uk-en/discover/why-choose-leshuttle/build/the-channel-tunnel" target="_blank" rel="noreferrer">LeShuttle</a><a className="underline underline-offset-2" href="https://www.getlinkgroup.com/en/our-group/eurotunnel/channel-tunnel/" target="_blank" rel="noreferrer">Getlink</a></> : <span>LeShuttle · Getlink · {t.offline}</span>}
      </div>
    </section>
  </div>;
}
