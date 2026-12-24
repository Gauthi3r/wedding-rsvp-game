"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cited, readBoard, rivalOf, saveScore, type Board } from "@/lib/score";
import type { Game } from "./game/engine";
import { STAGES } from "./game/flight/course";
import type { FlightHooks, Hud } from "./game/flight/flight";
import { Bouquet, Emblem, Flute, Plane } from "./flight-emblems";
import { figure, isCalm, Results, type Landing } from "./flight-results";
import styles from "./flight.module.css";

const START: Hud = { score: 0, times: 1, plasters: 3, fizz: 0, turbo: false, level: 0, progress: 0 };
/** What a first flight teaches, each at the moment it is useful. */
const HINTS = {
  steer: { touch: "Drag to steer", keys: "Steer with the mouse or the arrow keys" },
  bouquet: { touch: "Gold circle? Throw the bouquet", keys: "Gold circle? Click to throw the bouquet" },
  turbo: { touch: "Invincible! Smash through it all", keys: "Invincible! Smash through it all" },
};
type Hint = keyof typeof HINTS;
type Side = "left" | "right";
type Banner = { level: number } | { beaten: string };

/** Small things this phone remembers between visits. Without storage they are simply asked again. */
const recall = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const remember = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
const LEARNT = "lessons";
const SIDE = "thumb";

/** Says one short thing when it matters, until the guest has done it once. */
function useCoach(game: Game, over: boolean) {
  const [learnt, setLearnt] = useState(() => recall(LEARNT) !== null);
  const [hint, setHint] = useState<Hint | null>(null);
  /** The first guest to throw flowers at is in sight. */
  const [armed, setArmed] = useState(learnt);
  useEffect(() => {
    if (learnt) return;
    if (over) {
      remember(LEARNT, "yes");
      setHint(null);
      setArmed(true);
      return setLearnt(true);
    }
    const done = new Set<Hint>();
    const was = { u: 0, v: 0 };
    let steered = 0;
    const timer = setInterval(() => {
      const run = game.flight?.run;
      if (run?.state !== "fly") return setHint(null);
      steered += Math.hypot(run.want.u - was.u, run.want.v - was.v);
      [was.u, was.v] = [run.want.u, run.want.v];
      const target = run.items.some((item) => item.kind === "target" && !item.done && item.s > run.s + 6 && item.s < run.s + 46);
      if (target) setArmed(true);
      // Read long enough, or ignored long enough.
      if ((steered > 1.2 && run.time > 1.6) || run.time > 10) done.add("steer");
      if (run.bouquets.length) done.add("bouquet");
      const say: Hint | null = run.turbo > 0 && !done.has("turbo") ? "turbo" : target && !done.has("bouquet") ? "bouquet" : done.has("steer") ? null : "steer";
      setHint((now) => {
        if (now === "turbo" && say !== "turbo") done.add("turbo");
        return say;
      });
    }, 120);
    return () => clearInterval(timer);
  }, [game, learnt, over]);
  return { hint, armed };
}

/** Keeps the bouquet button on the other side from the thumb that steers. */
function useSide(glass: React.RefObject<HTMLElement | null>, over: boolean) {
  const [side, setSide] = useState<Side>(() => (recall(SIDE) === "left" ? "left" : "right"));
  useEffect(() => {
    const canvas = glass.current?.parentElement?.querySelector("canvas");
    if (!canvas || over) return;
    let thumb: { id: number; x: number; y: number; judged?: boolean } | undefined;
    const down = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && (e.isPrimary || !thumb)) thumb = { id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      if (thumb?.id !== e.pointerId || thumb.judged || Math.hypot(e.clientX - thumb.x, e.clientY - thumb.y) < 28) return;
      thumb.judged = true;
      const share = thumb.x / innerWidth;
      // A thumb in the middle says nothing.
      if (share > 0.4 && share < 0.6) return;
      const next = share < 0.5 ? "right" : "left";
      setSide(next);
      remember(SIDE, next);
    };
    const up = (e: PointerEvent) => {
      if (thumb?.id === e.pointerId) thumb = undefined;
    };
    canvas.addEventListener("pointerdown", down);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", up);
    canvas.addEventListener("pointercancel", up);
    return () => {
      canvas.removeEventListener("pointerdown", down);
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerup", up);
      canvas.removeEventListener("pointercancel", up);
    };
  }, [glass, over]);
  return side;
}

/** The tour of France as a line in the sky: six stops, and back to the party. */
function Journey({ level, progress }: { level: number; progress: number }) {
  const stop = level % STAGES.length;
  const at = (stop + progress) / STAGES.length;
  return (
    <div className={styles.journey} role="img" aria-label={`Stage ${stop + 1} of ${STAGES.length}: ${STAGES[stop].name}`} style={{ "--at": at } as React.CSSProperties}>
      <i className={styles.flown} />
      {STAGES.map(({ id }, i) => <i key={id} className={styles.stop} data-seen={i <= stop || undefined} style={{ left: `${(i / STAGES.length) * 100}%` }} />)}
      <svg className={styles.home} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.500 2 12 2 8a5 5 0 0 1 10-1.500A5 5 0 0 1 22 8c0 4-3 7.500-10 13z" /></svg>
      <span className={styles.marker}><Plane /></span>
    </div>
  );
}

/** What is on the glass while the guest flies, and the results at the end. */
export function Flight({ game, name, onLeave }: { game: Game; name: string; onLeave: () => void }) {
  const [hud, setHud] = useState(START);
  const [count, setCount] = useState(3);
  const [radio, setRadio] = useState("");
  const [banners, setBanners] = useState<Banner[]>([]);
  const [paused, setPaused] = useState<"" | "yes" | "soon">("");
  const [landing, setLanding] = useState<Landing | null>(null);
  const [board, setBoard] = useState<Board>(() => readBoard(name));
  const [closed, setClosed] = useState(false);
  /** For screen readers: regions, rivals and knocks, one short sentence at a time. */
  const [said, setSaid] = useState("");
  const glass = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const known = useRef(board);
  const last = useRef(START);
  const overtook = useRef(-1e4);
  const curtain = useRef<ReturnType<typeof setTimeout>>(undefined);
  const over = landing !== null;
  const { hint, armed } = useCoach(game, over);
  const side = useSide(glass, over);

  const save = useCallback((score: number) => {
    known.current = saveScore(name, score);
    setBoard(known.current);
  }, [name]);
  const open = useCallback(() => {
    clearTimeout(curtain.current);
    setClosed(false);
  }, []);

  useEffect(() => {
    const hooks: FlightHooks & { onReady?: () => void } = {
      onHud: (next) => {
        const { score, level, plasters } = last.current;
        last.current = next;
        setHud(next);
        if (next.level > level) {
          // A new region does not wait behind a rival.
          setBanners((all) => [{ level: next.level }, ...all.slice(1)]);
          setSaid(`Stage ${next.level + 1}: ${STAGES[next.level % STAGES.length].name}`);
        }
        const beaten = known.current.pilots.filter((p) => !p.you && p.score > score && p.score <= next.score)[0];
        // With many guests on the board, not every one of them deserves an announcement.
        if (beaten && performance.now() - overtook.current > 9000) {
          overtook.current = performance.now();
          setBanners((all) => [...all.slice(0, 1), { beaten: cited(beaten) }]);
          setSaid(`You passed ${cited(beaten)}`);
        }
        if (next.plasters < plasters) setSaid(next.plasters ? `Hit. Band-aids left: ${next.plasters}` : "The plane is going down");
      },
      onRadio: setRadio,
      onCount: setCount,
      onReady: open,
      onOver: (score: number, level: number, place?: string) => {
        const before = known.current.best;
        setLanding({ score, level, place, before });
        setSaid(`Flight over: ${figure(score)} points. Last stop: ${STAGES[level % STAGES.length].name}.`);
        save(score);
      },
    };
    game.fly(hooks);
    const stop = () => game.flight?.pause(true) && setPaused("yes");
    const hide = () => document.hidden && stop();
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      clearTimeout(curtain.current);
      game.setSheet(0);
    };
  }, [game, save, open]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code !== "Escape" || e.repeat || over) return;
      if (paused === "yes") setPaused("soon");
      else if (game.flight?.pause(true)) setPaused("yes");
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [game, paused, over]);
  // A moment to put the thumb back before the plane moves again.
  useEffect(() => {
    if (paused !== "soon") return;
    const timer = setTimeout(() => {
      game.flight?.pause(false);
      setPaused("");
    }, 800);
    return () => clearTimeout(timer);
  }, [game, paused]);

  // Messages leave by themselves.
  useEffect(() => {
    if (!radio) return;
    const timer = setTimeout(() => setRadio(""), 3200);
    return () => clearTimeout(timer);
  }, [radio]);
  const banner = banners[0];
  useEffect(() => {
    if (!banner) return;
    const timer = setTimeout(() => setBanners((all) => all.slice(1)), 2200);
    return () => clearTimeout(timer);
  }, [banner]);
  useEffect(() => {
    if (count) return;
    const timer = setTimeout(() => {
      setCount(-1);
      setBanners([{ level: 0 }]);
    }, 700);
    return () => clearTimeout(timer);
  }, [count]);

  useEffect(() => {
    const element = sheet.current;
    if (!element) return game.setSheet(0);
    const watcher = new ResizeObserver(() => game.setSheet(element.offsetHeight));
    watcher.observe(element);
    return () => watcher.disconnect();
  }, [game, over]);

  /** Behind the curtain the country is made again from the first beach. */
  const again = () => {
    if (closed) return;
    setClosed(true);
    curtain.current = setTimeout(() => {
      last.current = START;
      setHud(START);
      setLanding(null);
      setBanners([]);
      setRadio("");
      setSaid("");
      setCount(3);
      let tries = 0;
      const look = () => {
        if (game.flight?.full || ++tries > 90) open();
        else curtain.current = setTimeout(look, 60);
      };
      // In case the flight never says that it is ready.
      curtain.current = setTimeout(look, 300);
      game.flight?.again();
    }, isCalm() ? 60 : 520);
  };

  /** Whoever stops half-way keeps their points. */
  const leaveEarly = () => {
    if (hud.score) save(hud.score);
    onLeave();
  };
  const throwBouquet = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    game.flight?.drop();
  };

  const next = rivalOf(board.pilots, count >= 0 ? Math.max(hud.score, board.best ?? 0) : hud.score);
  const close = next && next.score - hud.score <= Math.max(250, next.score * 0.12) && hud.level > 0;
  return (
    <div ref={glass} className={styles.flight}>
      {landing ? (
        <div ref={sheet} className={styles.sheet} inert={closed}>
          <Results game={game} name={name} landing={landing} board={board} onAgain={again} onLeave={onLeave} />
        </div>
      ) : (
        <div className={styles.glass} data-turbo={hud.turbo || undefined} inert={paused === "yes"}>
          <div className={styles.score}>
            <p><span className={styles.points}>{figure(hud.score)}</span>{hud.times > 1 && <b key={hud.times}>×{hud.times}</b>}</p>
            <div className={styles.state}>
              <Journey level={hud.level} progress={hud.progress} />
              {(hud.fizz > 0 || hud.score > 0) && <span className={styles.flute} role="img" aria-label="Champagne"><Flute fizz={hud.fizz} /></span>}
              {hud.plasters < 3 && (
                <span className={styles.lives} role="img" aria-label={`Band-aids: ${hud.plasters}`}>
                  {[0, 1, 2].map((i) => <i key={i} data-lost={i >= hud.plasters || undefined} />)}
                </span>
              )}
            </div>
            {close && !banner && <p className={styles.next}>{next.name} is {figure(next.score - hud.score)} points ahead</p>}
          </div>
          <button className={styles.pause} aria-label="Pause" onClick={() => game.flight?.pause(true) && setPaused("yes")}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4.500" height="14" rx="1.500" /><rect x="13.500" y="5" width="4.500" height="14" rx="1.500" /></svg>
          </button>

          {count >= 0 && (
            <div className={styles.count} aria-hidden="true">
              <p key={count} data-word={!count || undefined}>{count || "Go!"}</p>
              {count > 0 && board.best != null && next && <small>To beat: {next.name}, {figure(next.score)}</small>}
            </div>
          )}
          {paused === "soon" && <div className={styles.count}><p data-word>Ready?</p></div>}
          {banner && ("level" in banner ? (
            <div key={banner.level} className={styles.arrival} aria-hidden="true">
              <Emblem id={STAGES[banner.level % STAGES.length].id} />
              <p><small>Stage {banner.level + 1}</small><strong>{STAGES[banner.level % STAGES.length].name}</strong></p>
            </div>
          ) : <p key={banner.beaten} className={styles.passed} aria-hidden="true">You passed {banner.beaten}!</p>)}

          <div className={styles.foot} data-side={side}>
            <div>
              {hint ? <p key={hint} className={styles.tip}><span className={styles.touch}>{HINTS[hint].touch}</span><span className={styles.keys}>{HINTS[hint].keys}</span></p>
                : radio && <p key={radio} className={styles.radio}><b>The pilot</b>{radio}</p>}
            </div>
            {armed && <button key={side} className={styles.drop} data-steer data-now={hint === "bouquet" || undefined} aria-label="Throw the bouquet" onPointerDown={throwBouquet} onClick={(e) => !e.detail && game.flight?.drop()}><Bouquet /></button>}
          </div>
        </div>
      )}

      {paused === "yes" && (
        <div className={styles.paused} role="dialog" aria-modal="true" aria-label="Pause">
          <div className={styles.card}>
            <h2>Pause</h2>
            <button className={styles.primary} onClick={() => setPaused("soon")} autoFocus>Resume</button>
            <button className={styles.quiet} onClick={leaveEarly}>Back to the party</button>
          </div>
        </div>
      )}
      <p className={styles.spoken} role="status">{said}</p>
      <div className={styles.iris} data-closed={closed || undefined} />
    </div>
  );
}
