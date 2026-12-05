import React, { useId } from "react";
import { BuildItem } from "../types";

interface GlassVisualProps {
  glassType: string;
  items: BuildItem[];
  ice: string;
  garnish: string | string[];
  method?: string | null;
  pourStream?: { color: string; seq: number } | null;
  className?: string;
}

const CAP_OZ: Record<string, number> = {
  Rocks: 8.5,
  Coupe: 5.5,
  Martini: 5.5,
  Highball: 10.5,
  Collins: 11.5,
  Flute: 6,
  "Wine Glass": 12,
  "Copper Mug": 11,
  Hurricane: 16,
  Shot: 2,
  Mug: 10,
};

function ozOf(s: string): number | null {
  const m = String(s).match(/([\d.]+)\s*oz/i);
  return m ? parseFloat(m[1]) : null;
}

function amountToVol(s: string): number {
  const oz = ozOf(s);
  if (oz !== null) return oz;
  const t = String(s).toLowerCase();
  if (t.includes("dash")) return 0.08;
  if (t.includes("rinse")) return 0.06;
  if (t.includes("top")) return 2.6;
  if (t.includes("barspoon") || t.includes("tsp")) return 0.18;
  if (
    t.includes("handful") ||
    t.includes("muddle") ||
    t.includes("leaves") ||
    t.includes("disc") ||
    t.includes("mint")
  ) {
    return 0.35;
  }
  return 0.45;
}

function isSparklingDrink(items: BuildItem[]): boolean {
  return items.some((it) => {
    const n = it.name.toLowerCase();
    return (
      it.category === "sparkling" ||
      n.includes("soda") ||
      n.includes("tonic") ||
      n.includes("ginger") ||
      n.includes("champagne") ||
      n.includes("prosecco") ||
      n.includes("cola") ||
      n.includes("sparkling") ||
      n.includes("cider") ||
      n.includes("lager") ||
      n.includes("ale")
    );
  });
}

function hasFoamyIngredient(items: BuildItem[]): boolean {
  return items.some((it) => {
    const n = it.name.toLowerCase();
    return (
      n.includes("egg") ||
      n.includes("cream") ||
      n.includes("pineapple") ||
      n.includes("espresso") ||
      n.includes("coconut")
    );
  });
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return [201, 162, 75];
  const num = parseInt(clean, 16);
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

function toHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.min(255, Math.max(0, Math.round(n)));
  return `#${((1 << 24) + (clamp(r) << 16) + (clamp(g) << 8) + clamp(b)).toString(16).slice(1)}`;
}

function adjustHex(hex: string, amount: number): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r + amount, g + amount, b + amount);
}

function blendVolumeColors(vols: { c: string; v: number }[]): string {
  if (!vols.length) return "#c9a24b";
  let rSum = 0;
  let gSum = 0;
  let bSum = 0;
  let totalWeight = 0;

  for (const item of vols) {
    const [r, g, b] = parseHex(item.c);
    // Give richly pigmented spirits slightly stronger optical influence than clear spirits
    const saturationBoost = Math.max(r, g, b) - Math.min(r, g, b) > 35 ? 1.55 : 0.75;
    const w = item.v * saturationBoost;
    rSum += r * w;
    gSum += g * w;
    bSum += b * w;
    totalWeight += w;
  }

  if (totalWeight <= 0) return vols[0].c;
  return toHex(rSum / totalWeight, gSum / totalWeight, bSum / totalWeight);
}

function normalizeGarnishes(garnish: string | string[]): string[] {
  if (Array.isArray(garnish)) {
    return garnish.filter((g) => g && g.toLowerCase() !== "none");
  }
  if (!garnish || garnish.toLowerCase() === "none") return [];
  // Split compound recipe strings like "Cucumber, mint, and fruit"
  return garnish
    .split(/,| and /i)
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && s.toLowerCase() !== "none");
}

export const GlassVisual: React.FC<GlassVisualProps> = ({
  glassType,
  items,
  ice,
  garnish,
  method = null,
  pourStream = null,
  className = "w-[172px] h-[210px]",
}) => {
  const uid = useId().replace(/:/g, "");
  const clipId = `gclip-${uid}`;

  const isCopper = glassType === "Copper Mug";
  const isCeramic = glassType === "Mug";
  const bubbly = isSparklingDrink(items);
  const foamy = hasFoamyIngredient(items);
  const garnishList = normalizeGarnishes(garnish);

  const isUnifiedMix =
    method === "Shake" || method === "Stir" || method === "Blend" || method === "Roll";
  const isShaken = method === "Shake";
  const isBlended = method === "Blend";
  const isMuddled = method === "Muddle";
  const isChilled =
    (ice && ice !== "None") || method === "Shake" || method === "Stir" || method === "Blend";

  const vols = items
    .map((it) => ({ c: it.color, v: amountToVol(it.amount), name: it.name.toLowerCase() }))
    .filter((x) => x.v > 0);

  const totalVol = vols.reduce((sum, cur) => sum + cur.v, 0);
  const cap = CAP_OZ[glassType] || 9;

  // Ice displaces volume slightly when liquid is present so the drink looks genuinely fuller
  const iceDisplacement =
    vols.length > 0 && ice && ice !== "None"
      ? ice === "Crushed"
        ? 0.24
        : ice === "Large Cube"
        ? 0.16
        : 0.14
      : 0;

  const fillFraction =
    vols.length > 0
      ? Math.min(0.92, Math.max(0.14, totalVol / cap + iceDisplacement))
      : 0;

  const blendedColor = blendVolumeColors(vols);
  const surfaceColor = isUnifiedMix
    ? blendedColor
    : vols.length > 0
    ? vols[vols.length - 1].c
    : "#c9a24b";

  const renderLiquid = (yTop: number, yBot: number, xL: number, xR: number) => {
    if (!vols.length) return null;
    const H = (yBot - yTop) * fillFraction;
    const ySurface = yBot - H;
    const cx = (xL + xR) / 2;
    const rx = Math.max(8, (xR - xL) / 2);

    let rollingY = yBot;

    return (
      <g clipPath={`url(#${clipId})`}>
        {isUnifiedMix ? (
          /* Harmonized Shaken / Stirred / Blended Cocktail Body */
          <rect
            x="0"
            y={ySurface.toFixed(1)}
            width="120"
            height={(H + 3).toFixed(1)}
            fill={`url(#blend-${uid})`}
          />
        ) : (
          /* Layered / Built Spirit Bands */
          vols.map((v, idx) => {
            const h = H * (v.v / totalVol);
            const curY = rollingY - h;
            rollingY = curY;
            return (
              <rect
                key={idx}
                x="0"
                y={curY.toFixed(1)}
                width="120"
                height={(h + 1.5).toFixed(1)}
                fill={v.c}
              />
            );
          })
        )}

        {/* Cylindrical depth & warm amber backlit core */}
        <rect
          x="0"
          y={ySurface.toFixed(1)}
          width="120"
          height={(H + 2).toFixed(1)}
          fill={`url(#liqdepth-${uid})`}
        />

        {/* Muddled crushed botanical flecks suspended in lower drink */}
        {isMuddled && (
          <g opacity="0.72">
            <ellipse cx={cx - 10} cy={yBot - 9} rx="3.4" ry="1.8" transform={`rotate(-25 ${cx - 10} ${yBot - 9})`} fill="#2d6a31" />
            <ellipse cx={cx + 7} cy={yBot - 7} rx="3.8" ry="1.8" transform={`rotate(18 ${cx + 7} ${yBot - 7})`} fill="#3b823f" />
            <ellipse cx={cx - 2} cy={yBot - 15} rx="3" ry="1.6" transform={`rotate(35 ${cx - 2} ${yBot - 15})`} fill="#4ade80" />
            <ellipse cx={cx + 12} cy={yBot - 18} rx="2.6" ry="1.4" transform={`rotate(-40 ${cx + 12} ${yBot - 18})`} fill="#22c55e" />
            <circle cx={cx - 6} cy={yBot - 22} r="1.4" fill="#d9f99d" opacity="0.8" />
          </g>
        )}

        {/* Rising micro-effervescence bubbles */}
        {bubbly && (
          <g fill="#fff8e6" opacity="0.75">
            <circle cx={cx - rx * 0.46} cy={yBot - H * 0.22} r="1.3" className="animate-bubble" />
            <circle
              cx={cx + rx * 0.24}
              cy={yBot - H * 0.42}
              r="1.1"
              className="animate-bubble"
              style={{ animationDelay: "0.65s" }}
            />
            <circle
              cx={cx - rx * 0.08}
              cy={yBot - H * 0.16}
              r="1.4"
              className="animate-bubble"
              style={{ animationDelay: "1.25s" }}
            />
            <circle
              cx={cx + rx * 0.42}
              cy={yBot - H * 0.56}
              r="1.0"
              className="animate-bubble"
              style={{ animationDelay: "0.3s" }}
            />
            <circle
              cx={cx - rx * 0.26}
              cy={yBot - H * 0.68}
              r="0.9"
              className="animate-bubble"
              style={{ animationDelay: "1.7s" }}
            />
          </g>
        )}

        {/* Frozen Blended Slush Dome Texture */}
        {isBlended && (
          <g>
            <ellipse
              cx={cx}
              cy={ySurface - 2}
              rx={rx + 2}
              ry="7"
              fill={adjustHex(surfaceColor, 46)}
              fillOpacity="0.85"
            />
            <ellipse
              cx={cx - 6}
              cy={ySurface - 4}
              rx={rx * 0.5}
              ry="3"
              fill="#ffffff"
              fillOpacity="0.35"
            />
          </g>
        )}

        {/* Shaken Velvet Micro-Foam Crown */}
        {isShaken && (
          <g>
            <rect
              x="0"
              y={(ySurface - (foamy ? 7 : 3)).toFixed(1)}
              width="120"
              height={foamy ? "9" : "4.5"}
              fill={foamy ? "#fbf5e6" : adjustHex(surfaceColor, 62)}
              fillOpacity={foamy ? 0.92 : 0.6}
            />
            <ellipse
              cx={cx}
              cy={ySurface - (foamy ? 7 : 3)}
              rx={rx + 3}
              ry="3.2"
              fill="#fffaf0"
              fillOpacity={foamy ? 0.88 : 0.5}
            />
          </g>
        )}

        {/* Curved 3D Meniscus Surface & Stirred Specular Arc */}
        {!isBlended && (
          <>
            <ellipse
              cx={cx}
              cy={ySurface}
              rx={rx + 3}
              ry="3.8"
              fill={adjustHex(surfaceColor, 45)}
              fillOpacity="0.62"
            />
            <ellipse
              cx={cx}
              cy={ySurface}
              rx={rx + 2}
              ry="2.3"
              fill="none"
              stroke="rgba(255,250,235,0.72)"
              strokeWidth="1"
            />
          </>
        )}

        {/* Live Pour Ripple Ring */}
        {pourStream && (
          <ellipse
            key={`ripple-${pourStream.seq}`}
            cx={cx}
            cy={ySurface}
            rx={rx * 0.55}
            ry="3"
            fill="none"
            stroke="#fff7e2"
            strokeWidth="1.4"
            className="animate-ripple"
          />
        )}
      </g>
    );
  };

  /**
   * Renders crisp faceted translucent ice IMMEDIATELY when selected —
   * resting naturally at the glass bottom when empty, or buoyantly floating
   * inside the liquid as ingredients are poured!
   */
  const renderIce = (yTop: number, yBot: number, xL: number, xR: number) => {
    if (!ice || ice === "None") return null;
    const cx = (xL + xR) / 2;
    const innerWidth = xR - xL;
    const innerHeight = yBot - yTop;
    const hasLiquid = vols.length > 0;
    const ySurface = hasLiquid ? yBot - innerHeight * fillFraction : yBot;

    // 1. CRUSHED PEBBLE ICE — sparkling layered crystalline mound
    if (ice === "Crushed") {
      const startY = hasLiquid
        ? Math.max(yTop + 4, ySurface - 5)
        : Math.max(yTop + innerHeight * 0.34, yBot - 52);

      const pebbles = [
        { dx: -16, dy: 4, w: 9, h: 8, rot: -18 },
        { dx: -6, dy: 0, w: 10, h: 9, rot: 14 },
        { dx: 6, dy: 2, w: 9, h: 8, rot: -10 },
        { dx: 15, dy: 6, w: 8, h: 8, rot: 22 },
        { dx: -13, dy: 14, w: 10, h: 8, rot: 16 },
        { dx: -2, dy: 12, w: 10, h: 9, rot: -14 },
        { dx: 10, dy: 15, w: 9, h: 8, rot: 11 },
        { dx: -16, dy: 25, w: 9, h: 8, rot: -8 },
        { dx: -5, dy: 24, w: 10, h: 9, rot: 19 },
        { dx: 7, dy: 26, w: 10, h: 8, rot: -16 },
        { dx: 16, dy: 27, w: 8, h: 8, rot: 8 },
        { dx: -10, dy: 36, w: 10, h: 8, rot: 12 },
        { dx: 3, dy: 37, w: 10, h: 8, rot: -12 },
        { dx: 13, dy: 38, w: 8, h: 8, rot: 20 },
      ];

      return (
        <g clipPath={`url(#${clipId})`}>
          {pebbles.map((p, i) => {
            const py = startY + p.dy;
            if (py > yBot - 3) return null;
            return (
              <g key={i} transform={`translate(${cx + p.dx * (innerWidth / 56)}, ${py}) rotate(${p.rot})`}>
                <rect
                  x={-p.w / 2}
                  y={-p.h / 2}
                  width={p.w}
                  height={p.h}
                  rx="2.2"
                  fill={`url(#ice-${uid})`}
                  stroke="rgba(255,255,255,0.85)"
                  strokeWidth="0.9"
                />
                <path
                  d={`M ${-p.w / 2 + 1.5} ${-p.h / 2 + 1.5} L ${p.w / 2 - 2} ${-p.h / 2 + 1.5} L ${-p.w / 2 + 1.5} ${p.h / 2 - 2} Z`}
                  fill="#ffffff"
                  fillOpacity="0.52"
                />
              </g>
            );
          })}
        </g>
      );
    }

    // 2. LARGE KING CUBE — sculptural beveled clear ice block
    if (ice === "Large Cube") {
      const sz = Math.min(34, Math.max(22, innerWidth * 0.56));
      const yPos = hasLiquid
        ? Math.min(yBot - sz - 3, Math.max(yTop + 4, ySurface - 4))
        : yBot - sz - 3;
      const xPos = cx - sz / 2;
      const tilt = hasLiquid ? 6 : 2;

      return (
        <g clipPath={`url(#${clipId})`} transform={`rotate(${tilt} ${cx} ${yPos + sz / 2})`}>
          {/* Soft shadow under cube */}
          <rect
            x={xPos + 1.5}
            y={yPos + 2.5}
            width={sz}
            height={sz}
            rx="4.5"
            fill="rgba(10, 22, 32, 0.28)"
          />
          {/* Crystal body */}
          <rect
            x={xPos}
            y={yPos}
            width={sz}
            height={sz}
            rx="4.5"
            fill={`url(#ice-${uid})`}
            stroke="rgba(240, 252, 255, 0.9)"
            strokeWidth="1.4"
          />
          {/* Internal top bevel plane */}
          <path
            d={`M ${xPos + 4} ${yPos + 4} L ${xPos + sz - 4} ${yPos + 4} L ${xPos + sz - 8} ${yPos + 10} L ${xPos + 4} ${yPos + 9} Z`}
            fill="#ffffff"
            fillOpacity="0.52"
          />
          {/* Internal left refraction gleam */}
          <line
            x1={xPos + 4.5}
            y1={yPos + 6}
            x2={xPos + 4.5}
            y2={yPos + sz - 6}
            stroke="#ffffff"
            strokeOpacity="0.65"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Subtle inner crystal line */}
          <line
            x1={xPos + 7}
            y1={yPos + sz - 6}
            x2={xPos + sz - 6}
            y2={yPos + 9}
            stroke="rgba(255,255,255,0.34)"
            strokeWidth="1.1"
          />
        </g>
      );
    }

    // 3. STANDARD CUBED ICE — 4–5 tumbled translucent cubes visible empty or floating
    const sz = Math.min(18, Math.max(12, innerWidth * 0.32));
    const spreadX = Math.max(7, innerWidth * 0.2);

    const cubes = hasLiquid
      ? [
          { dx: -spreadX * 0.9, y: Math.max(yTop + 5, ySurface - 3), rot: -15 },
          { dx: spreadX * 0.85, y: Math.max(yTop + 8, ySurface + 2), rot: 18 },
          { dx: -spreadX * 0.2, y: Math.min(yBot - sz - 3, ySurface + sz * 0.85), rot: 9 },
          { dx: spreadX * 0.55, y: Math.min(yBot - sz - 2, ySurface + sz * 1.55), rot: -20 },
        ]
      : [
          // Resting cleanly piled at bottom of empty glass
          { dx: -spreadX * 0.8, y: yBot - sz - 3, rot: -12 },
          { dx: spreadX * 0.8, y: yBot - sz - 4, rot: 14 },
          { dx: -spreadX * 0.15, y: yBot - sz * 1.85 - 3, rot: 8 },
          { dx: spreadX * 0.65, y: yBot - sz * 2.5 - 3, rot: -16 },
        ];

    return (
      <g clipPath={`url(#${clipId})`}>
        {cubes.map((c, idx) => {
          if (c.y < yTop + 2 || c.y > yBot - sz * 0.6) return null;
          return (
            <g key={idx} transform={`translate(${cx + c.dx}, ${c.y + sz / 2}) rotate(${c.rot})`}>
              <rect
                x={-sz / 2 + 1}
                y={-sz / 2 + 1.5}
                width={sz}
                height={sz}
                rx="3.2"
                fill="rgba(8, 20, 30, 0.24)"
              />
              <rect
                x={-sz / 2}
                y={-sz / 2}
                width={sz}
                height={sz}
                rx="3.2"
                fill={`url(#ice-${uid})`}
                stroke="rgba(240, 252, 255, 0.88)"
                strokeWidth="1.2"
              />
              <path
                d={`M ${-sz / 2 + 2.5} ${-sz / 2 + 2.5} L ${sz / 2 - 3} ${-sz / 2 + 2.5} L ${-sz / 2 + 2.5} ${sz / 2 - 3} Z`}
                fill="#ffffff"
                fillOpacity="0.48"
              />
            </g>
          );
        })}
      </g>
    );
  };

  const renderRim = (xL: number, xR: number, yRim: number) => {
    const cx = (xL + xR) / 2;
    const rx = (xR - xL) / 2;
    const hasSalt = garnishList.some((g) => g.toLowerCase().includes("salt"));
    const hasSugar = garnishList.some((g) => g.toLowerCase().includes("sugar"));

    if (hasSalt) {
      return (
        <g>
          <ellipse
            cx={cx}
            cy={yRim}
            rx={rx + 1}
            ry="3.8"
            fill="none"
            stroke="rgba(255,255,255,0.92)"
            strokeWidth="3.5"
            strokeDasharray="2 1.6 3.2 1.4"
          />
          <ellipse
            cx={cx}
            cy={yRim + 1.2}
            rx={rx}
            ry="3.1"
            fill="none"
            stroke="rgba(235,244,252,0.65)"
            strokeWidth="1.8"
            strokeDasharray="1.5 2.4"
          />
        </g>
      );
    }
    if (hasSugar) {
      return (
        <g>
          <ellipse
            cx={cx}
            cy={yRim}
            rx={rx + 1}
            ry="4"
            fill="none"
            stroke="rgba(255,244,210,0.95)"
            strokeWidth="3.8"
            strokeDasharray="2.5 1.3 1.6 1.5"
          />
        </g>
      );
    }
    return null;
  };

  /**
   * Renders ALL selected garnishes simultaneously in curated non-colliding positions!
   */
  const renderAllGarnishes = (yTop: number, yBot: number, ySurface: number, xL: number, xR: number) => {
    if (!garnishList.length) return null;
    const cx = (xL + xR) / 2;
    const elements: React.ReactNode[] = [];
    const seenTypes = new Set<string>();

    for (const raw of garnishList) {
      const g = raw.toLowerCase();

      // 1. Cucumber Ribbon (inner glass wall)
      if (g.includes("cucumber") && !seenTypes.has("cucumber")) {
        seenTypes.add("cucumber");
        elements.push(
          <g key="g-cucumber" clipPath={`url(#${clipId})`}>
            <path
              d={`M ${xL + 4} ${yBot - 14} C ${xL + 2} ${yTop + 26}, ${xR - 4} ${yTop + 14}, ${xR - 5} ${yTop + 34}`}
              fill="none"
              stroke="#15803d"
              strokeWidth="6.5"
              strokeLinecap="round"
              opacity="0.72"
            />
            <path
              d={`M ${xL + 4} ${yBot - 14} C ${xL + 2} ${yTop + 26}, ${xR - 4} ${yTop + 14}, ${xR - 5} ${yTop + 34}`}
              fill="none"
              stroke="#86efac"
              strokeWidth="3.2"
              strokeLinecap="round"
              opacity="0.82"
            />
          </g>
        );
      }

      // 2. Grated Nutmeg / Bitters Drops on liquid surface
      if (
        (g.includes("nutmeg") || g.includes("spice") || g.includes("drops") || g.includes("bitters") || g.includes("foam")) &&
        !seenTypes.has("topper")
      ) {
        seenTypes.add("topper");
        const isDrops = g.includes("drops") || g.includes("bitters");
        const pts = [
          { dx: -14, dy: 0 },
          { dx: -7, dy: 2 },
          { dx: 0, dy: -1 },
          { dx: 7, dy: 1.5 },
          { dx: 13, dy: -0.5 },
          { dx: -3, dy: -2.2 },
          { dx: 4, dy: -1.8 },
        ];
        elements.push(
          <g key="g-topper" clipPath={`url(#${clipId})`}>
            <ellipse cx={cx} cy={ySurface} rx={(xR - xL) / 2 + 2} ry="4.4" fill="#fdf8ec" opacity="0.84" />
            {pts.map((p, i) => (
              <circle
                key={i}
                cx={cx + p.dx}
                cy={ySurface + p.dy}
                r={isDrops ? 2.2 : 1.15}
                fill={isDrops ? "#991b1b" : "#6c3615"}
                opacity="0.92"
              />
            ))}
          </g>
        );
      }

      // 3. Citrus Twist / Peel (curled over right rim)
      if ((g.includes("twist") || g.includes("peel")) && !seenTypes.has("twist")) {
        seenTypes.add("twist");
        const isOrange = g.includes("orange");
        const isLime = g.includes("lime");
        const main = isOrange ? "#fb923c" : isLime ? "#22c55e" : "#facc15";
        const tx = xR - 3;
        const ty = yTop + 1;
        elements.push(
          <g key="g-twist">
            <path
              d={`M ${tx - 10} ${ty - 11} C ${tx + 8} ${ty - 20}, ${tx + 13} ${ty + 7}, ${tx - 4} ${ty + 18}`}
              fill="none"
              stroke="rgba(0,0,0,0.34)"
              strokeWidth="5.4"
              strokeLinecap="round"
              transform="translate(1.5, 2)"
            />
            <path
              d={`M ${tx - 10} ${ty - 11} C ${tx + 8} ${ty - 20}, ${tx + 13} ${ty + 7}, ${tx - 4} ${ty + 18}`}
              fill="none"
              stroke={main}
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <path
              d={`M ${tx - 9} ${ty - 10} C ${tx + 6} ${ty - 18}, ${tx + 11} ${ty + 6}, ${tx - 4} ${ty + 17}`}
              fill="none"
              stroke="#fffbeb"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.72"
            />
          </g>
        );
      }

      // 4. Citrus Wedge / Wheel / Slice (notched on left rim)
      if (
        (g.includes("wedge") || g.includes("wheel") || g.includes("slice") || g.includes("citrus")) &&
        !g.includes("twist") &&
        !g.includes("peel") &&
        !seenTypes.has("wedge")
      ) {
        seenTypes.add("wedge");
        const isOrange = g.includes("orange");
        const isLime = g.includes("lime");
        const outer = isOrange ? "#ea580c" : isLime ? "#15803d" : "#ca8a04";
        const main = isOrange ? "#fb923c" : isLime ? "#22c55e" : "#facc15";
        const pulp = isOrange ? "#fed7aa" : isLime ? "#bbf7d0" : "#fef08a";
        const sx = xL + 2;
        const sy = yTop - 3;
        elements.push(
          <g key="g-wedge" transform={`translate(${sx}, ${sy}) rotate(-26)`}>
            <circle cx="1" cy="2" r="15.5" fill="rgba(0,0,0,0.3)" />
            <circle cx="0" cy="0" r="15" fill={outer} />
            <circle cx="0" cy="0" r="13.2" fill="#fcfaf0" />
            <circle cx="0" cy="0" r="11.6" fill={pulp} />
            {[0, 45, 90, 135].map((deg) => (
              <line
                key={deg}
                x1="-11.4"
                y1="0"
                x2="11.4"
                y2="0"
                stroke="#fcfaf0"
                strokeWidth="1.2"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="2.6" fill="#fcfaf0" />
            <circle cx="-4" cy="-5" r="2.2" fill={main} opacity="0.35" />
            <circle cx="5" cy="4" r="2.4" fill={main} opacity="0.35" />
          </g>
        );
      }

      // 5. Tropical Fruit / Pineapple / Berry Accent (perched on right-top rim)
      if ((g.includes("fruit") || g.includes("pineapple") || g.includes("watermelon")) && !seenTypes.has("fruit")) {
        seenTypes.add("fruit");
        const fx = seenTypes.has("wedge") ? xR - 4 : xL + 4;
        const fy = yTop - 4;
        const isWatermelon = g.includes("watermelon");
        elements.push(
          <g key="g-fruit" transform={`translate(${fx}, ${fy}) rotate(${seenTypes.has("wedge") ? 24 : -24})`}>
            {isWatermelon ? (
              <>
                <path d="M -13 4 Q 0 -18 13 4 Z" fill="#dc2626" stroke="#15803d" strokeWidth="2.5" strokeLinejoin="round" />
                <circle cx="-3" cy="-2" r="1" fill="#1c1917" />
                <circle cx="3" cy="-4" r="1" fill="#1c1917" />
                <circle cx="0" cy="1" r="1" fill="#1c1917" />
              </>
            ) : (
              <>
                {/* Golden pineapple wedge with green crown leaf */}
                <path d="M 2 -14 C 6 -24 14 -24 12 -12 Z" fill="#15803d" />
                <path d="M -12 5 L 0 -15 L 12 5 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="1.2" strokeLinejoin="round" />
                <path d="M -8 3 L 0 -10 L 8 3 Z" fill="#fef08a" opacity="0.7" />
              </>
            )}
          </g>
        );
      }

      // 6. Fresh Botanical Mint / Basil Sprig Bouquet (upper right-center crown)
      if ((g.includes("mint") || g.includes("leaves") || g.includes("basil")) && !seenTypes.has("mint")) {
        seenTypes.add("mint");
        const mx = cx + 10;
        const my = yTop - 3;
        elements.push(
          <g key="g-mint">
            <path d={`M ${mx} ${my + 16} Q ${mx - 2} ${my} ${mx + 2} ${my - 18}`} fill="none" stroke="#14532d" strokeWidth="2.1" strokeLinecap="round" />
            <path
              d={`M ${mx} ${my - 1} C ${mx - 14} ${my - 14}, ${mx - 20} ${my - 3}, ${mx - 16} ${my + 3} C ${mx - 10} ${my + 7}, ${mx - 3} ${my + 3}, ${mx} ${my - 1} Z`}
              fill="#15803d"
              stroke="#0f4c24"
              strokeWidth="0.9"
            />
            <path d={`M ${mx - 1} ${my - 1} L ${mx - 14} ${my - 1}`} stroke="#86efac" strokeWidth="0.7" opacity="0.65" />
            <path
              d={`M ${mx + 1} ${my - 5} C ${mx + 16} ${my - 17}, ${mx + 22} ${my - 6}, ${mx + 17} ${my} C ${mx + 11} ${my + 4}, ${mx + 4} ${my}, ${mx + 1} ${my - 5} Z`}
              fill="#22c55e"
              stroke="#14532d"
              strokeWidth="0.9"
            />
            <path d={`M ${mx + 2} ${my - 5} L ${mx + 15} ${my - 6}`} stroke="#bbf7d0" strokeWidth="0.7" opacity="0.7" />
            <path
              d={`M ${mx + 1} ${my - 10} C ${mx - 6} ${my - 24}, ${mx + 4} ${my - 28}, ${mx + 7} ${my - 20} C ${mx + 8} ${my - 14}, ${mx + 4} ${my - 10}, ${mx + 1} ${my - 10} Z`}
              fill="#4ade80"
              stroke="#166534"
              strokeWidth="0.8"
            />
          </g>
        );
      }

      // 7. Olive or Pearl Cocktail Onion on Antique Brass Pick
      if ((g.includes("olive") || g.includes("onion") || g.includes("pick")) && !seenTypes.has("pick")) {
        seenTypes.add("pick");
        const isOnion = g.includes("onion");
        const x1 = xL - 8;
        const y1 = yTop - 13;
        const x2 = xR + 4;
        const y2 = yTop + 30;
        const tx = x1 + (x2 - x1) * 0.56;
        const ty = y1 + (y2 - y1) * 0.56;

        elements.push(
          <g key="g-pick">
            <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#e7c878" strokeWidth="1.7" strokeLinecap="round" />
            <circle cx={x1 - 2} cy={y1 - 2} r="3.2" fill="none" stroke="#e7c878" strokeWidth="1.5" />
            {isOnion ? (
              <g>
                <circle cx={tx} cy={ty} r="7" fill="#f6f2e8" stroke="#cfc5b2" strokeWidth="0.9" />
                <path d={`M ${tx - 3} ${ty - 4} Q ${tx} ${ty} ${tx + 3} ${ty + 4}`} stroke="#ffffff" strokeWidth="0.8" />
              </g>
            ) : (
              <g transform={`rotate(24 ${tx} ${ty})`}>
                <ellipse cx={tx} cy={ty} rx="9" ry="6.4" fill="#5e7c33" stroke="#364b1a" strokeWidth="1" />
                <ellipse cx={tx + 4} cy={ty} rx="2.3" ry="3.3" fill="#d93829" />
                <ellipse cx={tx - 3} cy={ty - 2.1} rx="2.5" ry="1.2" fill="#d8eba8" opacity="0.7" />
              </g>
            )}
          </g>
        );
      }

      // 8. Luxardo Maraschino Cherry
      if ((g.includes("cherry") || g.includes("cherries")) && !seenTypes.has("cherry")) {
        seenTypes.add("cherry");
        const chX = seenTypes.has("pick") ? cx + 8 : cx - 4;
        const chY = Math.min(yBot - 14, Math.max(yTop + 14, ySurface + 10));
        elements.push(
          <g key="g-cherry">
            <path
              d={`M ${chX} ${chY - 4} C ${chX - 9} ${yTop + 12}, ${chX - 7} ${yTop - 6}, ${chX - 1} ${yTop - 19}`}
              fill="none"
              stroke="#5e3c24"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx={chX} cy={chY + 1.5} r="7.8" fill="rgba(0,0,0,0.28)" />
            <circle cx={chX} cy={chY} r="7.2" fill="#6b0f1a" stroke="#3f060c" strokeWidth="0.8" />
            <circle cx={chX + 1.5} cy={chY - 1.5} r="4" fill="#b91c1c" opacity="0.88" />
            <ellipse
              cx={chX - 2.2}
              cy={chY - 2.4}
              rx="2"
              ry="1.2"
              transform={`rotate(-30 ${chX - 2.2} ${chY - 2.4})`}
              fill="#ffffff"
              opacity="0.85"
            />
          </g>
        );
      }
    }

    return <g>{elements}</g>;
  };

  const makeGlass = (
    interior: string,
    outline: string,
    yTop: number,
    yBot: number,
    xL: number,
    xR: number,
    options?: {
      baseY?: number;
      heavyBase?: string;
      extraBack?: React.ReactNode;
      extraFront?: React.ReactNode;
      rimRx?: number;
    }
  ) => {
    const cx = (xL + xR) / 2;
    const ySurface = vols.length > 0 ? yBot - (yBot - yTop) * fillFraction : yTop + 14;
    const baseY = options?.baseY ?? 168;
    const rimRx = options?.rimRx ?? (xR - xL) / 2;
    const glassStroke = isCopper ? "#d88a4a" : isCeramic ? "#d6c5b3" : "rgba(235, 245, 250, 0.88)";

    return (
      <svg
        viewBox="0 0 120 190"
        className={`${className} overflow-visible`}
        role="img"
        aria-label={`${glassType} cocktail glass`}
      >
        <defs>
          <clipPath id={clipId}>
            <path d={interior} />
          </clipPath>

          {/* Harmonized blended cocktail vertical depth gradient */}
          <linearGradient id={`blend-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={adjustHex(blendedColor, 26)} />
            <stop offset="55%" stopColor={blendedColor} />
            <stop offset="100%" stopColor={adjustHex(blendedColor, -28)} />
          </linearGradient>

          {/* Backlit cylindrical liquid shading */}
          <linearGradient id={`liqdepth-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(10, 4, 2, 0.42)" />
            <stop offset="24%" stopColor="rgba(255, 224, 165, 0.16)" />
            <stop offset="50%" stopColor="rgba(255, 242, 204, 0.24)" />
            <stop offset="76%" stopColor="rgba(255, 224, 165, 0.08)" />
            <stop offset="100%" stopColor="rgba(10, 4, 2, 0.5)" />
          </linearGradient>

          {/* Crystal glass cylindrical sheen */}
          <linearGradient id={`glasssheen-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
            <stop offset="16%" stopColor="rgba(255,255,255,0.06)" />
            <stop offset="55%" stopColor="rgba(255,255,255,0.01)" />
            <stop offset="84%" stopColor="rgba(255,255,255,0.14)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.26)" />
          </linearGradient>

          {/* Hammered copper gradient */}
          <linearGradient id={`copper-${uid}`} x1="0" y1="0" x2="1" y2="0.2">
            <stop offset="0%" stopColor="#8c441a" />
            <stop offset="25%" stopColor="#df8b4b" />
            <stop offset="52%" stopColor="#f2b279" />
            <stop offset="80%" stopColor="#b25824" />
            <stop offset="100%" stopColor="#5c280c" />
          </linearGradient>

          {/* Faceted crystal ice gradient — clearly visible on both empty & filled glass */}
          <linearGradient id={`ice-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgba(242, 252, 255, 0.82)" />
            <stop offset="48%" stopColor="rgba(186, 224, 242, 0.48)" />
            <stop offset="100%" stopColor="rgba(235, 248, 255, 0.7)" />
          </linearGradient>

          {/* Chilled exterior frost mist */}
          <linearGradient id={`frost-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(230, 246, 255, 0.04)" />
            <stop offset="45%" stopColor="rgba(230, 246, 255, 0.14)" />
            <stop offset="100%" stopColor="rgba(230, 246, 255, 0.22)" />
          </linearGradient>

          {/* Coaster contact shadow */}
          <radialGradient id={`coaster-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(0,0,0,0.72)" />
            <stop offset="68%" stopColor="rgba(0,0,0,0.34)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" />
          </radialGradient>
        </defs>

        {/* Brass-rimmed bar coaster & cast shadow */}
        <ellipse cx="60" cy={baseY + 4} rx="42" ry="9" fill={`url(#coaster-${uid})`} />
        <ellipse
          cx="60"
          cy={baseY + 2}
          rx="34"
          ry="6.5"
          fill="#22140c"
          stroke="#c9a24b"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        <ellipse
          cx="60"
          cy={baseY + 2}
          rx="29"
          ry="4.8"
          fill="none"
          stroke="#c9a24b"
          strokeOpacity="0.18"
          strokeDasharray="2 2"
          strokeWidth="0.7"
        />

        {/* Back layer decorators */}
        {options?.extraBack}

        {/* Glass interior subtle tint */}
        <path
          d={interior}
          fill={isCopper ? `url(#copper-${uid})` : isCeramic ? "#2c221d" : "rgba(215, 232, 240, 0.09)"}
        />

        {/* Heavy glass crystal base sham */}
        {options?.heavyBase && (
          <path
            d={options.heavyBase}
            fill="rgba(230, 242, 248, 0.22)"
            stroke="rgba(255, 255, 255, 0.28)"
            strokeWidth="0.8"
          />
        )}

        {/* Liquid layers / blended body */}
        {renderLiquid(yTop, yBot, xL, xR)}

        {/* Faceted Ice — ALWAYS visible immediately when selected (even empty!) */}
        {renderIce(yTop, yBot, xL, xR)}

        {/* Live Animated Pour Ribbon cascading into the glass */}
        {pourStream && (
          <g key={`pour-${pourStream.seq}`} className="animate-pour">
            <path
              d={`M ${cx + 2} ${Math.max(4, yTop - 30)} Q ${cx + 1} ${yTop + 4} ${cx} ${ySurface + 4}`}
              fill="none"
              stroke={pourStream.color}
              strokeWidth="4.2"
              strokeLinecap="round"
              opacity="0.88"
            />
            <path
              d={`M ${cx + 1} ${Math.max(4, yTop - 30)} Q ${cx} ${yTop + 4} ${cx - 0.5} ${ySurface + 2}`}
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinecap="round"
              opacity="0.55"
            />
          </g>
        )}

        {/* Opaque Copper Mug Front Body (keep rim ice peeking cleanly) */}
        {isCopper && (
          <path
            d={interior}
            fill={`url(#copper-${uid})`}
            opacity="0.78"
          />
        )}

        {/* Chilled Exterior Frost & Condensation Droplets */}
        {isChilled && !isCeramic && (
          <g clipPath={`url(#${clipId})`} pointerEvents="none">
            <path d={interior} fill={`url(#frost-${uid})`} />
            <circle cx={xL + 8} cy={yTop + 26} r="1.2" fill="rgba(255,255,255,0.48)" />
            <circle cx={xR - 9} cy={yTop + 40} r="1.4" fill="rgba(255,255,255,0.42)" />
            <circle cx={xL + 11} cy={yBot - 22} r="1.1" fill="rgba(255,255,255,0.45)" />
            <circle cx={xR - 12} cy={yBot - 32} r="1.0" fill="rgba(255,255,255,0.4)" />
          </g>
        )}

        {/* Front Glass Specular Refraction Overlay */}
        {!isCopper && !isCeramic && (
          <>
            <path d={interior} fill={`url(#glasssheen-${uid})`} />
            <line
              x1={xL + 4}
              y1={yTop + 8}
              x2={xL + 5.5}
              y2={yBot - 8}
              stroke="rgba(255, 255, 255, 0.4)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <line
              x1={xR - 4.5}
              y1={yTop + 14}
              x2={xR - 5}
              y2={yBot - 16}
              stroke="rgba(255, 255, 255, 0.2)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </>
        )}

        {/* Glass Outer Silhouette & Elliptical Top Rim */}
        <path
          d={outline}
          fill="none"
          stroke={glassStroke}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        <ellipse
          cx={cx}
          cy={yTop - 2}
          rx={rimRx}
          ry="3.4"
          fill="rgba(255,255,255,0.06)"
          stroke={glassStroke}
          strokeWidth="1.6"
        />

        {/* Salt or Sugar Rim Frost */}
        {renderRim(xL, xR, yTop - 2)}

        {/* Simultaneous Multi-Garnish Details */}
        {renderAllGarnishes(yTop, yBot, ySurface, xL, xR)}

        {options?.extraFront}
      </svg>
    );
  };

  switch (glassType) {
    case "Rocks": {
      const outline = "M28 72 L32 162 Q32 168 40 168 L80 168 Q88 168 88 162 L92 72";
      const interior = "M30 73 L34 152 L86 152 L90 73 Z";
      const heavyBase = "M33 152 L87 152 L87 162 Q87 167 80 167 L40 167 Q33 167 33 162 Z";
      return makeGlass(interior, outline, 74, 152, 30, 90, { heavyBase, rimRx: 32 });
    }
    case "Highball": {
      const outline = "M36 38 L40 162 Q40 168 48 168 L72 168 Q80 168 80 162 L84 38";
      const interior = "M38 39 L42 155 L78 155 L82 39 Z";
      const heavyBase = "M41 155 L79 155 L79 162 Q79 167 72 167 L48 167 Q41 167 41 162 Z";
      return makeGlass(interior, outline, 40, 155, 38, 82, { heavyBase, rimRx: 24 });
    }
    case "Collins": {
      const outline = "M40 24 L42 162 Q42 168 49 168 L71 168 Q78 168 78 162 L80 24";
      const interior = "M42 25 L44 156 L76 156 L78 25 Z";
      const heavyBase = "M43 156 L77 156 L77 162 Q77 167 71 167 L49 167 Q43 167 43 162 Z";
      return makeGlass(interior, outline, 26, 156, 42, 78, { heavyBase, rimRx: 20 });
    }
    case "Shot": {
      const outline = "M40 112 L44 162 Q44 168 50 168 L70 168 Q76 168 76 162 L80 112";
      const interior = "M42 113 L45 154 L75 154 L78 113 Z";
      const heavyBase = "M45 154 L75 154 L75 162 Q75 167 70 167 L50 167 Q45 167 45 162 Z";
      return makeGlass(interior, outline, 114, 154, 42, 78, { heavyBase, rimRx: 20 });
    }
    case "Martini": {
      const interior = "M24 54 L96 54 L60 104 Z";
      const outline = "M22 52 L60 107 L98 52 M60 107 L60 162";
      const stemFoot = (
        <g>
          <line x1="60" y1="107" x2="60" y2="164" stroke="rgba(235,245,250,0.85)" strokeWidth="2.8" />
          <line x1="59.2" y1="109" x2="59.2" y2="161" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
          <ellipse cx="60" cy="166" rx="22" ry="4.5" fill="rgba(220,238,248,0.22)" stroke="rgba(235,245,250,0.85)" strokeWidth="1.6" />
        </g>
      );
      return makeGlass(interior, outline, 54, 102, 24, 96, { extraBack: stemFoot, rimRx: 38 });
    }
    case "Coupe": {
      const interior = "M26 62 C26 96 42 106 60 106 C78 106 94 96 94 62 Z";
      const outline = "M24 60 C24 98 41 108 60 108 C79 108 96 98 96 60";
      const stemFoot = (
        <g>
          <line x1="60" y1="108" x2="60" y2="164" stroke="rgba(235,245,250,0.85)" strokeWidth="2.8" />
          <line x1="59.2" y1="110" x2="59.2" y2="161" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="1" />
          <ellipse cx="60" cy="166" rx="22" ry="4.5" fill="rgba(220,238,248,0.22)" stroke="rgba(235,245,250,0.85)" strokeWidth="1.6" />
        </g>
      );
      return makeGlass(interior, outline, 62, 105, 26, 94, { extraBack: stemFoot, rimRx: 36 });
    }
    case "Flute": {
      const interior = "M48 30 C48 92 51 114 60 116 C69 114 72 92 72 30 Z";
      const outline = "M46 28 C46 94 50 116 60 118 C70 116 74 94 74 28";
      const stemFoot = (
        <g>
          <line x1="60" y1="118" x2="60" y2="164" stroke="rgba(235,245,250,0.85)" strokeWidth="2.4" />
          <ellipse cx="60" cy="166" rx="19" ry="4.2" fill="rgba(220,238,248,0.22)" stroke="rgba(235,245,250,0.85)" strokeWidth="1.6" />
        </g>
      );
      return makeGlass(interior, outline, 30, 114, 48, 72, { extraBack: stemFoot, rimRx: 14 });
    }
    case "Wine Glass": {
      const interior = "M36 52 C32 96 42 116 60 118 C78 116 88 96 84 52 Z";
      const outline = "M35 50 C30 98 41 118 60 120 C79 118 90 98 85 50";
      const stemFoot = (
        <g>
          <line x1="60" y1="120" x2="60" y2="164" stroke="rgba(235,245,250,0.85)" strokeWidth="2.6" />
          <ellipse cx="60" cy="166" rx="21" ry="4.4" fill="rgba(220,238,248,0.22)" stroke="rgba(235,245,250,0.85)" strokeWidth="1.6" />
        </g>
      );
      return makeGlass(interior, outline, 52, 116, 36, 84, { extraBack: stemFoot, rimRx: 25 });
    }
    case "Hurricane": {
      const interior = "M38 36 C28 68 44 86 44 102 C44 122 50 132 60 132 C70 132 76 122 76 102 C76 86 92 68 82 36 Z";
      const outline = "M36 34 C25 68 42 86 42 104 C42 124 49 134 60 134 C71 134 78 124 78 104 C78 86 95 68 84 34";
      const stemFoot = (
        <g>
          <line x1="60" y1="134" x2="60" y2="163" stroke="rgba(235,245,250,0.85)" strokeWidth="3.5" />
          <ellipse cx="60" cy="166" rx="22" ry="4.6" fill="rgba(220,238,248,0.22)" stroke="rgba(235,245,250,0.85)" strokeWidth="1.6" />
        </g>
      );
      return makeGlass(interior, outline, 36, 130, 38, 82, { extraBack: stemFoot, rimRx: 24 });
    }
    case "Copper Mug":
    case "Mug": {
      const outline = "M32 62 L35 160 Q35 168 43 168 L77 168 Q85 168 85 160 L88 62";
      const interior = "M34 63 L37 162 Q37 166 43 166 L77 166 Q83 166 83 162 L86 63 Z";
      const handle = (
        <path
          d="M86 80 C106 82 106 138 84 142"
          fill="none"
          stroke={isCopper ? "#e7c878" : "#d6c5b3"}
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      );
      const brassRim = isCopper ? (
        <g>
          <ellipse cx="48" cy="100" rx="5" ry="7" fill="#ffe1ba" opacity="0.22" />
          <ellipse cx="68" cy="128" rx="6" ry="8" fill="#54220a" opacity="0.2" />
          <ellipse cx="56" cy="142" rx="5" ry="6" fill="#ffe1ba" opacity="0.18" />
        </g>
      ) : null;
      return makeGlass(interior, outline, 64, 162, 34, 86, {
        extraBack: handle,
        extraFront: brassRim,
        rimRx: 28,
      });
    }
    default: {
      const outline = "M28 72 L32 162 Q32 168 40 168 L80 168 Q88 168 88 162 L92 72";
      const interior = "M30 73 L34 152 L86 152 L90 73 Z";
      const heavyBase = "M33 152 L87 152 L87 162 Q87 167 80 167 L40 167 Q33 167 33 162 Z";
      return makeGlass(interior, outline, 74, 152, 30, 90, { heavyBase, rimRx: 32 });
    }
  }
};

export default GlassVisual;
