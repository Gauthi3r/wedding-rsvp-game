import * as THREE from "three";
import { Actor } from "./characters";
import { disco } from "./kit";
import { buildBush, buildChair, buildCoupes, buildCrab, buildDecks, buildEmpties, buildFestoon, buildFlamingo, buildMirrorBall } from "./props";
import { COUPES, type createStory } from "./story";
import { groundY, type Solid } from "./village";
import type { Held, Role, Species } from "./wardrobe";

type Spot = [x: number, z: number, heading: number];
type Guest = { actor: Actor; lines: string[]; near: number; tall: number; told: number };

const BUSH = { x: -2.35, z: 3.75 };
/** Front beach: the party glows in the distance behind it. */
export const BEACH = { x: 3.1, z: 11.6 };
const RING = { x: 0, z: 0.05, r: 2.05 };
const GAP = 0.86;
const DECKS = { x: 0, z: -2.95 };

/** The other guests: what they say by day, and what becomes of them at night. */
export function createGuests(options: { parent: THREE.Object3D; solids: Solid[]; story: ReturnType<typeof createStory>; calm: boolean; seen: (x: number, y: number, z: number) => boolean }) {
  const { parent, story, solids, calm } = options;
  const guests: Guest[] = [];
  const invite = (role: Role, [x, z, heading]: Spot, lines: string[], near = 2.7, held?: Held) => {
    const actor = new Actor(role, held);
    actor.place(x, z, heading);
    parent.add(actor.root);
    guests.push({ actor, lines, near, tall: { rabbit: 2.4, grandma: 2.15, cat: 2.1, fox: 2.15 }[role as string] ?? 2, told: 0 });
    return actor;
  };

  const witness = invite("bestMan", [2.0, 2.55, -0.75], ["I’m rehearsing my speech. I’m on page 47.", "I promised not to mention the bachelor party.", "It’s my first drink. On this side of the buffet."], 2.9, "flute");
  const grandma = invite("grandma", [-2.35, -5.55, -0.75], ["I’ve been to a lot of weddings. Mostly my own.", "The best man is cute, isn’t he?", "It’s grape juice. It’s just lived a little."], 2.9, "flute");
  grandma.mood = "sit";
  solids.push({ x: 2.0, z: 2.55, r: 0.35 }, { x: -2.35, z: -5.55, r: 0.5 }, { ...BUSH, r: 0.85 });
  const neighbours = [
    invite("rabbit", [-4.9, 2.6, 0.6], ["I’m not crying. It’s the pollen.", "If the bouquet comes my way, I’m ducking."]),
    invite("cat", [3.7, 3.35, -0.6], ["The drinks haven’t started. I have.", "I’m not driving. I’m barely walking."], 2.9, "flute"),
    invite("fox", [-6.6, -5.2, 0.6], ["It’s water. Sparkling. From Champagne.", "They said “one glass”. They didn’t say how big."], 2.7, "flute"),
    invite("bear", [6.1, -3.6, -0.7], ["They sat me with my ex. And my ex’s mother.", "I don’t dance. Not before midnight, anyway."], 3.1),
    invite("frog", [-5.2, 4.6, 0.8], ["They put me at the kids’ table. I’m 34.", "Single, me? Between seasons."]),
  ];

  const chair = buildChair();
  chair.position.set(-2.35, 0, -5.55);
  chair.rotation.y = -0.75;
  const bush = buildBush();
  bush.group.position.set(BUSH.x, 0, BUSH.z);
  parent.add(chair, bush.group);
  const bushGuest = { lines: ["Occupied!", "Someone’s in here!", "We’re looking for an earring!"], told: 0 };

  // Nobody sees the evening before saying yes, so it is not made before then.
  const setUp = () => {
    const evening = new THREE.Group();
    evening.visible = false;
    parent.add(evening);
    const drunk = new Actor("bestManParty", "bottle");
    const dj = new Actor("grandmaDj");
    const flamingo = buildFlamingo();
    const crab = buildCrab();
    const decks = buildDecks();
    const coupes = buildCoupes();
    const ball = buildMirrorBall();
    const empties = buildEmpties();
    const dusk = { value: 0 };
    const raft = new THREE.Group();
    raft.add(flamingo, drunk.root);
    evening.add(raft, crab, decks.group, coupes, ball.group, empties, dj.root, buildFestoon(dusk));
    drunk.mood = "drunk";
    dj.mood = "dj";
    // Feet over the edge, head on the flamingo's back.
    drunk.place(0, 0.62, 0, 0.12);
    raft.position.set(BEACH.x, groundY(BEACH.x, BEACH.z) + 0.1, BEACH.z);
    raft.rotation.y = -0.5;
    empties.position.set(BEACH.x + 1.25, groundY(BEACH.x + 1.25, BEACH.z), BEACH.z - 0.1);
    dj.place(DECKS.x, DECKS.z - 0.62, 0);
    decks.group.position.set(DECKS.x, 0, DECKS.z);
    coupes.position.set(COUPES.x, 0, COUPES.z);
    ball.group.position.set(0, 2.75, -3.7);
    return { evening, drunk, dj, raft, crab, decks, ball, dusk };
  };
  let night: ReturnType<typeof setUp> | undefined;

  let party = false;
  let since = 0;
  let quiet = 0;
  let line: Actor[] = [];
  let next = 0;
  const at = new THREE.Vector3();
  let chatter: { who: THREE.Object3D; tall: number; text: string }[] = [];
  let hushed = false;

  const speak = (guest: Guest) => {
    const { actor, lines, tall } = guest;
    story.shout(lines[guest.told % lines.length], actor.root, tall, 3.2, true);
    guest.told++;
    actor.hop();
  };

  return {
    get actors() {
      return [...guests.map((g) => g.actor), ...(night ? [night.drunk, night.dj] : [])];
    },
    /** Makes the evening ahead of time, while nothing is moving. */
    prepare() {
      night ??= setUp();
    },
    /** Quiet while somebody is flying. */
    hush(yes: boolean) {
      hushed = yes;
    },
    /** Nobody should meet their own double. */
    setSpecies(species: Species) {
      neighbours.forEach((n) => (n.root.visible = n.role !== species));
    },
    /** A tap on someone makes them talk. Returns false if nobody is there. */
    poke(distance: (x: number, y: number, z: number) => number) {
      if (story.playing || party) return false;
      let best: Guest | undefined;
      let nearest = 34;
      for (const guest of guests) {
        if (!guest.actor.root.visible) continue;
        const d = distance(guest.actor.position.x, 0.75, guest.actor.position.z);
        if (d < nearest) [best, nearest] = [guest, d];
      }
      if (distance(BUSH.x, 0.6, BUSH.z) < nearest) story.shout(bushGuest.lines[bushGuest.told++ % 3], bush.group, 1.6, 2, true);
      else if (best) speak(best);
      else return false;
      return true;
    },
    party(soldiers: Actor[]) {
      party = true;
      since = 0;
      const { evening, drunk, dj } = (night ??= setUp());
      evening.visible = true;
      chatter = [
        { who: dj.root, tall: 1.9, text: "And now, a slow one. Just kidding!" },
        { who: drunk.root, tall: 1.5, text: "I love you all! Hic. Except table 9." },
        { who: bush.group, tall: 1.5, text: "Still occupied!" },
        { who: dj.root, tall: 1.9, text: "Captain, settle down!" },
        { who: drunk.root, tall: 1.5, text: "Page 48. “When I first met them…” Hic." },
      ];
      witness.root.visible = grandma.root.visible = chair.visible = false;
      // Everybody in one long line, bear in front.
      const animals = neighbours.filter((n) => n.root.visible).sort((a) => (a.role === "bear" ? -1 : 1));
      line = [];
      animals.forEach((a, i) => line.push(a, ...soldiers.slice(i * 2, i * 2 + 2)));
      line.push(...soldiers.filter((s) => !line.includes(s)));
      soldiers.forEach((s) => {
        s.show("prop", 0);
        s.show("extra", 0);
      });
      line.forEach((a, i) => {
        a.look = undefined;
        a.show("prop", 0);
        a.mood = i ? "line" : "arms";
        const angle = -i * (GAP / RING.r);
        a.place(RING.x + Math.sin(angle) * RING.r, RING.z + Math.cos(angle) * RING.r, angle + Math.PI / 2);
      });
    },
    update(dt: number, time: number, player: THREE.Vector3, listening: boolean) {
      since += dt;
      const near = (p: { x: number; z: number }) => Math.hypot(p.x - player.x, p.z - player.z);
      bush.update(time, calm ? 0.4 : 1);
      if (!party) {
        quiet = story.speaking || story.playing ? 0.35 : quiet - dt;
        for (const guest of guests) {
          const { actor } = guest;
          if (!actor.root.visible) continue;
          const d = near(actor.position);
          actor.look = d < 5 ? player : undefined;
          if (actor !== grandma && actor !== witness && d < 2.6) actor.face(player.x, player.z);
          if (listening && !guest.told && d < guest.near && quiet <= 0) {
            speak(guest);
            quiet = 1;
          }
          actor.update(dt);
        }
        if (listening && !bushGuest.told && near(BUSH) < 2.42 && quiet <= 0) {
          bushGuest.told = quiet = 1;
          story.shout(bushGuest.lines[0], bush.group, 1.6, 1.6, true);
        }
        return;
      }
      if (!night) return;
      const { ball, decks, dj, drunk, raft, crab } = night;
      disco.value = Math.min(1, since / 3);
      night.dusk.value = Math.min(1, 0.3 + since / 3);
      ball.mesh.rotation.y = time * 0.5;
      decks.update(Actor.beat);
      dj.update(dt);
      drunk.update(dt);
      raft.rotation.z = Math.sin(time * 1.1) * 0.05;
      raft.rotation.x = Math.sin(time * 0.8 + 1) * 0.035;
      // Crabs only know one way to cross a dance floor.
      const walk = Math.sin(time * 0.55);
      const cx = BEACH.x - 1.35 + walk * 0.4;
      crab.position.set(cx, groundY(cx, BEACH.z + 0.7) + Math.abs(Math.sin(time * 9)) * 0.035 * Math.abs(Math.cos(time * 0.55)), BEACH.z + 0.7);
      crab.rotation.z = Math.sin(time * 9) * 0.06;
      const angle = since * (calm ? 0.12 : 0.5);
      line.forEach((actor, i) => {
        const a = angle - i * (GAP / RING.r);
        const wobble = Math.sin(a * 3) * 0.1;
        actor.position.x = RING.x + Math.sin(a) * (RING.r + wobble);
        actor.position.z = RING.z + Math.cos(a) * (RING.r + wobble);
        actor.heading = a + Math.PI / 2;
        actor.update(dt);
      });
      if (!hushed && since > 7 && !story.speaking && since > next) {
        const turn = chatter.findIndex(({ who, tall }) => {
          who.getWorldPosition(at);
          return options.seen(at.x, at.y + tall, at.z);
        });
        if (turn >= 0) {
          const [said] = chatter.splice(turn, 1);
          story.shout(said.text, said.who, said.tall, 3.2);
          chatter.push(said);
          next = since + 4.6;
        }
      }
    },
    dispose() {
      disco.value = 0;
      this.actors.forEach((a) => a.dispose());
    },
  };
}
