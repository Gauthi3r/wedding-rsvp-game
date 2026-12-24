"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Species } from "./game/wardrobe";
import type { createGame, Game, Station, Zone } from "./game/engine";
import styles from "./village.module.css";

/** Tries again, a little later each time, when the connection drops in the middle of a download. */
const insist = async <T,>(load: () => Promise<T>): Promise<T> => {
  for (let wait = 800; ; wait *= 2.5) {
    try {
      return await load();
    } catch (error) {
      if (wait > 6000) throw error;
      await new Promise((done) => setTimeout(done, wait));
    }
  }
};
// Shows nothing, only hands over the engine. Being a component, it is known to the server, which
// announces its files in the page: the phone downloads them with the rest instead of after it.
const Engine = dynamic(() => insist(() => import("./game/engine")).then(({ createGame }) => createGame, () => null).then((made) =>
  function Engine({ onLoad }: { onLoad: (made: CreateGame | null) => void }) {
    useEffect(() => onLoad(made), [onLoad]);
    return null;
  },
));
// The plane game is a download of its own, fetched while the couple makes its entrance.
const loadFlight = () => insist(() => Promise.all([import("./game/flight/flight"), import("./flight")]));
const Flight = dynamic(() => loadFlight().then(([, m]) => m.Flight), { ssr: false });
/** Remembers who may take the plane straight away next time. */
const LICENCE = "pilot";
const SOURCE = "https://github.com/Gauthi3r/wedding-rsvp-game";
/** The name, for a guest who starts again. */
const DRAFT = "draft";

/** Without storage the guest is simply asked again. */
const remember = (name: string | null) => {
  try {
    if (name) localStorage.setItem(LICENCE, name);
    else localStorage.removeItem(LICENCE);
  } catch {}
};

type CreateGame = typeof createGame;
type Speaker = "bride" | "groom" | "duck";
type Line = { who: Speaker; text: string };
type Scene = "title" | "walk" | "watch" | "talk" | "inside" | "jetty" | "done" | "fly";
type Step = Station | "sign";

const NAMES: Record<Speaker, string> = { bride: "The bride", groom: "The groom", duck: "Captain Duck" };
const PITCH: Record<Speaker, number> = { bride: 76, groom: 62, duck: 69 };
const ANIMALS: { id: Species; label: string }[] = [
  { id: "rabbit", label: "Rabbit" },
  { id: "cat", label: "Cat" },
  { id: "fox", label: "Fox" },
  { id: "bear", label: "Bear" },
  { id: "frog", label: "Frog" },
];
const WELCOME: Line[] = [
  { who: "bride", text: "Hello! Sorry about the landing. I didn’t want to be late for my own wedding." },
  { who: "groom", text: "We’re getting married. For real, with paperwork. And we’d love to have you there." },
  { who: "bride", text: "So, are you coming? Left for yes, right for no." },
];

/** Types the line out letter by letter; the space is reserved so nothing jumps. */
function Speech({ line, game, onDone }: { line: Line; game: Game | null; onDone?: () => void }) {
  const [shown, setShown] = useState(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    game?.speak(line.who);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const all = setTimeout(() => {
        setShown(line.text.length);
        done.current?.();
      });
      return () => clearTimeout(all);
    }
    let n = 0;
    const timer = setInterval(() => {
      n++;
      setShown(n);
      if (n % 2 && /\p{L}/u.test(line.text[n - 1] ?? "")) game?.sound.babble(PITCH[line.who]);
      if (n >= line.text.length) {
        clearInterval(timer);
        done.current?.();
      }
    }, 26);
    return () => clearInterval(timer);
  }, [line, game]);
  return (
    <>
      <p className={styles.who} data-who={line.who}>{NAMES[line.who]}</p>
      <p className={styles.speech}>
        <span className={styles.spoken}>{line.text}</span>
        <span aria-hidden="true">{line.text.slice(0, shown)}<i>{line.text.slice(shown)}</i></span>
      </p>
    </>
  );
}

export function Village({ children }: { children: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const yes = useRef<HTMLButtonElement>(null);
  const no = useRef<HTMLButtonElement>(null);
  const tag = useRef<HTMLParagraphElement>(null);
  const [game, setGame] = useState<Game | null>(null);
  const [engine, setEngine] = useState<{ create: CreateGame | null }>();
  const [broken, setBroken] = useState(false);
  /** One more each time the phone loses the picture and a new one has to be made. */
  const [round, setRound] = useState(0);
  const [scene, setScene] = useState<Scene>("title");
  const [step, setStep] = useState<Step>("register");
  const [animal, setAnimal] = useState(0);
  const [line, setLine] = useState(0);
  const [hint, setHint] = useState(true);
  const [covered, setCovered] = useState(false);
  const [sound, setSound] = useState(true);
  const [reply, setReply] = useState<Line | null>(null);
  const [ready, setReady] = useState<boolean | "failed">(false);
  /** The name of a guest who has already said yes on this device. */
  const [licence, setLicence] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [nameless, setNameless] = useState(false);
  const [attending, setAttending] = useState<boolean | null>(null);
  const onZone = useRef<(zone: Zone) => void>(() => {});
  const rejoin = useRef<(made: Game) => void>(() => {});
  const guest = name.trim().replace(/\s+/g, " ");

  // Closes to a circle around the character, changes the scenery, opens again.
  const iris = useCallback((change: () => void) => {
    setCovered(true);
    setTimeout(() => {
      change();
      setTimeout(() => setCovered(false), 120);
    }, 520);
  }, []);

  const arrived = useCallback((create: CreateGame | null) => setEngine({ create }), []);
  useEffect(() => {
    if (!engine || !canvas.current) return;
    if (!engine.create) return setBroken(true);
    let gone = false;
    let made: Game | undefined;
    engine
      .create(canvas.current, {
        species: ANIMALS[0].id,
        calm: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        onZone: (zone) => onZone.current(zone),
        onLost: () => {
          setGame(null);
          setRound((n) => n + 1);
        },
        labels: () => ({ yes: yes.current, no: no.current, name: tag.current }),
      })
      .then((game) => {
        made = game;
        if (gone) return made.dispose();
        if (round) rejoin.current(made);
        setGame(made);
      })
      .catch((error) => {
        console.error(error);
        if (!gone) setBroken(true);
      });
    return () => {
      gone = true;
      made?.dispose();
    };
  }, [round, engine]);

  // Back to where the guest was.
  useEffect(() => {
    rejoin.current = (made) => {
      made.sound.toggle(sound);
      setCovered(false);
      if (scene === "title") return made.setSpecies(ANIMALS[animal].id);
      made.setSpecies(ANIMALS[animal].id);
      made.sound.start();
      made.start();
      if (scene === "inside") {
        made.enterHouse();
        made.visit(step as Station);
      } else if (scene === "jetty") made.moor();
      else if (scene === "fly" || (scene === "done" && coming)) {
        made.party();
        setReady(false);
        setScene("done");
        void loadFlight().then(([{ createFlight }]) => {
          made.prepare(createFlight);
          setReady(true);
        }, () => setReady("failed"));
      } else if (scene === "done") {
        made.moor();
        made.sail();
      } else setScene("walk");
    };
  });

  const getPlane = useCallback(async () => {
    try {
      const [{ createFlight }] = await loadFlight();
      game?.prepare(createFlight);
      setReady(true);
      return true;
    } catch (error) {
      console.error(error);
      setReady("failed");
      return false;
    }
  }, [game]);

  useEffect(() => {
    try {
      setLicence(localStorage.getItem(LICENCE));
      setName(sessionStorage.getItem(DRAFT) ?? "");
      sessionStorage.removeItem(DRAFT);
    } catch {}
  }, []);

  // One thing at a time, each while the picture is still: the house during the couple's welcome,
  // the evening and the plane while the guest signs the register.
  useEffect(() => {
    if (!game) return;
    if (scene === "watch") void loadFlight().catch(() => {});
    if (scene === "talk") {
      const timer = setTimeout(() => game.prepare("house"), 700);
      return () => clearTimeout(timer);
    }
    if (scene === "inside") {
      const timers = [setTimeout(() => game.prepare("evening"), 2200), setTimeout(() => void getPlane(), 3200)];
      return () => timers.forEach(clearTimeout);
    }
  }, [scene, game, getPlane]);

  useEffect(() => {
    onZone.current = (zone) => {
      setHint(false);
      if (zone === "crash" || zone === "clear") {
        setScene(zone === "crash" ? "watch" : "walk");
      } else if (zone === "couple") {
        setLine(0);
        setScene("talk");
      } else if (zone === "yes") {
        iris(() => {
          game?.enterHouse();
          setReply(null);
          setStep("register");
          setScene("inside");
        });
      } else {
        setReply(null);
        setStep("sign");
        setScene("jetty");
      }
    };
  }, [game, iris]);

  // Tell the camera how much of the screen the dialogue hides, keyboard included.
  useEffect(() => {
    if (!game) return;
    const element = sheet.current;
    const viewport = window.visualViewport;
    const measure = () => {
      const keyboard = viewport ? Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop) : 0;
      document.documentElement.style.setProperty("--keyboard", `${keyboard}px`);
      game.setSheet(element ? element.offsetHeight + keyboard : 0);
      // iPhones push the page up for the keyboard and can forget to bring it back down.
      if (!keyboard && window.scrollY) window.scrollTo(0, 0);
    };
    measure();
    const watcher = new ResizeObserver(measure);
    if (element) watcher.observe(element);
    viewport?.addEventListener("resize", measure);
    viewport?.addEventListener("scroll", measure);
    return () => {
      watcher.disconnect();
      viewport?.removeEventListener("resize", measure);
      viewport?.removeEventListener("scroll", measure);
    };
  }, [game, scene, step]);

  // Screen readers follow the focus: from one sheet to the next.
  useEffect(() => {
    if (!bubble.current?.contains(document.activeElement)) bubble.current?.focus({ preventScroll: true });
  }, [scene, step, reply]);

  /** They said yes: down comes the night, and out come the dancers. */
  const celebrate = () => {
    remember(guest);
    setAttending(true);
    void getPlane();
    iris(() => {
      game?.party();
      setReply(null);
      setScene("done");
    });
  };
  const sailAway = () => {
    remember(null);
    setAttending(false);
    game?.sail();
    setScene("done");
  };

  const takeOff = () => iris(() => setScene("fly"));
  /** Back in the cockpit without answering again. */
  const reboard = async () => {
    if (!game || !licence) return;
    game.sound.start();
    game.sound.pop();
    setCovered(true);
    setName(licence);
    const [made] = await Promise.all([getPlane(), new Promise((done) => setTimeout(done, 520))]);
    game.party();
    setScene(made ? "fly" : "done");
    setTimeout(() => setCovered(false), 200);
  };

  const signed = (next: () => void) => (event: React.FormEvent) => {
    event.preventDefault();
    if (!guest) {
      setNameless(true);
      sheet.current?.querySelector("input")?.focus();
      return;
    }
    (document.activeElement as HTMLElement | null)?.blur();
    next();
  };
  const visit = (next: Station) => {
    setReply(null);
    setStep(next);
    game?.visit(next);
  };
  const answer = (key: "room" | "brunch", value: "yes" | "no" | "later", said: Line, next: () => void) => {
    setReply(said);
    game?.react(value === "yes" ? (key === "room" ? "sleep" : "brunch") : value === "no" ? "shrug" : "nod");
    if (key === "brunch" && value !== "yes") game?.clearBrunch();
    setTimeout(next, value === "yes" ? 2700 : 2100);
  };
  const back = () => {
    setNameless(false);
    if (scene === "jetty") {
      game?.leaveJetty();
      return setScene("walk");
    }
    if (step === "register") {
      return iris(() => {
        game?.leaveHouse();
        setScene("walk");
      });
    }
    visit(step === "brunch" ? "room" : "register");
  };
  const pick = (move: number) => {
    const next = (animal + move + ANIMALS.length) % ANIMALS.length;
    setAnimal(next);
    game?.setSpecies(ANIMALS[next].id);
    game?.sound.pop();
  };
  const begin = () => {
    if (!game) return;
    game.sound.start();
    game.sound.pop();
    game.start();
    setScene("walk");
  };
  /** From the beginning, with the name already filled in. */
  const answerAgain = () => {
    try {
      sessionStorage.setItem(DRAFT, guest);
    } catch {}
    location.reload();
  };
  const nextLine = () => {
    if (line < WELCOME.length - 1) return setLine(line + 1);
    setScene("walk");
    game?.resume();
  };

  const coming = attending ?? licence !== null;
  if (broken && scene !== "done") {
    return (
      <div className={styles.fallback}>
        <h1>The wedding is running late</h1>
        <p>This device could not draw the village. A recent browser with WebGL should manage.</p>
        <button onClick={() => location.reload()}>Try again</button>
      </div>
    );
  }

  const identity = (
    <label className={styles.field}>
      <span>Your first name</span>
      <input name="name" value={name} onChange={(event) => { setName(event.target.value); setNameless(false); }} autoComplete="given-name" autoCapitalize="words" maxLength={40} enterKeyHint="done" aria-invalid={nameless || undefined} />
      {nameless && <em role="alert">We need a name. A fake one will do.</em>}
    </label>
  );

  let content: React.ReactNode = null;
  if (scene === "talk") {
    content = (
      <button className={styles.talk} onClick={nextLine} autoFocus>
        <Speech key={line} line={WELCOME[line]} game={game} />
        <span className={styles.next}>{line < WELCOME.length - 1 ? "Next" : "On my way"}</span>
      </button>
    );
  } else if (scene === "inside" && reply) {
    content = <Speech key={reply.text} line={reply} game={game} />;
  } else if (scene === "inside") {
    content = {
      register: (
        <>
          <Speech key="register" line={LINES.register} game={game} />
          <form noValidate onSubmit={signed(() => visit("room"))}>{identity}<button className={styles.primary}>Sign</button></form>
        </>
      ),
      room: (
        <>
          <Speech key="room" line={LINES.room} game={game} />
          <div className={styles.choices}>
            <button onClick={() => answer("room", "yes", LINES.roomYes, () => visit("brunch"))}>Yes</button>
            <button onClick={() => answer("room", "no", LINES.roomNo, () => visit("brunch"))}>No</button>
            <button className={styles.quiet} onClick={() => answer("room", "later", LINES.roomLater, () => visit("brunch"))}>I don’t know yet</button>
          </div>
        </>
      ),
      brunch: (
        <>
          <Speech key="brunch" line={LINES.brunch} game={game} />
          <div className={styles.choices}>
            <button onClick={() => answer("brunch", "yes", LINES.brunchYes, celebrate)}>Yes</button>
            <button onClick={() => answer("brunch", "no", LINES.brunchNo, celebrate)}>No</button>
          </div>
        </>
      ),
      sign: null,
    }[step];
  } else if (scene === "jetty") {
    content = (
      <>
        <Speech key="sign" line={LINES.sign} game={game} />
        <form noValidate onSubmit={signed(sailAway)}>{identity}<button className={styles.primary}>Break the news</button></form>
      </>
    );
  } else if (scene === "done") {
    content = (
      <div className={styles.thanks} role="status">
        <h2>Thanks {guest}!</h2>
        <p>{coming ? "You’re on the list. The party has started, and the bride’s plane is free." : "The bride and groom will miss you. The buffet won’t."}</p>
        {coming && !broken && (ready === "failed"
          ? <button className={styles.primary} onClick={() => { setReady(false); void getPlane(); }}>Call the plane back</button>
          : <button className={styles.primary} onClick={takeOff} disabled={!ready || !game}>{ready ? "Fly the plane" : "Warming up the plane…"}</button>)}
        {coming
          ? <p>Second thoughts? <button className={styles.link} onClick={answerAgain}>Answer again</button></p>
          : <button className={styles.primary} onClick={answerAgain}>Fine, I’ll come</button>}
      </div>
    );
  }

  /** What the sheet asks, for those who hear it rather than see it. */
  const asked = scene === "done" ? undefined : (reply ?? LINES[step])?.text;
  const evening = scene === "fly" || (scene === "done" && coming);
  const indoors = scene === "inside";
  return (
    <div className={styles.stage} data-flying={scene === "fly" || undefined} data-sky={evening ? "night" : indoors ? "indoors" : "day"}>
      {scene === "title" && children}
      <Engine onLoad={arrived} />
      <canvas key={round} ref={canvas} className={styles.canvas} data-on={game ? "" : undefined} aria-hidden="true" />

      {scene === "title" && (
        <section className={styles.title}>
          <header>
            <h1><b>Bride</b> <i>&amp;</i> <b>Groom</b></h1>
            <p>said yes. Now it’s your turn!</p>
          </header>
          <div className={styles.pick}>
            <div className={styles.animal} role="group" aria-label="Your character">
              <button aria-label="Previous character" onClick={() => pick(-1)} disabled={!game}>‹</button>
              <span aria-live="polite">{ANIMALS[animal].label}</span>
              <button aria-label="Next character" onClick={() => pick(1)} disabled={!game}>›</button>
            </div>
            <button className={styles.primary} onClick={begin} disabled={!game}>{game ? "Let’s go!" : "Waking up the village…"}</button>
            {licence && <button className={styles.again} onClick={reboard} disabled={!game}>Back to the plane</button>}
            <p>A wedding RSVP you can play. This is a demo: your answer stays on your device. <a href={SOURCE} target="_blank" rel="noreferrer">See the code</a></p>
          </div>
        </section>
      )}

      {scene === "walk" && (
        <>
          <button ref={yes} className={styles.board} data-way="yes" onClick={() => { setHint(false); game?.go("yes"); }}><span>Yes, I’m coming</span></button>
          <button ref={no} className={styles.board} data-way="no" onClick={() => { setHint(false); game?.go("no"); }}><span>No, sorry</span></button>
          {hint && <p className={styles.hint}><span className={styles.touch}>Drag to walk</span><span className={styles.keys}>Walk with the arrow keys or the mouse</span></p>}
        </>
      )}
      {scene === "watch" && <button className={styles.skip} onClick={() => game?.skip()}>Skip</button>}
      {(scene === "walk" || scene === "done") && guest && <p ref={tag} className={styles.tag}>{guest}</p>}

      {scene === "fly" && game && <Flight game={game} name={guest} onLeave={() => iris(() => { game.land(); setScene("done"); })} />}

      {scene !== "title" && (
        <button className={styles.sound} aria-pressed={sound} aria-label="Sound" onClick={() => { game?.sound.toggle(!sound); setSound(!sound); }}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z" />{sound ? <path className={styles.waves} d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11" /> : <path className={styles.waves} d="m15.500 9.500 5 5m0-5-5 5" />}</svg>
        </button>
      )}

      {content && (
        <div ref={sheet} className={styles.sheet} key={scene === "talk" ? "talk" : `${scene}${step}${reply ? "r" : ""}`}>
          <div ref={bubble} className={styles.bubble} tabIndex={-1} role="group" aria-label={scene === "talk" ? undefined : asked}>
            {(indoors || scene === "jetty") && !reply && <button className={styles.back} onClick={back}>Back</button>}
            {content}
          </div>
        </div>
      )}
      <div className={styles.iris} data-closed={covered || undefined} />
    </div>
  );
}

const LINES: Record<string, Line> = {
  register: { who: "bride", text: "Welcome aboard! Would you sign the register? It’s for the passenger list." },
  room: { who: "groom", text: "Do you need a room for the night?" },
  roomYes: { who: "groom", text: "Noted. Fair warning, the walls are thin." },
  roomNo: { who: "groom", text: "Very well. Just avoid the bush, it’s taken." },
  roomLater: { who: "groom", text: "No worries. At a wedding, you never know where you’ll end up sleeping." },
  brunch: { who: "bride", text: "Are you joining us for brunch the next day?" },
  brunchYes: { who: "bride", text: "Yay! On the menu: croissants, coffee, aspirin." },
  brunchNo: { who: "bride", text: "Shame! We’ll say you’re still asleep." },
  sign: { who: "duck", text: "Quack! We don’t shoot guests. Who shall I say isn’t coming?" },
};
