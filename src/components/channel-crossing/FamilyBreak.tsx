'use client';

import { useEffect, useMemo, useState } from 'react';
import { MEMORY_PAIRS, QUIZ, WORD_CHALLENGES, type Language } from '@/data/crossingData';

type Mode = 'hunt' | 'trivia' | 'words';
type Tile = { key: string; pair: string; label: string };
const HIGH_SCORE_KEY = 'channel-crossing-memory-best-v1';
const CHALLENGE_SCORE_KEY = 'channel-crossing-challenge-score-v1';
const WORD_STARS_KEY = 'channel-crossing-word-stars-v1';

function makeTiles(language: Language): Tile[] {
  return MEMORY_PAIRS.flatMap((pair) => [
    { key: `${pair.id}-a`, pair: pair.id, label: pair.label[language] },
    { key: `${pair.id}-b`, pair: pair.id, label: pair.match[language] },
  ]).sort(() => Math.random() - 0.5);
}

export function FamilyBreak({ language, onClose }: { language: Language; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>('trivia');
  const [question, setQuestion] = useState(0);
  const [score, setScore] = useState(0);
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
  const t = language === 'fr' ? {
    kicker: 'À VOUS DE JOUER', title: 'Une pause en famille', close: 'Fermer', challenge: 'Défi bilingue', hunt: 'Chasse aux paires', words: 'Mots express', points: 'points', q: 'QUESTION', next: 'Question suivante', fact: 'Le saviez-vous ?', right: 'Bien joué !', wrong: 'Pas tout à fait !', choose: 'Choisissez une réponse', intro: 'Questions sur le tunnel, la mer et la culture franco-britannique.', huntIntro: 'Retournez les cartes et reliez chaque indice à sa paire.', moves: 'coups', best: 'Meilleur score', restart: 'Rejouer', done: 'Bravo, toutes les paires retrouvées !', instructions: 'Associez les lieux, le train et la traversée.', wordIntro: 'Trouvez la traduction avant la fin du compte à rebours.', stars: 'étoiles', seconds: 'secondes', target: 'Traduction'
  } : {
    kicker: 'YOUR TURN', title: 'Family break', close: 'Close', challenge: 'Family trivia', hunt: 'Memory match', words: 'Word sprint', points: 'points', q: 'QUESTION', next: 'Next question', fact: 'Did you know?', right: 'Well done!', wrong: 'Not quite!', choose: 'Choose an answer', intro: 'Questions about the tunnel, the sea and French-British culture.', huntIntro: 'Flip the cards and match each clue with its pair.', moves: 'moves', best: 'Best score', restart: 'Play again', done: 'Brilliant, you found every pair!', instructions: 'Match the places, the train and the crossing.', wordIntro: 'Find the translation before the countdown ends.', stars: 'stars', seconds: 'seconds', target: 'Translation'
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

  const nextQuestion = () => {
    setQuestion((current) => (current + 1) % QUIZ.length);
    setAnswer(null);
  };
  const restartHunt = () => {
    setTiles(makeTiles(language)); setFlipped([]); setMatched([]); setMoves(0);
  };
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

  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="quiz-card family-card" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
      <div className="quiz-top"><div><span className="eyebrow">{t.kicker}</span><h2 id="quiz-title">{t.title}</h2></div><button className="icon-button" onClick={onClose} aria-label={t.close}>×</button></div>
      <div className="family-tabs" role="tablist" aria-label={t.title}>
        <button role="tab" aria-selected={mode === 'hunt'} className={mode === 'hunt' ? 'active-tab' : ''} onClick={() => setMode('hunt')}>🧩 {t.hunt}</button>
        <button role="tab" aria-selected={mode === 'trivia'} className={mode === 'trivia' ? 'active-tab' : ''} onClick={() => setMode('trivia')}>🌊 {t.challenge}</button>
        <button role="tab" aria-selected={mode === 'words'} className={mode === 'words' ? 'active-tab' : ''} onClick={() => setMode('words')}>🔤 {t.words}</button>
      </div>
      {mode === 'trivia' ? <>
        <div className="family-intro-row"><p>{t.intro}</p><span className="score-pill">✦ {score} {t.points}</span></div>
        <p className="quiz-count"><span>{t.q} {question + 1} / {QUIZ.length}</span><span>{t.choose}</span></p>
        <h3 className="quiz-question">{item.question[language]}</h3>
        <div className="answer-list">{item.options[language].map((option, index) => <button key={`${question}-${option}`} disabled={answer !== null} onClick={() => { setAnswer(index); if (index === item.answer) setScore((value) => { const nextScore = value + 1; try { localStorage.setItem(CHALLENGE_SCORE_KEY, String(nextScore)); } catch { /* Current session score remains available. */ } return nextScore; }); }} className={`answer ${answer === index ? (index === item.answer ? 'answer-correct' : 'answer-wrong') : ''} ${answer !== null && index === item.answer ? 'answer-correct' : ''}`}><span>{String.fromCharCode(65 + index)}</span>{option}{answer !== null && index === item.answer && <b>✓</b>}</button>)}</div>
        {answer !== null && <div className="fact-box"><strong>{answer === item.answer ? t.right : t.wrong}</strong><p><span>{t.fact}</span> {item.fact[language]}</p></div>}
        <button className="button-primary quiz-next" disabled={answer === null} onClick={nextQuestion}>{t.next}<span>→</span></button>
      </> : mode === 'hunt' ? <>
        <div className="family-intro-row"><p>{t.huntIntro}</p><span className="score-pill">{progress}</span></div>
        <div className="hunt-scoreline"><span>✦ {t.best}: <strong>{bestScore || '—'} {bestScore ? t.moves : ''}</strong></span><span>{moves} {t.moves}</span></div>
        <div className="memory-grid">{tiles.map((tile) => {
          const revealed = flipped.includes(tile.key) || matched.includes(tile.pair);
          return <button key={tile.key} className={`memory-tile ${revealed ? 'memory-revealed' : ''} ${matched.includes(tile.pair) ? 'memory-matched' : ''}`} onClick={() => flip(tile)} aria-label={revealed ? tile.label : language === 'fr' ? 'Carte cachée' : 'Hidden card'} aria-pressed={revealed}>
            {revealed ? <><span>{tile.label}</span><i>{matched.includes(tile.pair) ? '✓' : '✦'}</i></> : <span className="tile-back">✳</span>}
          </button>;
        })}</div>
        <p className="hunt-footnote">{complete ? t.done : t.instructions}</p>
        <button className="button-primary quiz-next" onClick={restartHunt}>{t.restart}<span>↻</span></button>
      </> : <>
        <div className="family-intro-row"><p>{t.wordIntro}</p><span className="score-pill">✦ {wordStars} {t.stars}</span></div>
        <div className="word-timer" aria-label={`${wordTime} ${t.seconds}`}><span style={{ width: `${(wordTime / 15) * 100}%` }}></span><b>{wordTime}s</b></div>
        <p className="quiz-count"><span>{t.target} · {sourceLanguage.toUpperCase()} → {targetLanguage.toUpperCase()}</span><span>{wordIndex + 1}</span></p>
        <h3 className="word-prompt">{word[sourceLanguage]}</h3>
        <div className="answer-list">{wordOptions.map((option, index) => <button key={`${wordIndex}-${option.index}`} disabled={wordAnswer !== null} onClick={() => {
          setWordAnswer(index);
          if (option.index === wordIndex % WORD_CHALLENGES.length) setWordStars((value) => {
            const nextStars = value + 1;
            try { localStorage.setItem(WORD_STARS_KEY, String(nextStars)); } catch { /* Keep this round playable without storage. */ }
            return nextStars;
          });
        }} className={`answer ${wordAnswer === index ? (option.index === wordIndex % WORD_CHALLENGES.length ? 'answer-correct' : 'answer-wrong') : ''} ${wordAnswer !== null && option.index === wordIndex % WORD_CHALLENGES.length ? 'answer-correct' : ''}`}><span>{String.fromCharCode(65 + index)}</span>{option.label}{wordAnswer !== null && option.index === wordIndex % WORD_CHALLENGES.length && <b>✓</b>}</button>)}</div>
        {wordAnswer !== null && <div className="word-feedback">{wordAnswer >= 0 && wordOptions[wordAnswer]?.index === wordIndex % WORD_CHALLENGES.length ? `⭐ ${t.right} +1` : `${t.wrong} · ${word[targetLanguage]}`}</div>}
        <button className="button-primary quiz-next" disabled={wordAnswer === null} onClick={() => { setWordIndex((value) => value + 1); setWordAnswer(null); }}>{t.next}<span>→</span></button>
      </>}
    </section>
  </div>;
}
