"use client";

import { useEffect, useRef, useState } from "react";
import { cited, podium, rivalOf, type Board } from "@/lib/score";
import type { Game } from "./game/engine";
import { STAGES } from "./game/flight/course";
import { Emblem, Plane } from "./flight-emblems";
import styles from "./flight.module.css";

export const figure = (n: number) => n.toLocaleString("en-US");
export const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where a flight ended. `before` is the guest's best until then, null if they had never flown. */
export type Landing = { score: number; level: number; place?: string; before: number | null };

const TILT = [-9, 6, -4, 11, -7, 5];
const STAMP = 150;
const COUNT = 1100;

/** The score climbs while the stamps fall on the boarding pass. */
function useClimb(score: number, stamps: number, sound: Game["sound"]) {
  const [shown, setShown] = useState(() => (isCalm() ? score : 0));
  useEffect(() => {
    if (isCalm()) return;
    const start = performance.now();
    let frame = 0;
    let fallen = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / COUNT));
      setShown(Math.round(score * (1 - (1 - t) ** 3)));
      if (fallen < stamps && now - start > 260 + fallen * STAMP) sound.stamp(fallen++);
      if (t < 1 || fallen < stamps) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [score, stamps, sound]);
  return shown;
}

/** Every digit takes the same room, so that the number does not tremble as it climbs. */
const Digits = ({ n }: { n: number }) => [...figure(n)].map((c, i) => (/\d/.test(c) ? <b key={i}>{c}</b> : c));

/** Sends the challenge to a friend, or copies it where phones cannot share. */
function Challenge({ score, region }: { score: number; region: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2600);
    return () => clearTimeout(timer);
  }, [copied]);
  const url = location.origin + location.pathname;
  const text = `I scored ${figure(score)} points flying the bride’s plane in a wedding RSVP (last stop: ${region}). Beat that!`;
  const copy = () => navigator.clipboard?.writeText(`${text} ${url}`).then(() => setCopied(true), () => {});
  if (!navigator.share && !navigator.clipboard) return null;
  const send = () => {
    if (!navigator.share) return void copy();
    // Closing the share sheet is not a failure.
    navigator.share({ text, url }).catch((error: Error) => {
      if (error.name !== "AbortError") void copy();
    });
  };
  return <button className={styles.soft} onClick={send}><span aria-live="polite">{copied ? "Message copied!" : "Challenge a friend"}</span></button>;
}

export function Results({ game, name, landing, board, onAgain, onLeave }: {
  game: Game;
  name: string;
  landing: Landing;
  /** With this flight already on it. */
  board: Board;
  onAgain: () => void;
  onLeave: () => void;
}) {
  const { score, level, place, before } = landing;
  const ticket = useRef<HTMLDivElement>(null);
  const reached = Math.min(STAGES.length, level + 1);
  const lap = Math.floor(level / STAGES.length);
  const region = STAGES[level % STAGES.length].name;
  const shown = useClimb(score, reached, game.sound);
  const first = before === null;
  const record = !first && score > before;
  useEffect(() => {
    if (!record) return;
    const timer = setTimeout(() => game.sound.record(), 1500);
    return () => clearTimeout(timer);
  }, [record, game]);
  const best = Math.max(score, before ?? 0, board.best ?? 0);
  const rows = podium(board.pilots);
  const mine = rows.find(({ pilot }) => pilot.you)?.rank ?? 0;
  const rival = rivalOf(board.pilots, best);

  useEffect(() => ticket.current?.focus({ preventScroll: true }), []);

  return (
    <div ref={ticket} className={styles.ticket} tabIndex={-1} role="group" aria-label="Flight result">
      <div className={styles.pass}>
        <p className={styles.airline}><span><Plane />Bride Airlines</span><span>Boarding pass</span></p>
        <dl className={styles.fields}>
          <div><dt>Passenger</dt><dd>{name}</dd></div>
          <div><dt>{lap ? `Last stop, lap ${lap + 1}` : "Last stop"}</dt><dd>{region}</dd></div>
        </dl>
        {place && <p className={styles.where}>{place}</p>}
        <div className={styles.stamps} aria-hidden="true">
          {STAGES.map(({ id }, i) => (
            <span key={id} data-reached={i < reached || undefined} data-twice={(lap > 0 && i <= level - STAGES.length) || undefined} style={{ "--i": i, rotate: i < reached ? `${TILT[i]}deg` : undefined } as React.CSSProperties}><Emblem id={id} /></span>
          ))}
        </div>
      </div>
      <div className={styles.stub}>
        <div className={styles.total}>
          <h2><span className={styles.spoken}>{figure(score)}</span><span className={styles.climb} aria-hidden="true"><Digits n={score} /><i><Digits n={shown} /></i></span> <small>points</small></h2>
          {first || record ? <p className={styles.seal}>{first ? "First flight" : "New best!"}</p> : <p className={styles.best}>Your best<b>{figure(best)}</b></p>}
        </div>
        <ol className={styles.board} aria-label="Leaderboard">
            {rows.map(({ rank, pilot }, i) => (
              <li key={rank} value={rank} data-you={pilot.you} data-first={(rank === 1 && mine > 2) || undefined} data-far={(rank > 1 && Math.abs(rank - mine) > 1) || undefined} data-gap={(i > 0 && rank > rows[i - 1].rank + 1) || undefined}>
                <i>{rank}</i><span>{pilot.name}</span><b>{figure(pilot.score)}</b>
              </li>
            ))}
        </ol>
        <p className={styles.rival}>{rival ? <><b>{figure(rival.score - best + 1)}</b> more points to pass {cited(rival)}</> : "You’re in the lead. Stay humble."}</p>
        <button className={styles.primary} onClick={onAgain}>Play again</button>
        <div className={styles.others}>
          <Challenge score={score} region={region} />
          <button className={styles.quiet} onClick={onLeave}>Back to the party</button>
        </div>
      </div>
    </div>
  );
}
