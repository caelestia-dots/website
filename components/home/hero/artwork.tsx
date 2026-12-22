type Circle = readonly [cx: number, cy: number, r: number];

interface Blob {
  tone: number;
  fused: boolean;
  circles: Circle[];
}

const BLOBS_BEHIND: Blob[] = [
  {
    tone: 6,
    fused: true,
    circles: [
      [60, 1030, 150],
      [220, 990, 165],
      [420, 1040, 175],
      [620, 1000, 150],
      [820, 1050, 165],
      [1020, 1000, 170],
      [1240, 1040, 160],
      [1440, 1000, 165],
      [1640, 1045, 160],
      [1860, 1000, 150],
      [1930, 1015, 140],
    ],
  },
  {
    tone: 12,
    fused: true,
    circles: [
      [180, 260, 95],
      [300, 200, 110],
      [110, 360, 85],
      [380, 300, 80],
    ],
  },
  {
    tone: 9,
    fused: true,
    circles: [
      [980, 250, 95],
      [1100, 200, 105],
      [1060, 330, 80],
      [900, 330, 75],
    ],
  },
  {
    tone: 13,
    fused: true,
    circles: [
      [1500, 260, 95],
      [1640, 210, 105],
      [1560, 360, 80],
    ],
  },
  {
    tone: 18,
    fused: true,
    circles: [
      [1440, 915, 105],
      [1500, 810, 140],
      [1650, 915, 155],
      [1800, 810, 125],
      [1710, 675, 108],
      [1860, 900, 115],
      [1560, 990, 100],
      [1380, 840, 90],
    ],
  },
  {
    tone: 18,
    fused: true,
    circles: [
      [140, 640, 80],
      [250, 700, 70],
      [360, 640, 72],
    ],
  },
  {
    tone: 30,
    fused: true,
    circles: [
      [645, 480, 130],
      [495, 630, 185],
      [705, 705, 165],
      [375, 750, 150],
      [840, 600, 120],
      [560, 560, 108],
      [720, 540, 100],
    ],
  },
];

const BLOBS_IN_FRONT: Blob[] = [
  {
    tone: 38,
    fused: false,
    circles: [
      [1257, 705, 55],
      [225, 375, 42],
      [1700, 300, 30],
      [300, 840, 32],
    ],
  },
  {
    tone: 30,
    fused: false,
    circles: [
      [1068, 834, 38],
      [1140, 600, 26],
      [1620, 720, 24],
    ],
  },
  {
    tone: 45,
    fused: false,
    circles: [
      [1500, 450, 28],
      [960, 420, 24],
      [600, 300, 22],
    ],
  },
];

const STAR =
  'M767.5 166.5 Q810 180 767.5 193.5 Q725 207 742 243 Q759 279 723 262 Q687 245 673.5 290 Q660 335 646.5 290 Q633 245 597 262 Q561 279 578 243 Q595 207 552.5 193.5 Q510 180 552.5 166.5 Q595 153 580 119 Q565 85 599 100 Q633 115 646.5 67.5 Q660 20 673.5 67.5 Q687 115 725 96 Q763 77 744 115 Q725 153 767.5 166.5 Z';

const FUSED_TONES = [...new Set(BLOBS_BEHIND.map((blob) => blob.tone))];

const colour = (tone: number) =>
  `color-mix(in srgb, var(--art-ink) calc(var(--art-base) + ${tone} * var(--art-gain)), var(--m3surfaceContainerLowest))`;

const renderBlob = ({ tone, fused, circles }: Blob, index: number) => (
  <g
    key={index}
    style={{ fill: colour(tone) }}
    filter={fused ? `url(#hero-fuse-${tone})` : undefined}
  >
    {circles.map(([cx, cy, r]) => (
      <circle
        key={`${cx}-${cy}`}
        cx={cx}
        cy={cy}
        r={r}
      />
    ))}
  </g>
);

export const Artwork = ({ className }: { className?: string }) => (
  <svg
    aria-hidden
    className={className}
    viewBox="0 0 1920 1080"
    preserveAspectRatio="xMidYMid slice"
    style={{ background: colour(0) }}
  >
    <defs>
      {FUSED_TONES.map((tone) => (
        <filter
          key={tone}
          id={`hero-fuse-${tone}`}
          x="-60%"
          y="-60%"
          width="220%"
          height="220%"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur
            in="SourceGraphic"
            stdDeviation="36"
            result="blur"
          />
          <feColorMatrix
            in="blur"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 30 -15"
            result="mask"
          />
          <feFlood
            style={{ floodColor: colour(tone) }}
            result="fill"
          />
          <feComposite
            in="fill"
            in2="mask"
            operator="in"
          />
        </filter>
      ))}
    </defs>
    {BLOBS_BEHIND.map(renderBlob)}
    <path
      transform="translate(456 48) scale(1.4)"
      d={STAR}
      style={{ fill: colour(45) }}
    />
    {BLOBS_IN_FRONT.map(renderBlob)}
  </svg>
);
