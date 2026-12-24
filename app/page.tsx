import type { Viewport } from "next";
import { Fredoka } from "next/font/google";
import poster from "./village/poster.webp";
import wide from "./village/poster-wide.webp";
import { Village } from "./village/village";
import styles from "./village/village.module.css";

const fredoka = Fredoka({ variable: "--font-game", subsets: ["latin"] });

export const viewport: Viewport = { themeColor: "#9fe0f3", viewportFit: "cover", interactiveWidget: "resizes-content" };

export default function VillagePage() {
  return (
    <main className={fredoka.variable}>
      <Village>
        {/* The title screen itself, photographed without its words: shown while the 3D loads.
            To take it again after a change of scenery, see "Title picture" in AGENTS.md. */}
        <picture>
          <source media="(min-aspect-ratio: 7/10)" srcSet={wide.src} />
          <img className={styles.poster} src={poster.src} alt="" fetchPriority="high" decoding="async" />
        </picture>
      </Village>
    </main>
  );
}
