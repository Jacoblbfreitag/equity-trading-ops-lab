/** A timed mental-arithmetic drill. Questions come from src/models/drill.ts. */
import { useEffect, useRef, useState } from 'react';
import { drillKinds, isCorrect, makeQuestion, parseAnswer, type DrillKind, type DrillQuestion } from '../models/drill';

export function MentalDrill({ kinds = drillKinds.map((k) => k.id), seconds = 60 }: { kinds?: DrillKind[]; seconds?: number }) {
  const [active, setActive] = useState<DrillKind[]>(kinds);
  const [seed, setSeed] = useState(1);
  const [q, setQ] = useState<DrillQuestion>(() => makeQuestion(kinds[0], 1));
  const [typed, setTyped] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; q: DrillQuestion; typed: string } | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const next = (s = seed + 1, pool = active) => {
    const kind = pool[Math.floor(Math.random() * pool.length)] ?? 'bp';
    setSeed(s);
    setQ(makeQuestion(kind, s * 7919 + Math.floor(Math.random() * 1e6)));
    setTyped('');
  };

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const start = () => {
    setScore({ right: 0, total: 0 });
    setFeedback(null);
    next();
    setTimeLeft(seconds);
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t === null || t <= 1) {
          if (timer.current) clearInterval(timer.current);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
  };

  const submit = () => {
    if (timeLeft === 0) return;
    const ok = isCorrect(q, parseAnswer(typed));
    setFeedback({ ok, q, typed });
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }));
    next();
  };

  const toggleKind = (k: DrillKind) => {
    const nextKinds = active.includes(k) ? active.filter((x) => x !== k) : [...active, k];
    if (nextKinds.length === 0) return;
    setActive(nextKinds);
    next(seed + 1, nextKinds);
  };

  return (
    <div className="drill">
      {kinds.length > 1 && (
        <div className="toggle" role="group" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
          {drillKinds
            .filter((k) => kinds.includes(k.id))
            .map((k) => (
              <button key={k.id} type="button" className={active.includes(k.id) ? 'active' : ''} onClick={() => toggleKind(k.id)}>
                {k.label}
              </button>
            ))}
        </div>
      )}
      <div className="drill-head">
        <button type="button" className="button" onClick={start}>
          {timeLeft === null ? `Start a ${seconds}-second round` : 'Restart'}
        </button>
        <span className="drill-score">
          {timeLeft !== null && <>⏱ {timeLeft}s · </>}
          Score {score.right} / {score.total}
        </span>
      </div>
      {timeLeft === 0 ? (
        <div className="drill-q">
          Time! {score.right} right out of {score.total}. Numeracy tests reward accuracy first, then speed: aim for 10+ correct with no
          mistakes.
        </div>
      ) : (
        <form
          className="drill-q"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div>{q.prompt}</div>
          <div className="drill-input">
            <input className="search" inputMode="decimal" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Your answer (e.g. 25000, 25k, -1.5, 50.12)" aria-label="Your answer" />
            <button type="submit" className="button">Check</button>
            <button type="button" className="link-button" onClick={() => next()}>Skip</button>
          </div>
        </form>
      )}
      {feedback && (
        <div className={`drill-feedback ${feedback.ok ? 'ok' : 'bad'}`}>
          <strong>{feedback.ok ? 'Correct.' : `Not quite: you said ${feedback.typed || '(nothing)'}.`}</strong> {feedback.q.prompt} → {feedback.q.working}
        </div>
      )}
    </div>
  );
}
