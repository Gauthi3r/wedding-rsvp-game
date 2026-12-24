import type { RegionId } from "./game/flight/course";

const flower = [0, 72, 144, 216, 288];
const bunch = [[23, 28], [32, 28], [41, 28], [27.5, 36], [36.5, 36], [32, 44]];
const sprigs = [[32, 0], [20, -16], [44, 16]];

/** One small round picture per region: on its title in the sky, and as a stamp on the boarding pass. */
const PICTURES: Record<RegionId, { back: string; picture: React.ReactNode }> = {
  bay: {
    back: "#ffd59e",
    picture: (
      <>
        <circle cx="45" cy="24" r="9" fill="#ff8f5a" />
        <path d="M0 42q8-5 16 0t16 0 16 0 16 0v22H0z" fill="#38a9b4" />
        <path d="M31 11v26H15z" fill="#fff9e8" />
        <path d="M35 17v20h12z" fill="#f0634e" />
        <path d="M13 40h37l-6 9H19z" fill="#6b4a33" />
        <path d="M6 55q6-4 12 0t12 0M36 55q6-4 12 0t12 0" fill="none" stroke="#d8f5f4" strokeWidth="2.500" strokeLinecap="round" />
      </>
    ),
  },
  vineyards: {
    back: "#cfe89a",
    picture: (
      <>
        <path d="M32 26V11" stroke="#6b4a33" strokeWidth="3.500" strokeLinecap="round" />
        <path d="M33 20c3-10 12-12 20-9-1 8-9 13-20 9z" fill="#4f9a45" />
        {bunch.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="6" fill="#7d4797" />)}
        {bunch.map(([x, y]) => <circle key={`${x}${y}`} cx={x - 1.800} cy={y - 2} r="1.700" fill="#c79adb" />)}
      </>
    ),
  },
  provence: {
    back: "#ffe08a",
    picture: sprigs.map(([x, lean]) => (
      <g key={x} transform={`rotate(${lean} ${x} 58)`}>
        <path d={`M${x} 58V24`} stroke="#5f9a4c" strokeWidth="2.800" />
        <circle cx={x} cy="13" r="3.200" fill="#a77be0" />
        {[19, 26, 33].map((y) => <path key={y} d={`M${x} ${y + 4}c-7 0-8-5-7-8 4 0 6 2 7 5 1-3 3-5 7-5 1 3 0 8-7 8z`} fill="#8558c9" />)}
      </g>
    )),
  },
  alps: {
    back: "#8dd3f2",
    picture: (
      <>
        <path d="M22 58 45 20l24 38z" fill="#7f9ccb" />
        <path d="m37.500 32.500 7.500-12.500 7.700 12.300-4 3-3.700-3-3.700 3.500z" fill="#fff" />
        <path d="M-6 58 25 13l28 45z" fill="#54719f" />
        <path d="M14.500 28.500 25 13l9.600 15.500-5 4-4.600-4-5 4.500z" fill="#fff" />
        <path d="M0 53q32-9 64 0v11H0z" fill="#63b45c" />
      </>
    ),
  },
  clouds: {
    back: "#ff9f86",
    picture: (
      <>
        <circle cx="33" cy="27" r="13" fill="#fff0a8" />
        <path d="M-2 47c0-8 9-11 14-6 2-9 17-10 20-1 6-6 16-3 16 5 8-3 18 0 18 8v14H-2z" fill="#fff9f0" />
        <path d="M4 56q7-6 14 0t14 0 14 0 14 0" fill="none" stroke="#ffc9b4" strokeWidth="2.800" strokeLinecap="round" />
      </>
    ),
  },
  paris: {
    back: "#303a7d",
    picture: (
      <>
        <circle cx="48" cy="19" r="5.500" fill="#fff6cf" />
        {[[14, 18], [19, 33], [50, 37]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.600" fill="#fff" />)}
        <path d="M31 8h2l2 20c1 9 4.500 18 10 27h-8c-1-6-2.500-9-5-9s-4 3-5 9h-8c5.500-9 9-18 10-27z" fill="#ffd257" />
        <path d="M27.500 30h9M24.500 41.500h15" stroke="#303a7d" strokeWidth="2.200" />
        <path d="M0 55h64v9H0z" fill="#1f2759" />
      </>
    ),
  },
};

export function Emblem({ id, className }: { id: RegionId; className?: string }) {
  const { back, picture } = PICTURES[id];
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <path d="M0 0h64v64H0z" fill={back} />
      {picture}
    </svg>
  );
}

export const Bouquet = () => (
  <svg viewBox="0 0 48 48" aria-hidden="true">
    <path d="M24 28 15 44M24 28l-3 17M24 28l3 17M24 28l9 16M10 26l14 5 14-5" fill="none" stroke="#7ed36f" strokeWidth="3" strokeLinecap="round" />
    <path d="m24 33-8-4v8zm0 0 8-4v8z" fill="#fff" />
    {[[24, 9, "#fff"], [13, 14, "#ffd24a"], [35, 14, "#ffb3cb"], [18, 23, "#ffb3cb"], [30, 23, "#fff"]].map(([x, y, c]) => (
      <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>
        {flower.map((a) => <circle key={a} cy="-3.600" r="3.300" transform={`rotate(${a})`} fill={c as string} />)}
        <circle r="2.200" fill="#e8892b" />
      </g>
    ))}
  </svg>
);

/** Fills up with every glass caught, and empties while the bubbles last. */
export const Flute = ({ fizz }: { fizz: number }) => {
  const bowl = "M5.500 4h13c.500 9-1 19-6.500 19S5 13 5.500 4z";
  const glass = `${bowl}M12 23v13M7 36.500h10`;
  return (
    <svg viewBox="0 0 24 41" aria-hidden="true">
      <clipPath id="flute"><path d={bowl} /></clipPath>
      <path d={glass} fill="none" stroke="#6b4a33" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d={bowl} fill="#8d6b52" />
      <g clipPath="url(#flute)"><path d="M0 4h24v19H0z" fill="#ffc23d" style={{ transform: `scaleY(${fizz})` }} /></g>
      <path d={glass} fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

/** Seen from above, nose to the right. */
export const Plane = () => (
  <svg viewBox="0 0 32 32" aria-hidden="true">
    <path d="M29 16c0-2-2-3-4-3h-5L13 3H9l3.500 10H7L4.500 9.500H2L3.500 16 2 22.500h2.500L7 19h5.500L9 29h4l7-10h5c2 0 4-1 4-3z" fill="#f0634e" stroke="#fff" strokeWidth="2.400" strokeLinejoin="round" paintOrder="stroke" />
  </svg>
);
