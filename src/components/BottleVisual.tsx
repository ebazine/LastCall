import React, { useId } from "react";
import { Ingredient } from "../types";

interface BottleVisualProps {
  ingredient: Ingredient;
}

function getLuminance(hex: string): number {
  const m = hex.replace("#", "");
  if (m.length !== 6) return 0.5;
  const r = parseInt(m.slice(0, 2), 16);
  const g = parseInt(m.slice(2, 4), 16);
  const b = parseInt(m.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

const isLight = (hex: string) => getLuminance(hex) > 0.72;

export const BottleVisual: React.FC<BottleVisualProps> = ({ ingredient }) => {
  const uid = useId().replace(/:/g, "");
  const clipId = `bclip-${uid}`;
  const { color, category, name } = ingredient;
  const lower = name.toLowerCase();

  const bottlePath = (bw: number, nw: number, sh: number, nh: number) => {
    const cx = 40;
    const half = bw / 2;
    const nhf = nw / 2;
    const yBot = 166;
    const yShB = 60;
    const yNB = yShB - sh;
    const yNT = yNB - nh;
    const d = `M${cx - half} ${yBot - 3} Q${cx - half} ${yBot} ${cx - half + 3} ${yBot} L${cx + half - 3} ${yBot} Q${cx + half} ${yBot} ${cx + half} ${yBot - 3} L${cx + half} ${yShB} Q${cx + half} ${yNB} ${cx + nhf} ${yNB} L${cx + nhf} ${yNT} L${cx - nhf} ${yNT} L${cx - nhf} ${yNB} Q${cx - half} ${yNB} ${cx - half} ${yShB} Z`;
    return { yNT, yNB, yShB, yBot, d };
  };

  const renderCap = (type: "foil" | "screw" | "dasher" | "cork", nw: number, yNT: number) => {
    const cx = 40;
    const w = nw + 4;
    const x = cx - w / 2;

    if (type === "foil") {
      return (
        <g>
          <rect x={x} y={yNT - 18} width={w} height={22} rx={2} fill="#181512" stroke="#362c22" strokeWidth="0.8" />
          <rect x={x} y={yNT - 18} width={w} height={6} rx={1.5} fill="#c9a24b" />
          <rect x={x} y={yNT - 5} width={w} height={3.5} fill="#e7c878" />
        </g>
      );
    }
    if (type === "screw") {
      return (
        <g>
          <rect x={x} y={yNT - 12} width={w} height={14} rx={2} fill="#221e1b" stroke="#44392e" strokeWidth="0.7" />
          <line x1={x + 1} y1={yNT - 8} x2={x + w - 1} y2={yNT - 8} stroke="#c9a24b" strokeOpacity="0.45" strokeWidth="0.9" />
          <line x1={x + 1} y1={yNT - 4} x2={x + w - 1} y2={yNT - 4} stroke="#c9a24b" strokeOpacity="0.3" strokeWidth="0.8" />
        </g>
      );
    }
    if (type === "dasher") {
      return (
        <g>
          <rect x={cx - 2.5} y={yNT - 11} width={5} height={11} rx={1} fill="#362d26" />
          <rect x={x} y={yNT - 13} width={w} height={4.5} rx={1.5} fill="#c9a24b" />
        </g>
      );
    }
    // Wood-topped natural cork stopper
    return (
      <g>
        <rect x={x + 1.5} y={yNT - 7} width={w - 3} height={9} rx={1} fill="#9e7042" />
        <rect x={x - 1} y={yNT - 14} width={w + 2} height={7.5} rx={2} fill="#3e2414" stroke="#6c4529" strokeWidth="0.8" />
        <line x1={x + 1} y1={yNT - 12} x2={x + w - 1} y2={yNT - 12} stroke="#c9a24b" strokeOpacity="0.35" strokeWidth="0.8" />
      </g>
    );
  };

  const renderLabel = (bw: number, lblTop: number, lblH: number) => {
    const cx = 40;
    const half = bw / 2;
    const isBitters = category === "bitters";
    const shortTitle = name.toUpperCase().slice(0, 10);

    if (isBitters) {
      return (
        <g clipPath={`url(#${clipId})`}>
          <rect
            x={cx - half + 1}
            y={64}
            width={bw - 2}
            height={94}
            rx="1.5"
            fill="#faf4e6"
            stroke="#c5b89e"
            strokeWidth="0.7"
          />
          <rect x={cx - half + 2} y={67} width={bw - 4} height={2} fill="#991b1b" />
          <text
            x={cx}
            y={86}
            fontSize="6.4"
            fill="#8c1612"
            textAnchor="middle"
            fontFamily="Playfair Display, Georgia, serif"
            fontWeight="800"
            letterSpacing="0.3"
          >
            BITTERS
          </text>
          <text
            x={cx}
            y={96}
            fontSize="3.8"
            fill="#3a2a1c"
            textAnchor="middle"
            fontFamily="IBM Plex Mono, monospace"
          >
            EST. 1824
          </text>
          <line x1={cx - half + 4} y1={105} x2={cx + half - 4} y2={105} stroke="#8c7a62" strokeWidth="0.6" strokeDasharray="2 1.2" />
          <line x1={cx - half + 4} y1={112} x2={cx + half - 4} y2={112} stroke="#8c7a62" strokeWidth="0.6" strokeDasharray="2.5 1.2" />
          <line x1={cx - half + 4} y1={119} x2={cx + half - 4} y2={119} stroke="#8c7a62" strokeWidth="0.6" strokeDasharray="1.8 1.5" />
          <rect x={cx - 6} y={62} width={12} height={2.5} fill="#c9a24b" />
        </g>
      );
    }

    const isDarkLabel = category === "amaro" || lower === "campari" || lower === "aperol" || category === "absinthe";
    const bgFill =
      lower === "campari"
        ? "#182230"
        : lower === "aperol"
        ? "#e85d1a"
        : category === "amaro"
        ? "#3d120c"
        : category === "absinthe"
        ? "#163020"
        : "#f4ead4";
    const textColor = isDarkLabel ? "#f7eedb" : "#24160e";
    const accentColor = isDarkLabel ? "#e7c878" : "#9c7426";

    const subtitle =
      category === "whiskey"
        ? "RESERVE"
        : category === "gin"
        ? "DRY BOTANICAL"
        : category === "vodka"
        ? "DISTILLED"
        : category === "rum"
        ? "AGED CANE"
        : category === "agave"
        ? "100% AGAVE"
        : category === "fortified"
        ? "APERITIVO"
        : category === "liqueur"
        ? "LIQUEUR"
        : category === "sparkling"
        ? "BRUT"
        : category === "syrup"
        ? "HOUSE SYRUP"
        : "CRAFT";

    return (
      <g clipPath={`url(#${clipId})`}>
        {/* Label paper stock */}
        <rect
          x={cx - half + 3.5}
          y={lblTop}
          width={bw - 7}
          height={lblH}
          rx="2.5"
          fill={bgFill}
          opacity="0.96"
        />
        {/* Filigree inner border */}
        <rect
          x={cx - half + 5.5}
          y={lblTop + 2.5}
          width={bw - 11}
          height={lblH - 5}
          rx="1.5"
          fill="none"
          stroke={accentColor}
          strokeWidth="0.7"
          strokeOpacity="0.8"
        />
        {/* Diamond Crest Ornament */}
        <polygon
          points={`${cx},${lblTop + 7} ${cx + 3},${lblTop + 10.5} ${cx},${lblTop + 14} ${cx - 3},${lblTop + 10.5}`}
          fill={accentColor}
          opacity="0.9"
        />
        {/* Label Display Name */}
        <text
          x={cx}
          y={lblTop + lblH * 0.56}
          fontSize={shortTitle.length > 8 ? "5.2" : "6"}
          fill={textColor}
          textAnchor="middle"
          fontFamily="Playfair Display, Georgia, serif"
          fontWeight="700"
          letterSpacing="0.25"
        >
          {shortTitle}
        </text>
        {/* Subtitle */}
        <text
          x={cx}
          y={lblTop + lblH * 0.78}
          fontSize="3.4"
          fill={accentColor}
          textAnchor="middle"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="600"
          letterSpacing="0.5"
        >
          {subtitle}
        </text>
      </g>
    );
  };

  const renderClassicBottle = (
    bw: number,
    nw: number,
    sh: number,
    nh: number,
    cap: "foil" | "screw" | "dasher" | "cork",
    labelTall = false
  ) => {
    const p = bottlePath(bw, nw, sh, nh);
    const half = bw / 2;
    const liqTop = p.yShB + 7;
    const neckTint = isLight(color) ? "rgba(230,240,245,0.22)" : "rgba(255,255,255,0.09)";
    const lblTop = labelTall ? 86 : 102;
    const lblH = labelTall ? 56 : 42;

    return (
      <svg viewBox="0 0 80 175" className="w-[54px] h-[88px] overflow-visible" preserveAspectRatio="xMidYMax meet">
        <defs>
          <clipPath id={clipId}>
            <path d={p.d} />
          </clipPath>
          {/* Cylindrical bottle glass shader */}
          <linearGradient id={`bshade-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,255,255,0.36)" />
            <stop offset="16%" stopColor="rgba(255,255,255,0.08)" />
            <stop offset="48%" stopColor="rgba(255,220,160,0.16)" />
            <stop offset="78%" stopColor="rgba(0,0,0,0.16)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.44)" />
          </linearGradient>
          {/* Backlit inner spirit glow */}
          <radialGradient id={`bglow-${uid}`} cx="50%" cy="62%" r="48%">
            <stop offset="0%" stopColor="#ffdfa0" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Contact shelf shadow */}
        <ellipse cx="40" cy="168" rx={half + 2} ry="3.4" fill="rgba(0,0,0,0.65)" />

        {/* Liquid fill */}
        <rect x="0" y={liqTop} width="80" height={p.yBot - liqTop} fill={color} clipPath={`url(#${clipId})`} />
        {/* Warm backlit inner luminosity */}
        <rect x="0" y={liqTop} width="80" height={p.yBot - liqTop} fill={`url(#bglow-${uid})`} clipPath={`url(#${clipId})`} />
        {/* Liquid meniscus highlight */}
        <ellipse cx="40" cy={liqTop} rx={half} ry="2.2" fill="rgba(255,255,255,0.38)" clipPath={`url(#${clipId})`} />

        {/* Empty Glass Neck Area */}
        <rect x="0" y="0" width="80" height={liqTop} fill={neckTint} clipPath={`url(#${clipId})`} />

        {/* Thick Refractive Glass Punt Base */}
        <rect x="0" y={p.yBot - 7} width="80" height="7" fill="rgba(245,250,255,0.22)" clipPath={`url(#${clipId})`} />
        <path
          d={`M ${40 - half + 6} ${p.yBot} Q 40 ${p.yBot - 8} ${40 + half - 6} ${p.yBot}`}
          fill="rgba(0,0,0,0.28)"
          clipPath={`url(#${clipId})`}
        />

        {/* Heritage Label */}
        {renderLabel(bw, lblTop, lblH)}

        {/* 3D Cylindrical Shading & Crisp Glass Edge */}
        <path d={p.d} fill={`url(#bshade-${uid})`} />
        <line
          x1={40 - half + 4}
          y1={p.yShB + 6}
          x2={40 - half + 4}
          y2={p.yBot - 10}
          stroke="rgba(255,255,255,0.44)"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path d={p.d} fill="none" stroke="rgba(255,238,210,0.22)" strokeWidth="1" />
        <path d={p.d} fill="none" stroke="rgba(12,7,4,0.72)" strokeWidth="1.4" />

        {/* Stopper / Cap */}
        {renderCap(cap, nw, p.yNT)}
      </svg>
    );
  };

  const renderCarton = (pale: boolean) => {
    const body = "M22 166 L22 76 L40 58 L58 76 L58 166 Z";
    const bg = pale ? "#efe6d2" : color;
    const txt = isLight(bg) ? "#3a2514" : "#f7eedb";

    return (
      <svg viewBox="0 0 80 175" className="w-[54px] h-[88px] overflow-visible" preserveAspectRatio="xMidYMax meet">
        <defs>
          <clipPath id={clipId}>
            <path d={body} />
          </clipPath>
        </defs>
        <ellipse cx="40" cy="168" rx="20" ry="3.4" fill="rgba(0,0,0,0.6)" />
        <path d={body} fill={bg} />
        <path d="M40 58 L58 76 L40 71 L22 76 Z" fill="rgba(0,0,0,0.22)" />
        <rect x="44" y="76" width="14" height="90" fill="rgba(0,0,0,0.16)" clipPath={`url(#${clipId})`} />
        <rect x="24" y="102" width="32" height="38" rx="2" fill="#f6ebd5" opacity="0.95" clipPath={`url(#${clipId})`} />
        <rect x="28" y="110" width="24" height="4" rx="1" fill={color} opacity="0.9" clipPath={`url(#${clipId})`} />
        <text
          x="40"
          y="128"
          fontSize="5.4"
          fill="#2d1d12"
          textAnchor="middle"
          fontFamily="Playfair Display, Georgia, serif"
          fontWeight="700"
        >
          {name.toUpperCase().slice(0, 8)}
        </text>
        <text
          x="40"
          y="91"
          fontSize="6"
          fill={txt}
          textAnchor="middle"
          fontFamily="IBM Plex Mono, monospace"
          fontWeight="600"
          opacity="0.88"
        >
          {pale ? "DAIRY" : "FRESH"}
        </text>
        <path d={body} fill="none" stroke="rgba(16,9,5,0.68)" strokeWidth="1.4" />
        <line x1="22" y1="76" x2="58" y2="76" stroke="rgba(16,9,5,0.4)" strokeWidth="1" />
      </svg>
    );
  };

  const renderCan = () => {
    const body = "M25 162 Q25 166 31 166 L49 166 Q55 166 55 162 L55 56 Q55 50 49 50 L31 50 Q25 50 25 56 Z";
    return (
      <svg viewBox="0 0 80 175" className="w-[54px] h-[88px] overflow-visible" preserveAspectRatio="xMidYMax meet">
        <defs>
          <clipPath id={clipId}>
            <path d={body} />
          </clipPath>
          <linearGradient id={`cshade-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
            <stop offset="28%" stopColor="rgba(255,255,255,0.02)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.36)" />
          </linearGradient>
        </defs>
        <ellipse cx="40" cy="168" rx="17" ry="3.2" fill="rgba(0,0,0,0.6)" />
        <path d={body} fill={color} />
        <rect x="25" y="50" width="30" height="6" fill="#cfd4d8" clipPath={`url(#${clipId})`} />
        <rect x="25" y="84" width="30" height="48" fill="#f6ebd5" opacity="0.93" clipPath={`url(#${clipId})`} />
        <rect x="25" y="88" width="30" height="2.5" fill="#c9a24b" clipPath={`url(#${clipId})`} />
        <text
          x="40"
          y="111"
          fontSize="5.4"
          fill="#1f140d"
          textAnchor="middle"
          fontFamily="Playfair Display, Georgia, serif"
          fontWeight="700"
        >
          {name.toUpperCase().slice(0, 7)}
        </text>
        <path d={body} fill={`url(#cshade-${uid})`} />
        <path d={body} fill="none" stroke="rgba(16,9,5,0.65)" strokeWidth="1.4" />
      </svg>
    );
  };

  const renderJar = () => {
    const body = "M23 162 Q23 166 29 166 L51 166 Q57 166 57 162 L57 88 Q57 78 48 78 L32 78 Q23 78 23 88 Z";
    return (
      <svg viewBox="0 0 80 175" className="w-[54px] h-[88px] overflow-visible" preserveAspectRatio="xMidYMax meet">
        <defs>
          <clipPath id={clipId}>
            <path d={body} />
          </clipPath>
        </defs>
        <ellipse cx="40" cy="168" rx="19" ry="3.4" fill="rgba(0,0,0,0.6)" />
        <rect x="29" y="64" width="22" height="16" rx="2" fill="rgba(255,255,255,0.16)" stroke="rgba(16,9,5,0.5)" strokeWidth="1" />
        <rect x="26" y="58" width="28" height="9" rx="2.5" fill="#8b6928" stroke="#36240c" strokeWidth="1" />
        <rect x="0" y="96" width="80" height="70" fill={color} clipPath={`url(#${clipId})`} />
        <rect x="0" y="78" width="80" height="18" fill="rgba(255,255,255,0.12)" clipPath={`url(#${clipId})`} />
        <rect x="27" y="114" width="26" height="28" rx="2.5" fill="#f6ebd5" opacity="0.94" clipPath={`url(#${clipId})`} />
        <text
          x="40"
          y="130"
          fontSize="5.2"
          fill="#24160e"
          textAnchor="middle"
          fontFamily="Playfair Display, Georgia, serif"
          fontWeight="700"
        >
          {name.toUpperCase().slice(0, 7)}
        </text>
        <line x1="28" y1="88" x2="28" y2="156" stroke="rgba(255,255,255,0.4)" strokeWidth="2" strokeLinecap="round" />
        <path d={body} fill="none" stroke="rgba(16,9,5,0.68)" strokeWidth="1.4" />
      </svg>
    );
  };

  switch (category) {
    case "whiskey":
      return renderClassicBottle(44, 15, 18, 22, "cork");
    case "brandy":
      return renderClassicBottle(48, 16, 28, 18, "cork");
    case "gin":
      return renderClassicBottle(36, 13, 10, 38, "cork");
    case "vodka":
      return renderClassicBottle(34, 15, 7, 36, "screw");
    case "agave":
      return renderClassicBottle(34, 14, 12, 34, "cork");
    case "rum":
      return renderClassicBottle(42, 14, 16, 24, "cork");
    case "amaro":
      return renderClassicBottle(36, 14, 12, 28, "screw", true);
    case "fortified":
      return renderClassicBottle(35, 13, 18, 32, "cork");
    case "absinthe":
      return renderClassicBottle(34, 14, 14, 30, "cork");
    case "sparkling":
      return renderClassicBottle(38, 14, 34, 14, "foil");
    case "liqueur":
      return renderClassicBottle(38, 14, 14, 24, "cork");
    case "syrup":
      return renderClassicBottle(36, 12, 20, 10, "screw");
    case "bitters":
      return renderClassicBottle(26, 9, 6, 14, "dasher", true);
    case "juice":
      return renderCarton(false);
    case "dairy":
      return lower.includes("coconut") ? renderCan() : renderCarton(true);
    case "mixer":
      if (lower.includes("coffee") || lower.includes("espresso")) {
        return renderJar();
      }
      return renderCan();
    case "pantry":
      if (lower.includes("worcestershire") || lower.includes("hot sauce") || lower.includes("maggi")) {
        return renderClassicBottle(24, 10, 8, 16, "screw", true);
      }
      return renderJar();
    default:
      return renderClassicBottle(36, 14, 14, 26, "cork");
  }
};

export default BottleVisual;
