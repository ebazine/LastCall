import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, FastForward } from "lucide-react";
import { BuildItem, Cocktail, GameBuild, Ingredient, Patron } from "../types";
import { INGREDIENTS } from "../data";
import BottleVisual from "./BottleVisual";
import GlassVisual from "./GlassVisual";
import { convertAmount } from "../utils";
import { playSound } from "../utils/audio";

interface CraftSequenceProps {
  cocktail: Cocktail;
  customer: Patron;
  build: GameBuild;
  unit: "oz" | "cl";
  onComplete: () => void;
}

type StepKind = "stage" | "pour" | "technique" | "garnish" | "present";

interface CraftStep {
  id: string;
  kind: StepKind;
  title: string;
  detail: string;
  duration: number;
  item?: BuildItem;
  itemIndex?: number;
  garnishName?: string;
  garnishIndex?: number;
}

const INGREDIENT_LOOKUP = new Map<string, Ingredient>(
  INGREDIENTS.map((ing) => [ing.key, ing])
);

import ART_BACKBAR_WOOD from "../assets/images/backbar_shelving_wood_1796502386653.jpg";
import ART_BAR_COUNTER from "../assets/images/mahogany_bar_counter_1796502387813.jpg";

function methodDescription(method: string | null): { title: string; detail: string } {
  switch (method) {
    case "Shake":
      return {
        title: "Hard Shake & Strain",
        detail: "Aerating over ice in a brass Boston shaker, then fine-straining",
      };
    case "Stir":
      return {
        title: "Silky Stir",
        detail: "Orbiting the brass bar spoon to chill and marry spirits cleanly",
      };
    case "Muddle":
      return {
        title: "Gentle Muddle",
        detail: "Pressing fresh botanicals with a mahogany muddler to release oils",
      };
    case "Blend":
      return {
        title: "Frozen Blend",
        detail: "Spinning ice and spirits into a chilled velvety slush",
      };
    case "Layer":
      return {
        title: "Precision Layer",
        detail: "Floating each spirit delicately over the back of a bar spoon",
      };
    case "Roll":
      return {
        title: "Tin-to-Tin Roll",
        detail: "Cascading gently between mixing tins for soft aeration",
      };
    case "Build":
      return {
        title: "Build in Glass",
        detail: "Giving a light bar-spoon lift to unite flavors and bubbles",
      };
    default:
      return {
        title: "Settling the Pour",
        detail: "Resting components as poured without mixing technique",
      };
  }
}

/** Custom illustrated barware ritual overlays tailored to every technique */
const TechniqueRig: React.FC<{
  method: string | null;
  phase: "active" | "strain";
  liquidColor: string;
}> = ({ method, phase, liquidColor }) => {
  if (method === "Shake") {
    if (phase === "strain") {
      // Tilted shaker + Hawthorne strainer pouring aerated cocktail into the glass
      return (
        <motion.div
          key="shake-strain"
          initial={{ opacity: 0, x: 34, y: -20, rotate: 0 }}
          animate={{ opacity: 1, x: 24, y: -12, rotate: -115 }}
          exit={{ opacity: 0, y: -28 }}
          transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30"
        >
          <svg viewBox="0 0 90 110" className="w-[74px] h-[90px] drop-shadow-[0_10px_20px_rgba(0,0,0,0.6)]">
            <defs>
              <linearGradient id="tinGradStrain" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#6c5124" />
                <stop offset="28%" stopColor="#e7c878" />
                <stop offset="55%" stopColor="#fff2c8" />
                <stop offset="82%" stopColor="#b98f3b" />
                <stop offset="100%" stopColor="#4f3715" />
              </linearGradient>
            </defs>
            {/* Hawthorne strainer coil */}
            <ellipse cx="45" cy="24" rx="22" ry="6" fill="#d4af59" stroke="#f8e5ae" strokeWidth="1.5" />
            <path d="M 27 24 Q 45 18 63 24" fill="none" stroke="#fff7df" strokeWidth="1.2" strokeDasharray="3 2" />
            {/* Mixing tin body */}
            <path d="M 24 26 L 31 96 Q 45 102 59 96 L 66 26 Z" fill="url(#tinGradStrain)" stroke="#f6e3ad" strokeWidth="1.2" />
            <line x1="34" y1="34" x2="38" y2="90" stroke="#ffffff" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </motion.div>
      );
    }

    // Active vigorous Boston Shaker
    return (
      <motion.div
        key="shake-active"
        initial={{ opacity: 0, scale: 0.84, y: -18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9 }}
        transition={{ duration: 0.22 }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
      >
        <div className="relative flex items-center justify-center">
          {/* Warm kinetic shimmer ring */}
          <div className="absolute w-36 h-36 rounded-full border border-[#e7c878]/25 animate-ping opacity-35" />
          <svg
            viewBox="0 0 120 150"
            className="w-[126px] h-[154px] animate-shaker drop-shadow-[0_18px_28px_rgba(0,0,0,0.7)]"
          >
            <defs>
              <linearGradient id="shakerBrass" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#5d441d" />
                <stop offset="25%" stopColor="#d9b25a" />
                <stop offset="48%" stopColor="#fbf0cb" />
                <stop offset="76%" stopColor="#b78c38" />
                <stop offset="100%" stopColor="#463112" />
              </linearGradient>
              <linearGradient id="shakerSteel" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#64748b" />
                <stop offset="30%" stopColor="#e2e8f0" />
                <stop offset="52%" stopColor="#ffffff" />
                <stop offset="80%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>
            </defs>
            {/* Motion arcs */}
            <path d="M 16 42 Q 6 66 16 90" fill="none" stroke="#e7c878" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
            <path d="M 104 52 Q 114 76 104 100" fill="none" stroke="#e7c878" strokeOpacity="0.65" strokeWidth="2" strokeLinecap="round" />
            {/* Cap & Top Tin */}
            <rect x="49" y="14" width="22" height="10" rx="3" fill="url(#shakerBrass)" stroke="#f8e6b4" strokeWidth="1" />
            <path d="M 38 24 L 82 24 L 89 44 L 31 44 Z" fill="url(#shakerBrass)" stroke="#f8e6b4" strokeWidth="1" />
            {/* Lower Boston Tin */}
            <path d="M 30 44 L 90 44 L 80 132 Q 60 139 40 132 Z" fill="url(#shakerSteel)" stroke="#f1f5f9" strokeWidth="1.2" />
            {/* Engraved Brass Collar */}
            <rect x="30" y="42" width="60" height="7" rx="2" fill="url(#shakerBrass)" />
            {/* Specular highlight */}
            <line x1="45" y1="54" x2="49" y2="124" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </div>
      </motion.div>
    );
  }

  if (method === "Stir" || method === "Build" || method === "Layer") {
    const isLayer = method === "Layer";
    const isBuild = method === "Build";
    return (
      <motion.div
        key={`spoon-${method}`}
        initial={{ opacity: 0, y: -32 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -26 }}
        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute top-2 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center"
      >
        <svg
          viewBox="0 0 80 180"
          className={`w-[72px] h-[168px] drop-shadow-[0_8px_14px_rgba(0,0,0,0.55)] ${
            isLayer ? "" : isBuild ? "animate-muddle" : "animate-spoon-orbit"
          }`}
        >
          <defs>
            <linearGradient id="brassSpoon" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#8a6523" />
              <stop offset="45%" stopColor="#f5de9a" />
              <stop offset="100%" stopColor="#a97f2f" />
            </linearGradient>
          </defs>
          {/* Decorative teardrop finial */}
          <ellipse cx="40" cy="12" rx="4.5" ry="7" fill="url(#brassSpoon)" />
          {/* Twisted bar spoon shaft */}
          <line x1="40" y1="18" x2="40" y2="136" stroke="url(#brassSpoon)" strokeWidth="3.2" strokeLinecap="round" />
          <path
            d="M 38.5 26 Q 42.5 32 38.5 38 Q 42.5 44 38.5 50 Q 42.5 56 38.5 62 Q 42.5 68 38.5 74 Q 42.5 80 38.5 86 Q 42.5 92 38.5 98 Q 42.5 104 38.5 110 Q 42.5 116 38.5 122"
            fill="none"
            stroke="#fff4cf"
            strokeWidth="1"
            opacity="0.7"
          />
          {/* Spoon bowl */}
          <ellipse
            cx={isLayer ? 42 : 40}
            cy={isLayer ? 124 : 144}
            rx={isLayer ? 11 : 7}
            ry={isLayer ? 5 : 10}
            fill="url(#brassSpoon)"
            stroke="#fff3cb"
            strokeWidth="0.9"
          />
          {/* Swirling concentric ripple for Stir */}
          {method === "Stir" && (
            <g opacity="0.72">
              <ellipse cx="40" cy="136" rx="22" ry="6" fill="none" stroke="#fff4d2" strokeWidth="1.2" strokeDasharray="10 6" />
              <ellipse cx="40" cy="136" rx="14" ry="3.8" fill="none" stroke={liquidColor} strokeWidth="1.5" strokeDasharray="7 5" />
            </g>
          )}
        </svg>
      </motion.div>
    );
  }

  if (method === "Muddle") {
    return (
      <motion.div
        key="muddle-rig"
        initial={{ opacity: 0, y: -36 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -32 }}
        transition={{ duration: 0.26 }}
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-30"
      >
        <svg viewBox="0 0 80 175" className="w-[74px] h-[162px] animate-muddle drop-shadow-[0_10px_18px_rgba(0,0,0,0.6)]">
          <defs>
            <linearGradient id="woodMuddler" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#3d1e0d" />
              <stop offset="35%" stopColor="#8c4e27" />
              <stop offset="65%" stopColor="#6c391a" />
              <stop offset="100%" stopColor="#2c1408" />
            </linearGradient>
          </defs>
          {/* Turned walnut muddler handle */}
          <path
            d="M 32 14 Q 40 6 48 14 L 46 134 L 34 134 Z"
            fill="url(#woodMuddler)"
            stroke="#c9a24b"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          {/* Brass ferrule ring */}
          <rect x="33.5" y="128" width="13" height="6" rx="1.5" fill="#d4af59" />
          {/* Textured pressing head */}
          <rect x="32" y="134" width="16" height="12" rx="3" fill="#4f2913" stroke="#9d6338" strokeWidth="1" />
          {/* Released aromatic burst sparkles */}
          <circle cx="24" cy="144" r="2.2" fill="#4ade80" opacity="0.85" />
          <circle cx="56" cy="140" r="2.5" fill="#86efac" opacity="0.8" />
          <circle cx="29" cy="152" r="1.8" fill="#d9f99d" opacity="0.75" />
          <circle cx="52" cy="150" r="2" fill="#22c55e" opacity="0.8" />
        </svg>
      </motion.div>
    );
  }

  if (method === "Blend") {
    return (
      <motion.div
        key="blend-rig"
        initial={{ opacity: 0, scale: 0.7 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.75 }}
        transition={{ duration: 0.24 }}
        className="pointer-events-none absolute inset-0 flex items-center justify-center z-30"
      >
        <svg viewBox="0 0 120 120" className="w-[120px] h-[120px] animate-vortex">
          <path
            d="M 60 18 A 42 42 0 0 1 100 54"
            fill="none"
            stroke="#e0f2fe"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.85"
          />
          <path
            d="M 102 64 A 42 42 0 0 1 62 102"
            fill="none"
            stroke={liquidColor}
            strokeWidth="3.5"
            strokeLinecap="round"
            opacity="0.9"
          />
          <path
            d="M 52 100 A 42 42 0 0 1 18 62"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.75"
          />
          <path
            d="M 24 44 A 34 34 0 0 1 64 26"
            fill="none"
            stroke="#bae6fd"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.8"
          />
        </svg>
      </motion.div>
    );
  }

  if (method === "Roll") {
    return (
      <motion.div
        key="roll-rig"
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -16 }}
        transition={{ duration: 0.26 }}
        className="pointer-events-none absolute top-0 inset-x-0 flex items-start justify-center z-30"
      >
        <svg viewBox="0 0 180 95" className="w-[180px] h-[95px] drop-shadow-[0_10px_18px_rgba(0,0,0,0.6)]">
          <defs>
            <linearGradient id="rollTin" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="45%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          {/* Left pouring tin */}
          <g transform="translate(36, 30) rotate(52)">
            <path d="M -14 -24 L 14 -24 L 11 22 L -11 22 Z" fill="url(#rollTin)" stroke="#e7c878" strokeWidth="1.2" />
          </g>
          {/* Right catching tin */}
          <g transform="translate(144, 48) rotate(-32)">
            <path d="M -14 -24 L 14 -24 L 11 22 L -11 22 Z" fill="url(#rollTin)" stroke="#e7c878" strokeWidth="1.2" />
          </g>
          {/* Cascading liquid ribbon */}
          <path
            d="M 54 34 Q 96 18 130 46"
            fill="none"
            stroke={liquidColor}
            strokeWidth="5"
            strokeLinecap="round"
            className="animate-pour"
          />
          <path
            d="M 55 33 Q 96 18 128 44"
            fill="none"
            stroke="#ffffff"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeLinecap="round"
            className="animate-pour"
          />
        </svg>
      </motion.div>
    );
  }

  return null;
};

export const CraftSequence: React.FC<CraftSequenceProps> = ({
  cocktail,
  customer,
  build,
  unit,
  onComplete,
}) => {
  const glassType = build.glass || cocktail.glass;
  const completedRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const steps = useMemo<CraftStep[]>(() => {
    const list: CraftStep[] = [];

    // 1. Stage Glassware & Ice
    list.push({
      id: "stage-glass",
      kind: "stage",
      title: build.ice !== "None" ? `Chill ${glassType} with ${build.ice}` : `Stage ${glassType}`,
      detail:
        build.ice !== "None"
          ? `Setting ${glassType} glass and dropping ${build.ice.toLowerCase()} ice`
          : `Setting ${glassType} glass neat on the mahogany bar`,
      duration: 720,
    });

    // 2. Pour each component sequentially
    const pourDuration = build.items.length > 5 ? 500 : 620;
    build.items.forEach((item, idx) => {
      list.push({
        id: `pour-${idx}-${item.key}`,
        kind: "pour",
        title: `Pour ${item.name}`,
        detail: `${convertAmount(item.amount, unit)} into the ${glassType.toLowerCase()}`,
        duration: pourDuration,
        item,
        itemIndex: idx,
      });
    });

    // 3. Apply chosen mixing technique
    const techInfo = methodDescription(build.method);
    list.push({
      id: "technique",
      kind: "technique",
      title: techInfo.title,
      detail: techInfo.detail,
      duration: build.method === "Shake" ? 1550 : build.method ? 1280 : 650,
    });

    // 4. Add each garnish one by one
    build.garnishes.forEach((g, idx) => {
      list.push({
        id: `garnish-${idx}-${g}`,
        kind: "garnish",
        title: `Garnish: ${g}`,
        detail: `Finishing the rim and aromatics with ${g.toLowerCase()}`,
        duration: 460,
        garnishName: g,
        garnishIndex: idx,
      });
    });

    // 5. Final presentation
    list.push({
      id: "present",
      kind: "present",
      title: `Serve to ${customer.name}`,
      detail: `Presenting ${cocktail.name} across the mahogany counter`,
      duration: 920,
    });

    return list;
  }, [build, cocktail.name, customer.name, glassType, unit]);

  const [stepIdx, setStepIdx] = useState(0);
  const [visibleIce, setVisibleIce] = useState<string>("None");
  const [visibleItems, setVisibleItems] = useState<BuildItem[]>([]);
  const [activeMethod, setActiveMethod] = useState<string | null>(null);
  const [visibleGarnishes, setVisibleGarnishes] = useState<string[]>([]);
  const [pourStream, setPourStream] = useState<{ color: string; seq: number } | null>(null);
  const [shakePhase, setShakePhase] = useState<"active" | "strain">("active");
  const [citrusMistSeq, setCitrusMistSeq] = useState<number>(0);

  const finishSequence = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
    onComplete();
  };

  useEffect(() => {
    completedRef.current = false;
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];

    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timersRef.current.push(id);
    };

    let elapsed = 0;

    steps.forEach((step, idx) => {
      schedule(() => {
        setStepIdx(idx);

        if (step.kind === "stage") {
          setVisibleItems([]);
          setVisibleGarnishes([]);
          setActiveMethod(null);
          setPourStream(null);
          if (build.ice !== "None") {
            schedule(() => {
              setVisibleIce(build.ice);
              playSound.clink();
            }, 220);
          } else {
            playSound.clink();
          }
        } else if (step.kind === "pour" && step.item && step.itemIndex !== undefined) {
          const poured = build.items.slice(0, step.itemIndex + 1);
          setVisibleItems(poured);
          setPourStream({ color: step.item.color, seq: idx + 1 });
          playSound.pour();
          schedule(() => {
            setPourStream((prev) => (prev?.seq === idx + 1 ? null : prev));
          }, Math.min(440, step.duration - 60));
        } else if (step.kind === "technique") {
          setPourStream(null);
          if (build.method === "Shake") {
            setShakePhase("active");
            playSound.shaker();
            schedule(() => playSound.shaker(), 440);
            // Transition into straining the unified, foamy cocktail
            schedule(() => {
              setShakePhase("strain");
              setActiveMethod("Shake");
              const primaryColor = build.items[0]?.color || "#e7c878";
              setPourStream({ color: primaryColor, seq: 900 });
              playSound.pour();
            }, 920);
            schedule(() => {
              setPourStream((prev) => (prev?.seq === 900 ? null : prev));
            }, 1440);
          } else if (build.method === "Stir") {
            playSound.stir();
            schedule(() => setActiveMethod("Stir"), 580);
          } else if (build.method === "Muddle") {
            playSound.muddle();
            schedule(() => setActiveMethod("Muddle"), 520);
          } else if (build.method === "Blend") {
            playSound.blend();
            schedule(() => setActiveMethod("Blend"), 580);
          } else if (build.method === "Roll") {
            playSound.pour();
            schedule(() => setActiveMethod("Roll"), 620);
          } else if (build.method === "Layer") {
            playSound.pour();
            setActiveMethod("Layer");
          } else if (build.method === "Build") {
            playSound.clink();
            setActiveMethod("Build");
          } else {
            playSound.clink();
          }
        } else if (step.kind === "garnish" && step.garnishIndex !== undefined) {
          const nextGarnishes = build.garnishes.slice(0, step.garnishIndex + 1);
          setVisibleGarnishes(nextGarnishes);
          playSound.clink();
          if (
            step.garnishName &&
            (step.garnishName.toLowerCase().includes("citrus") ||
              step.garnishName.toLowerCase().includes("twist"))
          ) {
            setCitrusMistSeq((n) => n + 1);
          }
        } else if (step.kind === "present") {
          setPourStream(null);
          playSound.clink();
        }
      }, elapsed);

      elapsed += step.duration;
    });

    schedule(() => {
      finishSequence();
    }, elapsed);

    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      timersRef.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [steps]);

  const currentStep = steps[stepIdx] || steps[steps.length - 1];
  const pouringIngredient =
    currentStep?.kind === "pour" && currentStep.item
      ? INGREDIENT_LOOKUP.get(currentStep.item.key) || null
      : null;

  const progressPct = Math.round(((stepIdx + 1) / steps.length) * 100);
  const dominantColor =
    build.items[build.items.length - 1]?.color || build.items[0]?.color || "#e7c878";

  const isShakingHideGlass =
    currentStep?.kind === "technique" && build.method === "Shake" && shakePhase === "active";

  return (
    <div className="space-y-6">
      {/* Top Unboxed Status Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#c9a24b]/15 text-xs">
        <div className="flex items-center gap-3 font-mono text-[#cbbba2] tabular-nums">
          <span>Preparing Order</span>
          <span aria-hidden="true" className="text-[#c9a24b]/40">·</span>
          <span className="text-[#e7c878]">{cocktail.name}</span>
          <span aria-hidden="true" className="text-[#c9a24b]/40">·</span>
          <span>
            Step {stepIdx + 1} of {steps.length}
          </span>
        </div>

        <button
          onClick={finishSequence}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#d8c8b0] hover:text-[#f8ecd4] bg-[#160d08] hover:bg-[#23150c] border border-[#c9a24b]/25 hover:border-[#c9a24b]/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Skip to Tasting</span>
          <FastForward className="w-3.5 h-3.5 text-[#c9a24b]" />
        </button>
      </div>

      {/* Main 2-Column Craft Choreography Theater */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* LEFT (7/12): LIVE CANDLE-LIT PREPARATION STAGE */}
        <section className="lg:col-span-7 relative rounded-2xl overflow-hidden border border-[#c9a24b]/30 bg-[#120905] shadow-[0_26px_80px_rgba(0,0,0,0.75)] flex flex-col justify-between min-h-[430px] sm:min-h-[470px]">
          {/* Painted Backbar + Counter Atmosphere */}
          <img
            src={ART_BACKBAR_WOOD}
            alt="Candle-lit mahogany back bar shelving"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0b0604]/80 via-[#120905]/72 to-[#0b0604]/95 pointer-events-none" />

          {/* Warm Overhead Candle Spotlight */}
          <div
            className="pointer-events-none absolute top-10 left-1/2 -translate-x-1/2 w-80 h-80 rounded-full blur-[90px] animate-candle transition-opacity duration-500"
            style={{
              backgroundColor:
                currentStep?.kind === "present"
                  ? "rgba(231, 200, 120, 0.24)"
                  : "rgba(255, 165, 68, 0.14)",
            }}
          />

          {/* Current Step Header Caption */}
          <div className="relative z-10 px-6 pt-6 text-center">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep?.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
              >
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#f8eedb]">
                  {currentStep?.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#cbbba2] mt-1">
                  {currentStep?.detail}
                </p>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Center Animated Barware & Glass Assembly Stage */}
          <div className="relative z-10 flex-1 flex items-center justify-center px-6 py-4 min-h-[280px]">
            <div className="relative w-[270px] h-[270px] flex items-end justify-center pb-3">
              {/* Tilting Pouring Bottle */}
              <AnimatePresence mode="wait">
                {pouringIngredient && (
                  <motion.div
                    key={currentStep.id}
                    initial={{ opacity: 0, x: 76, y: -38, rotate: -12 }}
                    animate={{ opacity: 1, x: 52, y: -14, rotate: -72 }}
                    exit={{ opacity: 0, x: 84, y: -44, rotate: -10 }}
                    transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                    className="pointer-events-none absolute top-2 right-4 z-30 origin-bottom-left"
                  >
                    <div className="scale-110 drop-shadow-[0_14px_24px_rgba(0,0,0,0.7)]">
                      <BottleVisual ingredient={pouringIngredient} />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Technique Barware Overlay */}
              <AnimatePresence>
                {currentStep?.kind === "technique" && (
                  <TechniqueRig
                    method={build.method}
                    phase={shakePhase}
                    liquidColor={dominantColor}
                  />
                )}
              </AnimatePresence>

              {/* Golden Citrus Zest Oil Mist Shimmer on Citrus Garnish */}
              {citrusMistSeq > 0 && currentStep?.kind === "garnish" && (
                <div
                  key={`mist-${citrusMistSeq}`}
                  className="pointer-events-none absolute top-8 left-1/2 -translate-x-1/2 z-30 animate-mist"
                >
                  <svg viewBox="0 0 110 46" className="w-28 h-12">
                    <circle cx="32" cy="24" r="1.8" fill="#fde047" />
                    <circle cx="46" cy="14" r="2.2" fill="#facc15" />
                    <circle cx="58" cy="20" r="1.6" fill="#fef08a" />
                    <circle cx="72" cy="12" r="2" fill="#fbbf24" />
                    <circle cx="80" cy="26" r="1.5" fill="#fde047" />
                    <circle cx="40" cy="30" r="1.3" fill="#fef9c3" />
                    <circle cx="64" cy="29" r="1.4" fill="#fde047" />
                  </svg>
                </div>
              )}

              {/* The Hero Cocktail Glass Coming Together Live */}
              <motion.div
                initial={{ opacity: 0, y: 18, scale: 0.94 }}
                animate={{
                  opacity: isShakingHideGlass ? 0.22 : 1,
                  y: currentStep?.kind === "present" ? -4 : 0,
                  scale: currentStep?.kind === "present" ? 1.07 : 1,
                }}
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-20"
              >
                <GlassVisual
                  glassType={glassType}
                  items={visibleItems}
                  ice={visibleIce}
                  garnish={visibleGarnishes}
                  method={activeMethod}
                  pourStream={pourStream}
                  className="w-[186px] h-[226px]"
                />
              </motion.div>
            </div>
          </div>

          {/* Lacquered Mahogany Bar Counter Surface & Brass Progress Rail */}
          <div className="relative z-10 border-t border-[#c9a24b]/40 px-6 py-4 bg-[#1c0f08] overflow-hidden">
            <img
              src={ART_BAR_COUNTER}
              alt="Mahogany bar surface"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none"
            />
            <div className="relative z-10 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono text-[#cbbba2] tabular-nums">
                <span>
                  {glassType} · {visibleIce === "None" ? "Neat" : `${visibleIce} ice`}
                  {activeMethod ? ` · ${activeMethod}` : ""}
                </span>
                <span className="text-[#e7c878]">
                  {visibleItems.length}/{build.items.length} poured
                </span>
              </div>

              {/* Smooth Brass Progress Hairline */}
              <div className="h-1 w-full bg-[#0b0604]/80 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#b98f3b] to-[#f2d68d] transition-all duration-300 ease-out"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT (5/12): LIVE BUILD CHECKLIST LEDGER */}
        <aside className="lg:col-span-5 bg-[#150c07] border border-[#c9a24b]/22 rounded-2xl p-6 flex flex-col justify-between shadow-xl">
          <div className="space-y-4">
            <div className="flex items-baseline justify-between pb-3 border-b border-[#c9a24b]/15">
              <h3 className="font-serif text-lg font-semibold text-[#f3e7d2]">
                Preparation Ledger
              </h3>
              <span className="font-mono text-xs text-[#9d8c73]">
                For {customer.name}
              </span>
            </div>

            <ol className="divide-y divide-[#c9a24b]/10 max-h-[340px] overflow-y-auto speakeasy-scroll pr-1">
              {steps.map((step, idx) => {
                const isDone = idx < stepIdx;
                const isCurrent = idx === stepIdx;

                return (
                  <li
                    key={step.id}
                    className={`py-2.5 flex items-center justify-between gap-3 transition-opacity duration-200 ${
                      isCurrent
                        ? "opacity-100"
                        : isDone
                        ? "opacity-80"
                        : "opacity-38"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border font-mono text-[10px] tabular-nums ${
                          isDone
                            ? "bg-[#c9a24b]/20 border-[#c9a24b] text-[#e7c878]"
                            : isCurrent
                            ? "bg-[#c9a24b] border-[#f2d68d] text-[#140b06] font-semibold"
                            : "border-[#c9a24b]/25 text-[#8c7b63]"
                        }`}
                      >
                        {isDone ? <Check className="w-3 h-3" /> : idx + 1}
                      </span>

                      <div className="min-w-0">
                        <div
                          className={`text-sm font-medium truncate ${
                            isCurrent ? "text-[#f8eedb]" : "text-[#d4c4aa]"
                          }`}
                        >
                          {step.title}
                        </div>
                        {step.kind === "pour" && step.item && (
                          <div className="text-[11px] font-mono text-[#9d8c73] tabular-nums">
                            {convertAmount(step.item.amount, unit)}
                          </div>
                        )}
                      </div>
                    </div>

                    {step.kind === "pour" && step.item && (
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20"
                        style={{ backgroundColor: step.item.color }}
                        aria-hidden="true"
                      />
                    )}
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="pt-4 mt-4 border-t border-[#c9a24b]/15 text-xs text-[#9d8c73] flex items-center justify-between gap-3">
            <span>Craft sequence advances automatically</span>
            <button
              onClick={finishSequence}
              className="text-[#e7c878] hover:text-[#f8e6b4] font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              Skip now
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default CraftSequence;
