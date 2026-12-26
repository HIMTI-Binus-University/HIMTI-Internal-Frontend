import type { ReactNode } from "react";

const COS30 = Math.sqrt(3) / 2;

/** x runs down to the right, y runs down to the left, z runs up. */
const project = (x: number, y: number, z: number) =>
  [(x - y) * COS30, (x + y) / 2 - z] as const;
const at = (x: number, y: number, z: number) =>
  project(x, y, z)
    .map((value) => value.toFixed(1))
    .join(" ");

type Plane = "top" | "left" | "right";
const planes: Record<Plane, string> = {
  top: `${COS30} .5 ${-COS30} .5`,
  left: `${COS30} .5 0 1`,
  right: `${COS30} -.5 0 1`,
};

/** Lays flat artwork on one face, measured from that face's top-left corner. */
const Face = ({
  on,
  from,
  children,
}: {
  on: Plane;
  from: [number, number, number];
  children: ReactNode;
}) => (
  <g transform={`matrix(${planes[on]} ${at(...from)})`}>{children}</g>
);

interface BlockProps {
  at: [x: number, y: number, z: number];
  size: [width: number, depth: number, height: number];
  /** Top, left and right face. */
  colors: readonly [string, string, string];
  top?: ReactNode;
  left?: ReactNode;
  right?: ReactNode;
}

const Block = ({ at: [x, y, z], size: [w, d, h], colors, ...art }: BlockProps) => (
  <g strokeWidth={2} strokeLinejoin="round">
    <path
      d={`M${at(x, y + d, z + h)}L${at(x + w, y + d, z + h)}L${at(x + w, y + d, z)}L${at(x, y + d, z)}Z`}
      fill={colors[1]}
      stroke={colors[1]}
    />
    <path
      d={`M${at(x + w, y + d, z + h)}L${at(x + w, y, z + h)}L${at(x + w, y, z)}L${at(x + w, y + d, z)}Z`}
      fill={colors[2]}
      stroke={colors[2]}
    />
    <path
      d={`M${at(x, y, z + h)}L${at(x + w, y, z + h)}L${at(x + w, y + d, z + h)}L${at(x, y + d, z + h)}Z`}
      fill={colors[0]}
      stroke={colors[0]}
    />
    <g strokeWidth={0}>
      {art.top && <Face on="top" from={[x, y, z + h]}>{art.top}</Face>}
      {art.left && <Face on="left" from={[x, y + d, z + h]}>{art.left}</Face>}
      {art.right && <Face on="right" from={[x + w, y + d, z + h]}>{art.right}</Face>}
    </g>
  </g>
);

const Shadow = ({ x, y, w, d }: { x: number; y: number; w: number; d: number }) => (
  <Face on="top" from={[x, y, 0]}>
    <rect width={w} height={d} rx={4} fill="#00214f" opacity={0.28} />
  </Face>
);

const navy = ["#12397a", "#00214f", "#001a40"] as const;
const blue = ["#4c86d8", "#2a68c4", "#0a4aa5"] as const;
const white = ["#ffffff", "#e9f0fa", "#c3d3ea"] as const;
const sky = ["#cfe0f7", "#a9c4e8", "#7599ca"] as const;

const Book = ({ x, y, z, colors }: { x: number; y: number; z: number; colors: BlockProps["colors"] }) => (
  <Block
    at={[x, y, z]}
    size={[104, 76, 18]}
    colors={colors}
    right={<path d="M0 4H74V14H0ZM0 8.5H74V9.5H0Z" fillRule="evenodd" fill="#f8fafc" />}
  />
);

/** Decorative desk with the things Admin looks after: events, votes, books, access. */
const DeskScene = ({ className }: { className?: string }) => (
  <svg viewBox="-396 -192 792 688" aria-hidden="true" className={className}>
    <Block at={[-18, -18, -50]} size={[456, 456, 16]} colors={["#dbe7f7", "#c6d7ee", "#b1c7e5"]} />
    <Block
      at={[0, 0, -28]}
      size={[420, 420, 28]}
      colors={["#004cb5", "#003f98", "#00337c"]}
      top={
        <path
          d="M84 0V420M168 0V420M252 0V420M336 0V420M0 84H420M0 168H420M0 252H420M0 336H420"
          stroke="#fff"
          strokeWidth={1.5}
          opacity={0.13}
        />
      }
    />

    {/* Screen */}
    <Shadow x={36} y={40} w={344} d={44} />
    <Block at={[130, 38, 0]} size={[120, 60, 8]} colors={sky} />
    <Block at={[172, 50, 8]} size={[36, 14, 40]} colors={sky} />
    <Block
      at={[36, 56, 34]}
      size={[308, 14, 196]}
      colors={sky}
      left={
        <>
          <rect x={8} y={8} width={292} height={180} rx={5} fill="#f7f9fc" />
          <path d="M13 8H72V188H13A5 5 0 0 1 8 183V13A5 5 0 0 1 13 8Z" fill="#00214f" />
          <rect x={18} y={20} width={14} height={14} rx={4} fill="#fff" />
          <rect x={37} y={24} width={25} height={6} rx={3} fill="#7599ca" />
          <rect x={15} y={50} width={50} height={16} rx={5} fill="#fff" />
          <rect x={22} y={55} width={30} height={6} rx={3} fill="#004cb5" />
          {[78, 96, 114].map((y) => (
            <rect key={y} x={22} y={y} width={y === 96 ? 24 : 34} height={6} rx={3} fill="#7599ca" opacity={0.7} />
          ))}
          <rect x={86} y={22} width={76} height={11} rx={5.5} fill="#00214f" />
          <rect x={242} y={18} width={46} height={19} rx={6} fill="#004cb5" />
          <rect x={86} y={50} width={202} height={126} rx={7} fill="#fff" stroke="#d7dfea" strokeWidth={1.5} />
          {[66, 94, 122, 150].map((y, row) => (
            <g key={y}>
              <circle cx={104} cy={y + 6} r={7} fill={row % 2 ? "#b6c5da" : "#7599ca"} />
              <rect x={120} y={y + 2} width={[78, 60, 88, 66][row]} height={7} rx={3.5} fill="#b6c5da" />
              <rect x={246} y={y} width={28} height={12} rx={6} fill="#dbe7f7" />
              {row > 0 && <path d={`M86 ${y - 8}H288`} stroke="#e6ecf5" strokeWidth={1.5} />}
            </g>
          ))}
        </>
      }
    />

    {/* Keyboard */}
    <Shadow x={74} y={126} w={198} d={64} />
    <Block
      at={[70, 122, 0]}
      size={[194, 64, 9]}
      colors={white}
      top={
        <>
          {[8, 24, 40].flatMap((y) =>
            Array.from({ length: 11 }, (_, key) =>
              y === 40 && key > 2 && key < 8 ? null : (
                <rect key={`${y}-${key}`} x={8 + key * 16.3} y={y} width={13} height={13} rx={3} fill="#c3d3ea" />
              ),
            ),
          )}
          <rect x={56.9} y={40} width={78.2} height={13} rx={3} fill="#7599ca" />
        </>
      }
    />

    {/* Books */}
    <Shadow x={292} y={130} w={124} d={76} />
    <Book x={290} y={130} z={0} colors={navy} />
    <Book x={284} y={136} z={18} colors={sky} />
    <Book x={294} y={128} z={36} colors={blue} />

    {/* Calendar */}
    <Shadow x={34} y={262} w={128} d={40} />
    <Block
      at={[30, 262, 0]}
      size={[104, 40, 100]}
      colors={white}
      left={
        <>
          <rect width={104} height={26} fill="#00214f" />
          {[22, 52, 82].map((x) => (
            <rect key={x} x={x - 3} y={-6} width={6} height={16} rx={3} fill="#7599ca" />
          ))}
          {[36, 57, 78].flatMap((y, row) =>
            [12, 33, 54, 75].map((x, day) => (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width={16}
                height={14}
                rx={3.5}
                fill={row === 1 && day === 2 ? "#004cb5" : "#c3d3ea"}
              />
            )),
          )}
        </>
      }
    />

    {/* Ballot box */}
    <Shadow x={184} y={296} w={116} d={86} />
    <Block
      at={[180, 296, 0]}
      size={[92, 86, 78]}
      colors={sky}
      top={<rect x={12} y={36} width={68} height={12} rx={3} fill="#00214f" />}
      left={
        <>
          <rect x={22} y={17} width={48} height={44} rx={8} fill="#fff" />
          <path d="m34 39 9 9 16-18" fill="none" stroke="#004cb5" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" />
        </>
      }
    />
    <Face on="left" from={[200, 338, 126]}>
      <path d="M4 0H48A4 4 0 0 1 52 4V48H0V4A4 4 0 0 1 4 0Z" fill="#fff" />
      <path d="M10 13H42M10 23H34" stroke="#7599ca" strokeWidth={4} strokeLinecap="round" />
    </Face>

    {/* Access card */}
    <path
      d={`M${at(364, 300, 0)}C${at(364, 236, 0)} ${at(404, 262, 0)} ${at(396, 320, 0)}S${at(376, 372, 0)} ${at(364, 306, 0)}`}
      fill="none"
      stroke="#cfe0f7"
      strokeWidth={5}
    />
    <Block
      at={[322, 300, 0]}
      size={[74, 102, 5]}
      colors={white}
      top={
        <>
          <rect x={27} y={7} width={20} height={6} rx={3} fill="#00214f" />
          <rect x={20} y={22} width={34} height={34} rx={9} fill="#cfe0f7" />
          <circle cx={37} cy={34} r={6.5} fill="#004cb5" />
          <path d="M25 52a12 10 0 0 1 24 0Z" fill="#004cb5" />
          <rect x={14} y={66} width={46} height={7} rx={3.5} fill="#00214f" />
          <rect x={21} y={80} width={32} height={6} rx={3} fill="#b6c5da" />
        </>
      }
    />
  </svg>
);

export default DeskScene;
