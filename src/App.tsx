import React, { useState, useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Wine,
  X,
} from "lucide-react";
import { COCKTAILS, INGREDIENTS } from "./data";
import { Cocktail, Ingredient, Patron, GameBuild } from "./types";
import BottleVisual from "./components/BottleVisual";
import GlassVisual from "./components/GlassVisual";
import PatronVisual, { PatronMood } from "./components/PatronVisual";
import RecipeBookModal from "./components/RecipeBookModal";
import TasteExplorer from "./components/TasteExplorer";
import CraftSequence from "./components/CraftSequence";
import { playSound } from "./utils/audio";
import { convertAmount, renderOrderMessage } from "./utils";

// Generated painterly game illustrations
import ART_TITLE_HERO from "./assets/images/speakeasy_title_hero_1796502384043.jpg";
import ART_FRONT_SALOON from "./assets/images/saloon_front_backdrop_1796502385358.jpg";
import ART_BACKBAR_WOOD from "./assets/images/backbar_shelving_wood_1796502386653.jpg";
import ART_BAR_COUNTER from "./assets/images/mahogany_bar_counter_1796502387813.jpg";

// Constant arrays for randomized customer generation
const SKIN = ["#f2c9a0", "#e3aa78", "#c98850", "#9c6638", "#7a4a26", "#5a3418", "#f7d7b5"];
const HAIR = ["#1c1410", "#3a2418", "#5a3a1e", "#8a5a2a", "#caa24b", "#b0b0b0", "#7a1f12", "#2a2a3a"];
const SHIRT = ["#2e4a57", "#5e2d3b", "#3c4b32", "#483a58", "#243445", "#5a492e", "#693224", "#32302f", "#385449"];
const NAMES = [
  "Margot", "Theo", "Priya", "Dmitri", "Lena", "Marcus", "Aiko", "Sofia", "Omar", "Greta",
  "Hassan", "Yuki", "Camille", "Bjorn", "Nadia", "Felix", "Rosa", "Kwame", "Ingrid", "Mateo",
  "Zara", "Elliot", "Lucia", "Sven", "Amara", "Diego", "Astrid", "Jin", "Cleo", "Nikolai",
];
const NOTES = [
  "Long day at work.", "It's my birthday.", "First time in this city.", "Meeting someone here.",
  "Just got off a flight.", "Celebrating a promotion.", "Rainy night out there.", "Heard this place is the best.",
  "Treat yourself, right?", "My usual haunt.", "Need to unwind.", "Date's running late.", "",
];
const ORDERS = [
  "Could I get a {d}, please?", "I'll have a {d}.", "One {d} for me.", "Make it a {d} tonight.",
  "A {d}, when you get a moment.", "Hit me with a {d}.", "{d}, please — your best.", "Let's do a {d}.",
];

// Craft options
const GLASSES = [
  "Rocks", "Coupe", "Martini", "Highball", "Collins", "Flute",
  "Wine Glass", "Copper Mug", "Hurricane", "Shot", "Mug",
];
const METHODS = ["Shake", "Stir", "Build", "Muddle", "Blend", "Layer", "Roll"];
const ICES = ["None", "Cubed", "Large Cube", "Crushed"];
const GARNISHES = [
  "None",
  "Citrus twist",
  "Citrus wedge",
  "Cherry",
  "Olive",
  "Cocktail onion",
  "Mint sprig",
  "Cucumber",
  "Salt rim",
  "Sugar rim",
  "Grated nutmeg",
  "Bitters drops",
  "Fruit",
];

// Shelf categories
const CATS = [
  ["all", "All"], ["whiskey", "Whisky"], ["gin", "Gin"], ["vodka", "Vodka"], ["rum", "Rum"],
  ["agave", "Agave"], ["brandy", "Brandy"], ["amaro", "Amari"], ["fortified", "Vermouth"],
  ["liqueur", "Liqueurs"], ["sparkling", "Sparkling"], ["bitters", "Bitters"], ["absinthe", "Absinthe"],
  ["syrup", "Syrups"], ["juice", "Juices"], ["mixer", "Mixers"], ["dairy", "Dairy"], ["pantry", "Pantry"],
];

const CAT_LABEL: Record<string, string> = {
  all: "Full Back Bar", whiskey: "Whisky & Bourbon", gin: "Botanical Gins", vodka: "Vodka",
  rum: "Aged & White Rum", agave: "Agave & Tequila", brandy: "Brandy & Cognac",
  amaro: "Amari & Aperitifs", fortified: "Vermouth & Fortified Wine", liqueur: "Liqueurs",
  sparkling: "Sparkling & Champagne", bitters: "Aromatic Bitters", absinthe: "Absinthe",
  syrup: "House Syrups", juice: "Fresh Juices", mixer: "Mixers & Sodas",
  dairy: "Dairy & Cream", pantry: "Pantry & Botanicals",
};

const LADDER = [
  "Rinse", "Dash", "2 Dashes", "3 Dashes", "Barspoon", "To taste",
  "Handful", "Muddle", "0.25 oz", "0.5 oz", "0.75 oz", "1 oz", "1.25 oz",
  "1.5 oz", "2 oz", "2.5 oz", "3 oz", "4 oz", "Top",
];

function defaultAmount(cat: string): string {
  switch (cat) {
    case "bitters": return "Dash";
    case "absinthe": return "Rinse";
    case "syrup": return "0.5 oz";
    case "liqueur": return "0.75 oz";
    case "mixer":
    case "sparkling": return "Top";
    case "juice": return "0.75 oz";
    case "dairy": return "1 oz";
    case "pantry": return "To taste";
    case "fortified": return "1 oz";
    default: return "2 oz";
  }
}

function stepAmt(cur: string, dir: number): string {
  let i = LADDER.indexOf(cur);
  if (i < 0) i = LADDER.indexOf("1 oz");
  const nextIdx = Math.max(0, Math.min(LADDER.length - 1, i + dir));
  return LADDER[nextIdx];
}

function ozOf(s: string): number | null {
  const m = String(s).match(/([\d.]+)\s*oz/i);
  return m ? parseFloat(m[1]) : null;
}

interface VolumeToken {
  type: "oz" | "dash" | "rinse" | "top" | "spoon" | "special";
  v?: number;
}

function tokenOf(s: string): VolumeToken {
  const t = String(s).toLowerCase();
  const oz = ozOf(t);
  if (oz !== null) return { type: "oz", v: oz };
  if (t.includes("dash")) return { type: "dash" };
  if (t.includes("rinse")) return { type: "rinse" };
  if (t.includes("top")) return { type: "top" };
  if (t.includes("barspoon") || t.includes("tsp") || t.includes("spoon")) {
    return { type: "spoon" };
  }
  return { type: "special" };
}

function amountMatch(recipeStr: string, playerStr: string): "exact" | "close" | "off" {
  const r = tokenOf(recipeStr);
  const p = tokenOf(playerStr);
  if (r.type === "special") return "exact";
  if (r.type === "oz" && p.type === "oz" && r.v !== undefined && p.v !== undefined) {
    const diff = Math.abs(r.v - p.v);
    return diff <= 0.3 ? "exact" : diff <= 0.75 ? "close" : "off";
  }
  if (r.type === p.type) return "exact";
  if ((r.type === "dash" && p.type === "spoon") || (r.type === "spoon" && p.type === "dash")) {
    return "close";
  }
  return "off";
}

const GARNISH_KEYWORDS: Record<string, string[]> = {
  "salt rim": ["salt", "tajin", "chili"],
  "sugar rim": ["sugar"],
  "citrus twist": ["twist", "peel", "zest", "wheel", "slice", "lemon", "orange", "lime", "grapefruit"],
  "citrus wedge": ["wedge", "wheel", "slice", "lime", "lemon", "orange", "grapefruit"],
  "cherry": ["cherr"],
  "olive": ["olive"],
  "cocktail onion": ["onion"],
  "mint sprig": ["mint", "basil", "rosemary", "sage", "herb", "thyme", "celery", "sprig"],
  "cucumber": ["cucumber"],
  "grated nutmeg": ["nutmeg", "cinnamon", "coffee", "bean", "espresso", "chocolate", "cocoa", "pepper"],
  "bitters drops": ["bitters"],
  "fruit": ["pineapple", "strawberry", "watermelon", "berry", "passion", "apple", "lychee", "fruit", "peach", "coconut"],
};

function evaluateGarnishMatch(
  expectedGarnish: string,
  selectedGarnishes: string[]
): "exact" | "partial" | "none" {
  const requiresGarnish = expectedGarnish !== "None";
  if (!requiresGarnish) {
    return selectedGarnishes.length === 0 ? "exact" : "none";
  }
  if (selectedGarnishes.length === 0) return "none";

  const expectedLower = expectedGarnish.toLowerCase();
  const hasSemanticMatch = selectedGarnishes.some((g) => {
    const gLower = g.toLowerCase();
    if (expectedLower.includes(gLower)) return true;
    const keywords = GARNISH_KEYWORDS[gLower] || [];
    return keywords.some((kw) => expectedLower.includes(kw));
  });

  return hasSemanticMatch ? "exact" : "partial";
}

const CONGRATS: Record<number, string[]> = {
  3: [
    "Now that is a proper cocktail. Worth every penny.",
    "Flawless balance. You truly know your craft.",
    "I'm telling everyone about this bar.",
    "Easily the finest pour I've had all year.",
  ],
  2: [
    "Solid pour — thank you kindly.",
    "That hits the spot on a night like tonight.",
    "Good stuff, cheers to you.",
    "Nicely done. I'll be back for another.",
  ],
  1: [
    "It's drinkable, I suppose, though a bit off.",
    "Not quite the classic ratio, but I'll sip it.",
    "Hmm. Something's missing from the balance.",
    "Close, though not quite what I pictured.",
  ],
  0: [
    "This isn't what I ordered at all.",
    "Afraid I'll have to send this one back.",
    "Did you check the ticket before pouring?",
    "I think you mixed up my order.",
  ],
};

interface RoundOutcome {
  stars: number;
  totalScore: number;
  missing: string[];
  extras: string[];
  exactCount: number;
  closeCount: number;
  quote: string;
}

/** Graceful resilient scene image layer with styled mahogany fallback */
const SceneBackdrop: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = "" }) => {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export default function App() {
  const [screen, setScreen] = useState<
    "title" | "front" | "back" | "crafting" | "result" | "discover"
  >("title");
  const [isReplayingCraft, setIsReplayingCraft] = useState(false);

  // Shift configuration & live metrics
  const [mode, setMode] = useState<"learn" | "service">("service");
  const [maxIngredients, setMaxIngredients] = useState(99);
  const [shiftLabel, setShiftLabel] = useState("Classic Catalog");

  const [score, setScore] = useState(0);
  const [served, setServed] = useState(0);
  const [streak, setStreak] = useState(0);

  // Persistent lifetime records
  const [highScore, setHighScore] = useState(0);
  const [lifetimeServed, setLifetimeServed] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);

  // Current round state
  const [cocktail, setCocktail] = useState<Cocktail | null>(null);
  const [customer, setCustomer] = useState<Patron | null>(null);
  const [build, setBuild] = useState<GameBuild>({
    glass: null,
    items: [],
    method: null,
    ice: "Cubed",
    garnishes: [],
  });
  const [peeksLeft, setPeeksLeft] = useState(3);
  const [roundOutcome, setRoundOutcome] = useState<RoundOutcome | null>(null);
  const [lastPouredKey, setLastPouredKey] = useState<string | null>(null);
  const [pourStream, setPourStream] = useState<{ color: string; seq: number } | null>(null);
  const pourTimerRef = useRef<number | null>(null);
  const [showLearnNotes, setShowLearnNotes] = useState(true);

  // Back bar shelving controls
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("all");

  // Companion modal controls
  const [companionOpen, setCompanionOpen] = useState(false);
  const [companionTab, setCompanionTab] = useState<"recipes" | "cabinet">("recipes");

  // Measurement unit
  const [unit, setUnit] = useState<"oz" | "cl">("oz");

  useEffect(() => {
    const savedHighScore = localStorage.getItem("lastcall_hi_score");
    const savedLtServed = localStorage.getItem("lastcall_lt_served");
    const savedBestStreak = localStorage.getItem("lastcall_best_streak");
    if (savedHighScore) setHighScore(parseInt(savedHighScore, 10));
    if (savedLtServed) setLifetimeServed(parseInt(savedLtServed, 10));
    if (savedBestStreak) setBestStreak(parseInt(savedBestStreak, 10));
  }, []);

  const openCompanion = (tab: "recipes" | "cabinet" = "recipes") => {
    playSound.clink();
    setCompanionTab(tab);
    setCompanionOpen(true);
  };

  const updateLifetimeStats = (newRoundScore: number, finalStars: number) => {
    const nextScore = score + newRoundScore;
    const nextServed = served + 1;
    const nextStreak = finalStars >= 2 ? streak + 1 : 0;

    setScore(nextScore);
    setServed(nextServed);
    setStreak(nextStreak);

    const savedHi = Math.max(highScore, nextScore);
    const savedLt = lifetimeServed + 1;
    const savedBestStr = Math.max(bestStreak, nextStreak);

    setHighScore(savedHi);
    setLifetimeServed(savedLt);
    setBestStreak(savedBestStr);

    localStorage.setItem("lastcall_hi_score", savedHi.toString());
    localStorage.setItem("lastcall_lt_served", savedLt.toString());
    localStorage.setItem("lastcall_best_streak", savedBestStr.toString());
  };

  const generateCustomer = (): Patron => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    return {
      name: pick(NAMES),
      skin: pick(SKIN),
      hair: pick(HAIR),
      shirt: pick(SHIRT),
      hairStyle: Math.floor(Math.random() * 4),
      beard: Math.random() < 0.28,
      glasses: Math.random() < 0.32,
      hat: Math.random() < 0.16,
      smile: Math.random() < 0.65,
      note: pick(NOTES),
      order: pick(ORDERS),
    };
  };

  const startShift = (selectedMode: "learn" | "service", maxIngs: number, label: string) => {
    playSound.clink();
    setMode(selectedMode);
    setMaxIngredients(maxIngs);
    setShiftLabel(label);
    setScore(0);
    setServed(0);
    setStreak(0);
    triggerNewCustomer(selectedMode, maxIngs);
  };

  const triggerNewCustomer = (activeMode = mode, currentMax = maxIngredients) => {
    const eligiblePool = COCKTAILS.filter((c) => c.recipe.length <= currentMax);
    const activeCk = eligiblePool[Math.floor(Math.random() * eligiblePool.length)];
    const activePatron = generateCustomer();

    setCocktail(activeCk);
    setCustomer(activePatron);
    setRoundOutcome(null);
    setBuild({
      glass: null,
      items: [],
      method: null,
      ice: "Cubed",
      garnishes: [],
    });
    setPeeksLeft(activeMode === "learn" ? 99 : 3);
    setSearch("");
    setActiveCategory("all");
    setShowLearnNotes(true);
    setScreen("front");
  };

  const handlePracticeCocktail = (selected: Cocktail) => {
    playSound.clink();
    setMode("learn");
    setMaxIngredients(99);
    setShiftLabel("Taste Discovery");
    setCocktail(selected);
    setCustomer(generateCustomer());
    setRoundOutcome(null);
    setBuild({
      glass: selected.glass,
      items: [],
      method: null,
      ice: selected.ice,
      garnishes: [],
    });
    setPeeksLeft(99);
    setSearch("");
    setActiveCategory("all");
    setShowLearnNotes(true);
    setScreen("back");
  };

  const handleTurnToBar = () => {
    playSound.clink();
    setScreen("back");
  };

  const handleAddIngredient = (key: string) => {
    const ing = INGREDIENTS.find((i) => i.key === key);
    if (!ing) return;

    playSound.pour();
    setLastPouredKey(key);
    setTimeout(() => setLastPouredKey((prev) => (prev === key ? null : prev)), 260);

    // Trigger animated pour stream and surface ripple inside GlassVisual
    const seq = Date.now();
    setPourStream({ color: ing.color, seq });
    if (pourTimerRef.current) window.clearTimeout(pourTimerRef.current);
    pourTimerRef.current = window.setTimeout(() => {
      setPourStream((prev) => (prev?.seq === seq ? null : prev));
    }, 520);

    setBuild((b) => {
      const updatedItems = [
        ...b.items,
        {
          key,
          name: ing.name,
          color: ing.color,
          category: ing.category,
          amount: defaultAmount(ing.category),
        },
      ];
      const nextGlass = b.glass ? b.glass : cocktail?.glass || "Rocks";
      return {
        ...b,
        glass: nextGlass,
        items: updatedItems,
      };
    });
  };

  const handleToggleGarnish = (ga: string) => {
    playSound.clink();
    setBuild((b) => {
      const nextGlass = b.glass ? b.glass : cocktail?.glass || "Rocks";
      if (ga === "None") {
        return { ...b, glass: nextGlass, garnishes: [] };
      }
      const exists = b.garnishes.includes(ga);
      let nextGarnishes = exists
        ? b.garnishes.filter((item) => item !== ga)
        : [...b.garnishes, ga];
      // Keep Salt rim and Sugar rim mutually exclusive so rims stay clean
      if (!exists && ga === "Salt rim") {
        nextGarnishes = nextGarnishes.filter((item) => item !== "Sugar rim");
      } else if (!exists && ga === "Sugar rim") {
        nextGarnishes = nextGarnishes.filter((item) => item !== "Salt rim");
      }
      return {
        ...b,
        glass: nextGlass,
        garnishes: nextGarnishes,
      };
    });
  };

  const handleRemoveIngredientIdx = (idx: number) => {
    playSound.miss();
    setBuild((b) => {
      const copy = [...b.items];
      copy.splice(idx, 1);
      return { ...b, items: copy };
    });
  };

  const handleStepAmount = (idx: number, direction: number) => {
    playSound.pour();
    setBuild((b) => {
      const copy = [...b.items];
      const target = copy[idx];
      if (target) {
        copy[idx] = { ...target, amount: stepAmt(target.amount, direction) };
      }
      return { ...b, items: copy };
    });
  };

  const handleTriggerPeek = () => {
    if (peeksLeft <= 0 && mode !== "learn") return;
    if (mode !== "learn") setPeeksLeft((p) => p - 1);
    openCompanion("recipes");
  };

  const evaluateBuild = (): RoundOutcome => {
    if (!cocktail) {
      return { stars: 0, totalScore: 0, missing: [], extras: [], exactCount: 0, closeCount: 0, quote: CONGRATS[0][0] };
    }
    const b = build;
    const reqKeys = cocktail.recipe.map((r) => r.key);
    const reqSet = new Set(reqKeys);
    const buildKeys = b.items.map((it) => it.key);
    const buildSet = new Set<string>(buildKeys);

    const matches = reqKeys.filter((k) => buildSet.has(k));
    const missing = reqKeys.filter((k) => !buildSet.has(k));
    const extras: string[] = Array.from(buildSet).filter((k) => !reqSet.has(k));

    const ingredientPts = (matches.length / reqKeys.length) * 55;

    let exactCount = 0;
    let closeCount = 0;
    cocktail.recipe.forEach((req) => {
      const equivalentBuilds = b.items.filter((it) => it.key === req.key);
      if (!equivalentBuilds.length) return;
      let rating: "exact" | "close" | "off" = "off";
      for (const eb of equivalentBuilds) {
        const matchingQuality = amountMatch(req.amount, eb.amount);
        if (matchingQuality === "exact") rating = "exact";
        if (matchingQuality === "close" && rating !== "exact") rating = "close";
      }
      if (rating === "exact") exactCount++;
      if (rating === "close") closeCount++;
    });

    const amountPts = ((exactCount + closeCount * 0.5) / reqKeys.length) * 20;
    const glassPts = b.glass === cocktail.glass ? 7 : 0;
    const methodPts = b.method === cocktail.method ? 8 : 0;
    let icePts = b.ice === cocktail.ice ? 4 : 0;
    if (!icePts && (b.ice !== "None") === (cocktail.ice !== "None")) icePts = 2;

    let garnishPts = 0;
    const garnishMatch = evaluateGarnishMatch(cocktail.garnish, b.garnishes);
    if (cocktail.garnish === "None") {
      garnishPts = garnishMatch === "exact" ? 4 : 0;
    } else {
      garnishPts = garnishMatch === "exact" ? 6 : garnishMatch === "partial" ? 3 : 0;
    }

    const excessPenalty = extras.length * 10;
    const perfectShiftBonus = extras.length === 0 && missing.length === 0 ? 5 : 0;

    let totalScore = Math.round(
      ingredientPts + amountPts + glassPts + methodPts + icePts + garnishPts + perfectShiftBonus - excessPenalty
    );
    totalScore = Math.min(100, Math.max(0, totalScore));

    const stars = totalScore >= 88 ? 3 : totalScore >= 68 ? 2 : totalScore >= 42 ? 1 : 0;
    const quotes = CONGRATS[stars] || CONGRATS[0];
    const quote = quotes[Math.floor(Math.random() * quotes.length)];

    return { stars, totalScore, missing, extras, exactCount, closeCount, quote };
  };

  const handleServeDrink = () => {
    const outcome = evaluateBuild();
    setRoundOutcome(outcome);
    updateLifetimeStats(outcome.totalScore, outcome.stars);
    setIsReplayingCraft(false);
    setScreen("crafting");
  };

  const handleCraftComplete = () => {
    if (!isReplayingCraft && roundOutcome) {
      if (roundOutcome.stars >= 2) {
        setTimeout(() => playSound.success(), 180);
      } else {
        setTimeout(() => playSound.miss(), 180);
      }
    }
    setIsReplayingCraft(false);
    setScreen("result");
  };

  const handleReplayCraft = () => {
    playSound.clink();
    setIsReplayingCraft(true);
    setScreen("crafting");
  };

  const visibleIngredients = INGREDIENTS.filter((item) => {
    const matchesCategory = activeCategory === "all" || item.category === activeCategory;
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const patronResultMood: PatronMood = !roundOutcome
    ? "ordering"
    : roundOutcome.stars === 3
    ? "delighted"
    : roundOutcome.stars === 2
    ? "pleased"
    : roundOutcome.stars === 1
    ? "unsure"
    : "unhappy";

  return (
    <div className="min-h-screen flex flex-col bg-[#0b0604] text-[#f3e7d2] selection:bg-[#c9a24b]/30">
      {/* ==================================================================== */}
      {/* TOP BAR CONTRACT: 1-Line Wordmark — Clean Links — 1 Primary Action   */}
      {/* ==================================================================== */}
      <header className="sticky top-0 z-30 bg-[#0d0704]/92 backdrop-blur-md border-b border-[#c9a24b]/18">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            onClick={() => {
              if (screen !== "title") {
                playSound.clink();
                setScreen("title");
              }
            }}
            className="font-serif text-xl sm:text-2xl font-bold tracking-wide text-[#e7c878] hover:text-[#f6e3ad] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            The Last Call
          </button>

          {/* Zone 2: Clean single-line Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#bba98f]">
            <button
              onClick={() => {
                playSound.clink();
                setScreen("title");
              }}
              className={`hover:text-[#f3e7d2] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                screen === "title" ? "text-[#f3e7d2]" : ""
              }`}
            >
              Saloon
            </button>
            <button
              onClick={() => {
                playSound.clink();
                setScreen("discover");
              }}
              className={`hover:text-[#f3e7d2] transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                screen === "discover" ? "text-[#e7c878]" : ""
              }`}
            >
              Taste Explorer
            </button>
            <button
              onClick={() => openCompanion("recipes")}
              className="hover:text-[#f3e7d2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Recipe Book
            </button>
            <button
              onClick={() => openCompanion("cabinet")}
              className="hover:text-[#f3e7d2] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              My Cabinet
            </button>
            <button
              onClick={() => {
                playSound.clink();
                setUnit((u) => (u === "oz" ? "cl" : "oz"));
              }}
              className="hover:text-[#f3e7d2] transition-colors cursor-pointer whitespace-nowrap shrink-0 font-mono text-xs tabular-nums"
              title="Switch pour measurement units"
            >
              Units: {unit.toUpperCase()}
            </button>
          </nav>

          {/* Zone 3: Single Primary Header Action */}
          <div className="shrink-0">
            <button
              onClick={() => openCompanion("recipes")}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#160d07] bg-[#d4af59] hover:bg-[#e7c878] rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Companion Book</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 sm:py-8">
        <AnimatePresence mode="wait">
          {/* ================================================================ */}
          {/* SCREEN 1: TITLE / SALOON ENTRANCE                                */}
          {/* ================================================================ */}
          {screen === "title" && (
            <motion.div
              key="title"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-8"
            >
              {/* Atmospheric Painted Speakeasy Hero Frame */}
              <section className="relative rounded-2xl overflow-hidden border border-[#c9a24b]/30 bg-[#140b07] shadow-[0_24px_70px_rgba(0,0,0,0.65)] min-h-[380px] sm:min-h-[430px] flex items-end">
                <SceneBackdrop
                  src={ART_TITLE_HERO}
                  alt="Candle-lit 1920s mahogany speakeasy bar counter and illuminated bottle shelves"
                  className="absolute inset-0 w-full h-full object-cover object-center"
                />
                {/* Measured Contrast Scrim */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#0c0603]/95 via-[#0e0704]/78 to-[#0c0603]/30" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0b0604]/90 via-transparent to-[#0b0604]/30" />

                {/* Subtle Ambient Candlelight Aura */}
                <div className="pointer-events-none absolute -top-12 left-1/3 w-96 h-96 rounded-full bg-[#ff9d2f]/12 blur-[90px] animate-candle" />

                <div className="relative z-10 w-full p-7 sm:p-12 max-w-2xl">
                  <p className="font-mono text-xs tracking-wider text-[#e7c878] mb-3">
                    Speakeasy Academy · {COCKTAILS.length} Classic &amp; Modern Formulas
                  </p>
                  <h1 className="font-serif text-4xl sm:text-6xl font-bold text-[#f8eedb] leading-[1.08] tracking-tight mb-4">
                    The Last Call
                  </h1>
                  <p className="text-sm sm:text-base text-[#d9cab3] leading-relaxed max-w-xl mb-7">
                    Step behind the lacquered mahogany bar of a candle-lit speakeasy. Read patron
                    tickets, pull spirits from the illuminated back bar, measure every pour, and
                    master a century of classic cocktails by heart.
                  </p>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => startShift("learn", 99, "Academy Shift")}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-[#160d07] bg-gradient-to-b from-[#edd289] to-[#c9a24b] hover:brightness-110 rounded-lg shadow-lg transition-all cursor-pointer whitespace-nowrap"
                    >
                      <span>Start Academy Shift</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        playSound.clink();
                        setScreen("discover");
                      }}
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#f3e7d2] bg-[#1a1009]/85 hover:bg-[#28180d] border border-[#c9a24b]/40 hover:border-[#e7c878] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-4 h-4 text-[#e7c878]" />
                      <span>Taste Explorer</span>
                    </button>
                  </div>
                </div>
              </section>

              {/* Shift Ledger Selection Grid */}
              <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Core Modes */}
                <div className="bg-[#150c07] border border-[#c9a24b]/20 rounded-xl p-6">
                  <div className="flex items-baseline justify-between pb-3 mb-4 border-b border-[#c9a24b]/15">
                    <h2 className="font-serif text-xl font-semibold text-[#f3e7d2]">
                      Shift Modes
                    </h2>
                    <span className="text-xs text-[#9d8c73]">
                      Full {COCKTAILS.length}-drink catalog
                    </span>
                  </div>

                  <div className="divide-y divide-[#c9a24b]/12">
                    <button
                      onClick={() => startShift("learn", 99, "Academy Learning")}
                      className="w-full py-4 first:pt-1 flex items-center justify-between gap-4 text-left group cursor-pointer"
                    >
                      <div>
                        <div className="font-serif text-base font-semibold text-[#e7c878] group-hover:text-[#f8ecd4] transition-colors">
                          Academy Learning Mode
                        </div>
                        <p className="text-xs text-[#b8a78e] mt-1 leading-relaxed">
                          Exact measurements, glassware, and techniques print right on the order
                          ticket while you practice.
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#c9a24b] shrink-0 transition-transform group-hover:translate-x-1" />
                    </button>

                    <button
                      onClick={() => startShift("service", 99, "Master Service")}
                      className="w-full py-4 last:pb-1 flex items-center justify-between gap-4 text-left group cursor-pointer"
                    >
                      <div>
                        <div className="font-serif text-base font-semibold text-[#e7c878] group-hover:text-[#f8ecd4] transition-colors">
                          Master Service (Memory)
                        </div>
                        <p className="text-xs text-[#b8a78e] mt-1 leading-relaxed">
                          Mix every patron's order purely from memory. You have 3 companion peeks
                          per round if you get stumped.
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#c9a24b] shrink-0 transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>

                {/* Curated Roster Difficulty */}
                <div className="bg-[#150c07] border border-[#c9a24b]/20 rounded-xl p-6">
                  <div className="flex items-baseline justify-between pb-3 mb-4 border-b border-[#c9a24b]/15">
                    <h2 className="font-serif text-xl font-semibold text-[#f3e7d2]">
                      Curated Service Shifts
                    </h2>
                    <span className="text-xs text-[#9d8c73]">Memory training tiers</span>
                  </div>

                  <div className="divide-y divide-[#c9a24b]/12">
                    <button
                      onClick={() => startShift("service", 3, "Three-Bottle Classics")}
                      className="w-full py-4 first:pt-1 flex items-center justify-between gap-4 text-left group cursor-pointer"
                    >
                      <div>
                        <div className="font-serif text-base font-semibold text-[#e7c878] group-hover:text-[#f8ecd4] transition-colors">
                          Easy Shift — 3 Ingredients Max
                        </div>
                        <p className="text-xs text-[#b8a78e] mt-1 leading-relaxed">
                          Foundational builds like Negronis, Daiquiris, Martinis, and Gimlets with
                          three bottles or fewer.
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#c9a24b] shrink-0 transition-transform group-hover:translate-x-1" />
                    </button>

                    <button
                      onClick={() => startShift("service", 4, "Four-Bottle Classics")}
                      className="w-full py-4 last:pb-1 flex items-center justify-between gap-4 text-left group cursor-pointer"
                    >
                      <div>
                        <div className="font-serif text-base font-semibold text-[#e7c878] group-hover:text-[#f8ecd4] transition-colors">
                          Intermediate Shift — 4 Ingredients Max
                        </div>
                        <p className="text-xs text-[#b8a78e] mt-1 leading-relaxed">
                          Expands the menu to four-part signatures including Last Words, Paper
                          Planes, and Whiskey Sours.
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[#c9a24b] shrink-0 transition-transform group-hover:translate-x-1" />
                    </button>
                  </div>
                </div>
              </section>

              {/* Featured Discovery Mode: Taste Explorer */}
              <section className="bg-gradient-to-r from-[#190f08] via-[#150c07] to-[#1b1008] border border-[#c9a24b]/28 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="inline-flex items-center gap-2 font-mono text-xs text-[#e7c878]">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>New Discovery Mode · Palate Matcher</span>
                  </div>
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#f8eedb]">
                    Taste Explorer — Discover Drinks by Ingredients You Love
                  </h2>
                  <p className="text-xs sm:text-sm text-[#cbbba2] leading-relaxed">
                    Tap any spirits, liqueurs, citrus, or mixers you enjoy to uncover tailored
                    cocktails across all {COCKTAILS.length} recipes — then step straight behind the
                    bar to mix your favorites.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    onClick={() => {
                      playSound.clink();
                      setScreen("discover");
                    }}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#160d07] bg-gradient-to-b from-[#edd289] to-[#c9a24b] hover:brightness-110 rounded-lg shadow-md transition-all cursor-pointer whitespace-nowrap"
                  >
                    <span>Open Taste Explorer</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => openCompanion("cabinet")}
                    className="inline-flex items-center gap-2 px-4 py-3 text-xs font-medium text-[#d8c8b0] hover:text-[#f8ecd4] bg-[#0e0704] hover:bg-[#23150c] border border-[#c9a24b]/25 hover:border-[#c9a24b]/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Bar Cabinet</span>
                  </button>
                </div>
              </section>

              {/* Quiet Lifetime Bar Ledger */}
              {(lifetimeServed > 0 || highScore > 0) && (
                <section className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-t border-b border-[#c9a24b]/15 text-sm">
                  <span className="font-serif text-[#cbbba2] italic">House Ledger Records</span>
                  <div className="flex flex-wrap items-center gap-5 font-mono text-xs tabular-nums text-[#b8a78e]">
                    <span>
                      High Score <strong className="text-[#e7c878] ml-1">{highScore}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Best Streak <strong className="text-[#e7c878] ml-1">{bestStreak}</strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Drinks Served <strong className="text-[#e7c878] ml-1">{lifetimeServed}</strong>
                    </span>
                  </div>
                </section>
              )}
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* SCREEN 2: FRONT COUNTER — PATRON AT THE BAR                      */}
          {/* ================================================================ */}
          {screen === "front" && customer && cocktail && (
            <motion.div
              key="front"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Tidy Unboxed Shift HUD */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#c9a24b]/15 text-xs">
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[#cbbba2]">
                  <span>
                    Served <strong className="text-[#e7c878] ml-1">{served}</strong>
                  </span>
                  <span aria-hidden="true" className="text-[#c9a24b]/40">·</span>
                  <span>
                    Streak <strong className="text-[#e7c878] ml-1">{streak}</strong>
                  </span>
                  <span aria-hidden="true" className="text-[#c9a24b]/40">·</span>
                  <span>
                    Score <strong className="text-[#e7c878] ml-1">{score}</strong>
                  </span>
                </div>
                <div className="text-[#a9987e]">
                  {mode === "learn" ? "Academy Mode" : "Memory Service"} · {shiftLabel}
                </div>
              </div>

              {/* Painted Saloon Lounge Scene + Mahogany Counter */}
              <div className="relative rounded-2xl overflow-hidden border border-[#c9a24b]/30 bg-[#120905] shadow-[0_26px_80px_rgba(0,0,0,0.75)]">
                {/* Upper Lounge Backdrop with Patron */}
                <div className="relative min-h-[340px] sm:min-h-[370px] flex flex-col items-center justify-end px-6 pt-8 pb-0">
                  <SceneBackdrop
                    src={ART_FRONT_SALOON}
                    alt="Dimly lit mahogany speakeasy lounge with leather booths and rainy Art Deco windows"
                    className="absolute inset-0 w-full h-full object-cover object-center"
                  />
                  {/* Subtle darkening vignette so patron & dialogue pop cleanly */}
                  <div className="absolute inset-0 bg-gradient-to-b from-[#0b0604]/55 via-[#0d0704]/45 to-[#0d0704]/90" />

                  {/* Overhead warm candlelight bloom */}
                  <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-80 h-60 bg-[#ffaa44]/14 blur-[75px] animate-candle" />

                  {/* Patron Dialogue Card */}
                  <div className="relative z-10 max-w-md w-full mb-5">
                    <div className="relative bg-[#f7eedb] text-[#23150c] rounded-xl px-6 py-4 shadow-[0_14px_35px_rgba(0,0,0,0.55)] border border-[#d6c29d] text-center">
                      <p className="font-serif text-lg sm:text-xl leading-snug">
                        {renderOrderMessage(customer.order, cocktail.name)}
                      </p>
                      {customer.note && (
                        <p className="text-xs italic text-[#694f37] mt-2">
                          “{customer.note}”
                        </p>
                      )}
                      <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-t-[10px] border-t-[#f7eedb]" />
                    </div>
                  </div>

                  {/* Illustrated Patron Seated Across Counter */}
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="w-40 h-[190px] sm:w-44 sm:h-[210px] -mb-3">
                      <PatronVisual patron={customer} mood="ordering" />
                    </div>
                  </div>
                </div>

                {/* Lacquered Mahogany Bar Counter Surface with Brass Rail */}
                <div className="relative border-t-2 border-[#c9a24b]/55 px-6 py-7 overflow-hidden bg-[#24150c]">
                  <SceneBackdrop
                    src={ART_BAR_COUNTER}
                    alt="Lacquered mahogany bar counter surface with brass rail"
                    className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#1a0e07]/65 via-[#170c06]/75 to-[#0d0603]/92" />

                  <div className="relative z-10 flex flex-col items-center">
                    <span className="font-mono text-xs tracking-widest text-[#e7c878] mb-4">
                      Guest · {customer.name}
                    </span>

                    {/* Tactile Parchment Order Chit Ticket */}
                    <div className="relative bg-gradient-to-b from-[#f6ebd5] to-[#e8d5b3] text-[#24160d] px-6 py-5 w-full max-w-sm shadow-[0_20px_50px_rgba(0,0,0,0.7)] border-x border-[#d2bc93]">
                      <div className="ticket-edge-top absolute -top-2 left-0 right-0 h-2" />
                      <div className="ticket-edge-bottom absolute -bottom-2 left-0 right-0 h-2" />

                      <div className="text-center font-mono text-[11px] tracking-[0.22em] text-[#7c5323] mb-1">
                        BAR ORDER CHIT
                      </div>
                      <h2 className="font-serif text-2xl font-bold text-center text-[#1d110a]">
                        {cocktail.name}
                      </h2>
                      <p className="text-center font-mono text-xs text-[#694d34] mt-1 tabular-nums">
                        {cocktail.recipe.length} ingredients · {cocktail.method} · {cocktail.glass}
                      </p>

                      {mode === "learn" ? (
                        <div className="mt-4 pt-3 border-t border-dashed border-[#b09367] space-y-1.5">
                          {cocktail.recipe.map((r, idx) => (
                            <div
                              key={idx}
                              className="flex items-baseline justify-between gap-4 text-xs text-[#332114]"
                            >
                              <span className="font-medium">{r.name}</span>
                              <span className="font-mono font-semibold text-[#7a4b13] tabular-nums shrink-0">
                                {convertAmount(r.amount, unit)}
                              </span>
                            </div>
                          ))}
                          <div className="pt-2.5 text-[11px] text-[#634831] font-serif italic text-center">
                            Serve in {cocktail.glass} · {cocktail.ice} ice
                            {cocktail.garnish !== "None" ? ` · ${cocktail.garnish}` : ""}
                          </div>
                        </div>
                      ) : (
                        <p className="mt-4 pt-3 border-t border-dashed border-[#b09367] text-center text-xs text-[#6e5136] italic font-serif">
                          Prepare this classic from memory, or peek at the Companion Book behind the bar.
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Bar */}
              <div className="flex flex-wrap items-center justify-center gap-4 pt-1">
                <button
                  onClick={handleTurnToBar}
                  className="inline-flex items-center gap-2.5 px-7 py-3.5 font-serif text-base font-bold text-[#160d07] bg-gradient-to-b from-[#edd289] to-[#c9a24b] hover:brightness-110 rounded-xl shadow-xl transition-all cursor-pointer whitespace-nowrap"
                >
                  <span>Turn to the Back Bar</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => openCompanion("recipes")}
                  className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-medium text-[#d8c8b0] hover:text-[#f8ecd4] bg-[#160d08] hover:bg-[#23150c] border border-[#c9a24b]/25 hover:border-[#c9a24b]/60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 text-[#c9a24b]" />
                  <span>Open Companion Book</span>
                </button>
              </div>
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* SCREEN 3: BACK BAR & ACTIVE MIXING STATION                       */}
          {/* ================================================================ */}
          {screen === "back" && cocktail && (
            <motion.div
              key="back"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              {/* LEFT COLUMN (7/12): ILLUMINATED MAHOGANY BACK-BAR SHELVES */}
              <section className="lg:col-span-7 xl:col-span-8 relative rounded-2xl overflow-hidden border border-[#c9a24b]/25 bg-[#120a06] shadow-[0_24px_60px_rgba(0,0,0,0.7)] flex flex-col">
                {/* Painted Wooden Back-Bar Backdrop */}
                <SceneBackdrop
                  src={ART_BACKBAR_WOOD}
                  alt="Antique mahogany and smoked mirror back-bar shelving"
                  className="absolute inset-0 w-full h-full object-cover opacity-30 pointer-events-none"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-[#130a05]/85 via-[#100804]/82 to-[#0b0603]/92 pointer-events-none" />

                {/* Top Pinned Ticket + Search Bar */}
                <div className="relative z-10 p-4 sm:p-5 border-b border-[#c9a24b]/18 flex flex-col md:flex-row gap-4 justify-between items-stretch md:items-center">
                  {/* Pinned Parchment Chit */}
                  <div className="bg-gradient-to-b from-[#f6ebd5] to-[#e9d7b6] text-[#24160d] px-4 py-2.5 rounded-md shadow-md border border-[#d1bb90] min-w-[230px]">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-[10px] tracking-[0.18em] text-[#7a5020]">
                        ACTIVE TICKET
                      </span>
                      {mode === "learn" && (
                        <button
                          onClick={() => setShowLearnNotes((v) => !v)}
                          className="font-mono text-[10px] text-[#7a4b13] underline cursor-pointer whitespace-nowrap"
                        >
                          {showLearnNotes ? "Hide spec" : "Show spec"}
                        </button>
                      )}
                    </div>
                    <h2 className="font-serif text-lg font-bold text-[#1d110a] leading-tight">
                      {cocktail.name}
                    </h2>
                    <div className="font-mono text-[11px] text-[#664b33] tabular-nums">
                      {cocktail.recipe.length} ingredients · {cocktail.method} · {cocktail.glass}
                    </div>
                    {mode === "learn" && showLearnNotes && (
                      <div className="mt-2 pt-2 border-t border-dashed border-[#b49669] space-y-0.5 text-[11px]">
                        {cocktail.recipe.map((r, i) => (
                          <div key={i} className="flex justify-between gap-3 text-[#2f1d10]">
                            <span>{r.name}</span>
                            <span className="font-mono font-semibold text-[#7a4b13] tabular-nums">
                              {convertAmount(r.amount, unit)}
                            </span>
                          </div>
                        ))}
                        <div className="pt-1 text-[10px] text-[#664b33] italic">
                          Ice: {cocktail.ice} · Garnish: {cocktail.garnish}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Back Bar Search */}
                  <div className="relative flex-1 md:max-w-xs">
                    <Search className="w-4 h-4 text-[#9d8c73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Find spirit, liqueur, bitters, juice..."
                      className="w-full pl-10 pr-8 py-2.5 text-sm text-[#f3e7d2] placeholder-[#8c7b63] bg-[#0a0503]/90 border border-[#c9a24b]/25 focus:border-[#e7c878] rounded-lg focus:outline-none transition-colors"
                    />
                    {search && (
                      <button
                        onClick={() => setSearch("")}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9d8c73] hover:text-[#f3e7d2] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Category Filter Bar */}
                <div className="relative z-10 px-4 py-2.5 border-b border-[#c9a24b]/15 bg-[#0e0704]/60 flex gap-1.5 flex-wrap">
                  {CATS.map(([catKey, catName]) => {
                    const isActive = activeCategory === catKey;
                    return (
                      <button
                        key={catKey}
                        onClick={() => {
                          playSound.clink();
                          setActiveCategory(catKey);
                        }}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                            : "text-[#bba98f] hover:text-[#f3e7d2] hover:bg-[#24160d]/70"
                        }`}
                      >
                        {catName}
                      </button>
                    );
                  })}
                </div>

                {/* Illuminated Bottle Shelf Tiers */}
                <div className="relative z-10 max-h-[66vh] overflow-y-auto speakeasy-scroll p-5 space-y-7">
                  {visibleIngredients.length > 0 ? (
                    (() => {
                      const categorized: Record<string, Ingredient[]> = {};
                      visibleIngredients.forEach((it) => {
                        categorized[it.category] = categorized[it.category] || [];
                        categorized[it.category].push(it);
                      });
                      const sortedGroupKeys = CATS.map((g) => g[0]).filter((k) => categorized[k]);

                      return sortedGroupKeys.map((catKey) => {
                        const list = categorized[catKey];
                        return (
                          <div key={catKey} className="space-y-3">
                            <div className="flex items-baseline justify-between border-b border-[#c9a24b]/15 pb-1.5">
                              <h3 className="font-serif text-sm font-semibold text-[#e7c878]">
                                {CAT_LABEL[catKey] || catKey}
                              </h3>
                              <span className="font-mono text-[11px] text-[#8c7b63] tabular-nums">
                                {list.length} {list.length === 1 ? "bottle" : "bottles"}
                              </span>
                            </div>

                            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 xl:grid-cols-6 gap-x-2.5 gap-y-4">
                              {list.map((ing) => {
                                const count = build.items.filter((bi) => bi.key === ing.key).length;
                                const justPoured = lastPouredKey === ing.key;

                                return (
                                  <button
                                    key={ing.key}
                                    onClick={() => handleAddIngredient(ing.key)}
                                    className={`relative group flex flex-col items-center justify-end pt-3 pb-2.5 px-2 rounded-xl border transition-all duration-150 cursor-pointer ${
                                      count > 0
                                        ? "bg-[#c9a24b]/14 border-[#c9a24b]/60 shadow-[0_0_20px_rgba(201,162,75,0.12)]"
                                        : "bg-[#1a0f09]/45 border-[#c9a24b]/10 hover:border-[#c9a24b]/45 hover:bg-[#26160d]/70"
                                    } ${justPoured ? "scale-[0.96]" : ""}`}
                                  >
                                    {/* Recessed shelf warm amber glow */}
                                    <div className="pointer-events-none absolute inset-x-3 bottom-8 h-10 bg-[#ff9d2f]/10 rounded-full blur-md opacity-60 group-hover:opacity-100 transition-opacity" />

                                    {count > 0 && (
                                      <span className="absolute top-1.5 right-2 font-mono text-[11px] font-semibold text-[#e7c878] tabular-nums">
                                        ×{count}
                                      </span>
                                    )}

                                    <div className="relative z-10 h-[88px] flex items-end justify-center transition-transform duration-150 group-hover:-translate-y-1.5">
                                      <BottleVisual ingredient={ing} />
                                    </div>

                                    {/* Mahogany shelf rail accent */}
                                    <div className="w-full h-[2px] bg-gradient-to-r from-transparent via-[#c9a24b]/35 to-transparent my-1.5" />

                                    <span className="text-[11px] font-medium text-[#d8c8b0] group-hover:text-[#f8ecd4] text-center leading-tight line-clamp-2 min-h-[28px] flex items-center">
                                      {ing.name}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      });
                    })()
                  ) : (
                    <div className="text-center py-16 text-[#9d8c73] text-sm">
                      No bottles found on this shelf. Try switching to All or clearing your search.
                    </div>
                  )}
                </div>
              </section>

              {/* RIGHT COLUMN (5/12): THE MIXING WELL & GLASS STAGE */}
              <aside className="lg:col-span-5 xl:col-span-4 bg-[#150c07] border border-[#c9a24b]/25 rounded-2xl shadow-[0_24px_60px_rgba(0,0,0,0.7)] p-5 space-y-5">
                {/* Live Cocktail Stage Spotlight */}
                <div className="relative rounded-xl overflow-hidden border border-[#c9a24b]/18 bg-gradient-to-b from-[#1f120a] via-[#130a06] to-[#0c0603] h-[250px] flex flex-col items-center justify-center">
                  {/* Subtle studio candle spotlight behind glass */}
                  <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full bg-[#ffaa44]/10 blur-[48px]" />

                  {/* Station Unit Toggle */}
                  <div className="absolute top-3 right-3 z-10 flex items-center bg-[#0b0604]/85 border border-[#c9a24b]/20 rounded-md p-0.5 font-mono text-[11px]">
                    <button
                      onClick={() => {
                        playSound.clink();
                        setUnit("oz");
                      }}
                      className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                        unit === "oz" ? "bg-[#c9a24b] text-[#140b06] font-semibold" : "text-[#9d8c73] hover:text-[#f3e7d2]"
                      }`}
                    >
                      oz
                    </button>
                    <button
                      onClick={() => {
                        playSound.clink();
                        setUnit("cl");
                      }}
                      className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                        unit === "cl" ? "bg-[#c9a24b] text-[#140b06] font-semibold" : "text-[#9d8c73] hover:text-[#f3e7d2]"
                      }`}
                    >
                      cl
                    </button>
                  </div>

                  {build.glass ? (
                    <div className="relative z-10 flex flex-col items-center">
                      <GlassVisual
                        glassType={build.glass}
                        items={build.items}
                        ice={build.ice}
                        garnish={build.garnishes}
                        method={build.method}
                        pourStream={pourStream}
                        className="w-[162px] h-[196px]"
                      />
                      <span className="font-mono text-[11px] text-[#c9a24b] mt-1 text-center px-3">
                        {build.glass} · {build.ice === "None" ? "Neat" : `${build.ice} ice`}
                        {build.method ? ` · ${build.method}` : ""}
                      </span>
                    </div>
                  ) : (
                    <div className="relative z-10 text-center px-6 space-y-2">
                      <Wine className="w-8 h-8 text-[#c9a24b]/45 mx-auto" aria-hidden="true" />
                      <p className="font-serif text-base text-[#cbbba2]">
                        Your glass is empty
                      </p>
                      <p className="text-xs text-[#8c7b63] leading-relaxed">
                        Tap bottles on the back bar to pour, or select glassware below.
                      </p>
                    </div>
                  )}
                </div>

                {/* Active Pour List */}
                <div className="space-y-2.5 pb-4 border-b border-[#c9a24b]/15">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif text-sm font-semibold text-[#e7c878] tabular-nums">
                      In the Mix ({build.items.length})
                    </h3>
                    {build.items.length > 0 && (
                      <button
                        onClick={() => {
                          playSound.miss();
                          setBuild((b) => ({ ...b, items: [] }));
                        }}
                        className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>

                  {build.items.length > 0 ? (
                    <div className="space-y-1.5 max-h-[155px] overflow-y-auto speakeasy-scroll pr-1">
                      {build.items.map((it, idx) => (
                        <div
                          key={`${it.key}-${idx}`}
                          className="flex items-center justify-between gap-2 text-xs bg-[#0d0704] border border-[#c9a24b]/15 rounded-lg px-2.5 py-2"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/15"
                              style={{ backgroundColor: it.color }}
                            />
                            <span className="text-[#f3e7d2] font-medium truncate">
                              {it.name}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <div className="flex items-center bg-[#180e08] border border-[#c9a24b]/20 rounded-md">
                              <button
                                onClick={() => handleStepAmount(idx, -1)}
                                aria-label={`Decrease ${it.name}`}
                                className="w-6 h-6 flex items-center justify-center text-[#c9a24b] hover:bg-[#c9a24b] hover:text-[#140b06] rounded-l-md transition-colors cursor-pointer"
                              >
                                <Minus className="w-3 h-3" />
                              </button>
                              <span className="min-w-[54px] text-center font-mono text-[11px] font-medium text-[#f3e7d2] tabular-nums px-1">
                                {convertAmount(it.amount, unit)}
                              </span>
                              <button
                                onClick={() => handleStepAmount(idx, 1)}
                                aria-label={`Increase ${it.name}`}
                                className="w-6 h-6 flex items-center justify-center text-[#c9a24b] hover:bg-[#c9a24b] hover:text-[#140b06] rounded-r-md transition-colors cursor-pointer"
                              >
                                <Plus className="w-3 h-3" />
                              </button>
                            </div>

                            <button
                              onClick={() => handleRemoveIngredientIdx(idx)}
                              aria-label={`Remove ${it.name}`}
                              className="w-6 h-6 flex items-center justify-center text-[#9d8c73] hover:text-rose-300 transition-colors cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#8c7b63] py-1">
                      Select spirits or mixers from the shelves to begin building.
                    </p>
                  )}
                </div>

                {/* Craft Specifications (Glass, Method, Ice, Garnish) */}
                <div className="space-y-4 max-h-[260px] overflow-y-auto speakeasy-scroll pr-1">
                  <div>
                    <div className="text-xs font-medium text-[#a9987e] mb-1.5">Glassware</div>
                    <div className="flex flex-wrap gap-1.5">
                      {GLASSES.map((gl) => (
                        <button
                          key={gl}
                          onClick={() => {
                            playSound.clink();
                            setBuild((b) => ({ ...b, glass: gl }));
                          }}
                          className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                            build.glass === gl
                              ? "bg-[#c9a24b] text-[#140b06] border-[#e7c878] font-semibold"
                              : "bg-[#0d0704] text-[#cbbba2] border-[#c9a24b]/18 hover:border-[#c9a24b]/50"
                          }`}
                        >
                          {gl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-[#a9987e] mb-1.5">Technique</div>
                    <div className="flex flex-wrap gap-1.5">
                      {METHODS.map((me) => (
                        <button
                          key={me}
                          onClick={() => {
                            playSound.shaker();
                            setBuild((b) => ({
                              ...b,
                              glass: b.glass || cocktail?.glass || "Rocks",
                              method: me,
                            }));
                          }}
                          className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                            build.method === me
                              ? "bg-[#c9a24b] text-[#140b06] border-[#e7c878] font-semibold"
                              : "bg-[#0d0704] text-[#cbbba2] border-[#c9a24b]/18 hover:border-[#c9a24b]/50"
                          }`}
                        >
                          {me}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-[#a9987e] mb-1.5">Ice</div>
                    <div className="flex flex-wrap gap-1.5">
                      {ICES.map((ic) => (
                        <button
                          key={ic}
                          onClick={() => {
                            playSound.clink();
                            setBuild((b) => ({
                              ...b,
                              glass: b.glass || cocktail?.glass || "Rocks",
                              ice: ic,
                            }));
                          }}
                          className={`px-2.5 py-1.5 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                            build.ice === ic
                              ? "bg-[#c9a24b] text-[#140b06] border-[#e7c878] font-semibold"
                              : "bg-[#0d0704] text-[#cbbba2] border-[#c9a24b]/18 hover:border-[#c9a24b]/50"
                          }`}
                        >
                          {ic}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <span className="text-xs font-medium text-[#a9987e]">Garnishes</span>
                      <span className="font-mono text-[10px] text-[#8c7b63] tabular-nums">
                        {build.garnishes.length > 0
                          ? `${build.garnishes.length} selected`
                          : "Select multiple"}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {GARNISHES.map((ga) => {
                        const isSelected =
                          ga === "None"
                            ? build.garnishes.length === 0
                            : build.garnishes.includes(ga);
                        return (
                          <button
                            key={ga}
                            onClick={() => handleToggleGarnish(ga)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-md border transition-colors cursor-pointer whitespace-nowrap ${
                              isSelected
                                ? "bg-[#c9a24b] text-[#140b06] border-[#e7c878] font-semibold"
                                : "bg-[#0d0704] text-[#cbbba2] border-[#c9a24b]/18 hover:border-[#c9a24b]/50"
                            }`}
                          >
                            {isSelected && ga !== "None" && (
                              <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                            )}
                            <span>{ga}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Station Actions */}
                <div className="pt-4 border-t border-[#c9a24b]/15 space-y-2.5">
                  <button
                    onClick={handleServeDrink}
                    className="w-full py-3.5 font-serif text-base font-bold text-[#160d07] bg-gradient-to-b from-[#edd289] to-[#c9a24b] hover:brightness-110 rounded-xl shadow-lg transition-all cursor-pointer"
                  >
                    Serve Drink
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleTriggerPeek}
                      disabled={peeksLeft <= 0 && mode !== "learn"}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-3 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        peeksLeft <= 0 && mode !== "learn"
                          ? "border-[#c9a24b]/10 text-[#6e5e4b] cursor-not-allowed"
                          : "border-[#c9a24b]/25 hover:border-[#c9a24b]/60 text-[#d8c8b0] hover:text-[#f8ecd4] cursor-pointer"
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>
                        {mode === "learn" ? "Recipe Book" : `Peek Recipe (${peeksLeft})`}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        playSound.clink();
                        setScreen("front");
                      }}
                      className="inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-medium text-[#b8a78e] hover:text-[#f3e7d2] border border-[#c9a24b]/15 hover:border-[#c9a24b]/40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Counter</span>
                    </button>
                  </div>
                </div>
              </aside>
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* SCREEN 3B: LIVE COCKTAIL PREPARATION VISUALIZATION               */}
          {/* ================================================================ */}
          {screen === "crafting" && customer && cocktail && (
            <motion.div
              key="crafting"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <CraftSequence
                cocktail={cocktail}
                customer={customer}
                build={build}
                unit={unit}
                onComplete={handleCraftComplete}
              />
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* SCREEN 4: SERVICE TASTING RESULT & BREAKDOWN                     */}
          {/* ================================================================ */}
          {screen === "result" && customer && cocktail && roundOutcome && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Unboxed Shift Summary Strip */}
              <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#c9a24b]/15 text-xs">
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-[#cbbba2]">
                  <span>
                    Served <strong className="text-[#e7c878] ml-1">{served}</strong>
                  </span>
                  <span aria-hidden="true" className="text-[#c9a24b]/40">·</span>
                  <span>
                    Streak <strong className="text-[#e7c878] ml-1">{streak}</strong>
                  </span>
                  <span aria-hidden="true" className="text-[#c9a24b]/40">·</span>
                  <span>
                    Score <strong className="text-[#e7c878] ml-1">{score}</strong>
                  </span>
                </div>
                <span className="text-[#a9987e]">Tasting Evaluation</span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                {/* LEFT STAGE: Patron Reaction & Served Cocktail on the Counter */}
                <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[#c9a24b]/25 bg-[#120905] flex flex-col justify-between shadow-xl">
                  <SceneBackdrop
                    src={ART_FRONT_SALOON}
                    alt="Speakeasy lounge background"
                    className="absolute inset-0 w-full h-full object-cover opacity-40"
                  />
                  <div className="absolute inset-0 bg-gradient-to-b from-[#0d0704]/65 via-[#110804]/72 to-[#0b0603]/95" />

                  <div className="relative z-10 p-6 flex flex-col items-center text-center flex-1 justify-center">
                    <div className="flex items-end justify-center gap-2 mb-5">
                      <div className="w-36 h-[175px]">
                        <PatronVisual patron={customer} mood={patronResultMood} />
                      </div>
                      <div className="w-28 h-36 -ml-4 mb-1">
                        <GlassVisual
                          glassType={build.glass || cocktail.glass}
                          items={build.items}
                          ice={build.ice}
                          garnish={build.garnishes}
                          method={build.method}
                          className="w-full h-full"
                        />
                      </div>
                    </div>

                    <blockquote className="max-w-sm bg-[#160d08]/90 border border-[#c9a24b]/25 rounded-xl px-5 py-4">
                      <p className="font-serif text-base italic text-[#f6ebd5] leading-relaxed">
                        “{roundOutcome.quote}”
                      </p>
                      <footer className="font-mono text-xs text-[#c9a24b] mt-2">
                        — {customer.name}
                      </footer>
                    </blockquote>

                    <button
                      onClick={handleReplayCraft}
                      className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#d8c8b0] hover:text-[#f8ecd4] bg-[#160d08]/85 hover:bg-[#23150c] border border-[#c9a24b]/25 hover:border-[#c9a24b]/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#c9a24b]" />
                      <span>Replay Preparation</span>
                    </button>
                  </div>
                </div>

                {/* RIGHT STAGE: Detailed Score & Compliance Ledger */}
                <div className="lg:col-span-7 bg-[#150c07] border border-[#c9a24b]/25 rounded-2xl p-6 space-y-6 shadow-xl">
                  {/* Star Verdict Header */}
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#c9a24b]/15">
                    <div>
                      <div className="flex items-center gap-1.5 mb-2" aria-label={`${roundOutcome.stars} out of 3 stars`}>
                        {[1, 2, 3].map((n) => (
                          <Star
                            key={n}
                            className={`w-6 h-6 ${
                              n <= roundOutcome.stars
                                ? "text-[#e7c878] fill-[#e7c878]"
                                : "text-[#4a3929]"
                            }`}
                          />
                        ))}
                      </div>
                      <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#f8eedb]">
                        {["Sent Back", "Fair Attempt", "Solid Pour", "Masterpiece"][roundOutcome.stars]}
                      </h2>
                      <p className="font-serif text-base italic text-[#cbbba2] mt-0.5">
                        {cocktail.name}
                      </p>
                    </div>

                    <div className="text-right font-mono tabular-nums">
                      <div className="text-3xl font-semibold text-[#e7c878]">
                        +{roundOutcome.totalScore}
                      </div>
                      <div className="text-xs text-[#9d8c73]">out of 100 pts</div>
                    </div>
                  </div>

                  {/* Ingredient Compliance Breakdown */}
                  <div className="space-y-2.5">
                    <h3 className="font-serif text-sm font-semibold text-[#c9a24b]">
                      Formula Breakdown
                    </h3>
                    <div className="divide-y divide-[#c9a24b]/10">
                      {cocktail.recipe.map((rc, idx) => {
                        const containsKey = build.items.some((bi) => bi.key === rc.key);
                        let statusLabel = "Missing";
                        let statusTone = "text-rose-300";

                        if (containsKey) {
                          const matchedBuilds = build.items.filter((bi) => bi.key === rc.key);
                          let quality: "exact" | "close" | "off" = "off";
                          for (const mb of matchedBuilds) {
                            const res = amountMatch(rc.amount, mb.amount);
                            if (res === "exact") quality = "exact";
                            if (res === "close" && quality !== "exact") quality = "close";
                          }

                          if (quality === "exact") {
                            statusLabel = "Exact";
                            statusTone = "text-emerald-400";
                          } else if (quality === "close") {
                            statusLabel = `Close (${convertAmount(matchedBuilds[0].amount, unit)})`;
                            statusTone = "text-amber-300";
                          } else {
                            statusLabel = `Off ratio (${convertAmount(matchedBuilds[0].amount, unit)})`;
                            statusTone = "text-rose-300";
                          }
                        }

                        return (
                          <div
                            key={idx}
                            className="flex items-center justify-between gap-4 py-2 text-sm"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              {containsKey ? (
                                <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <X className="w-4 h-4 text-rose-400 shrink-0" />
                              )}
                              <span
                                className={
                                  containsKey
                                    ? "text-[#f3e7d2] font-medium truncate"
                                    : "text-[#9d8c73] line-through truncate"
                                }
                              >
                                {rc.name}
                              </span>
                            </div>

                            <div className="flex items-center gap-3 font-mono text-xs tabular-nums shrink-0">
                              <span className="text-[#cbbba2]">{convertAmount(rc.amount, unit)}</span>
                              <span aria-hidden="true" className="text-[#c9a24b]/30">·</span>
                              <span className={statusTone}>{statusLabel}</span>
                            </div>
                          </div>
                        );
                      })}

                      {roundOutcome.extras.map((exKey) => {
                        const ing = INGREDIENTS.find((i) => i.key === exKey);
                        return (
                          <div
                            key={exKey}
                            className="flex items-center justify-between gap-4 py-2 text-sm text-rose-300"
                          >
                            <div className="flex items-center gap-2.5">
                              <Plus className="w-4 h-4 shrink-0" />
                              <span>{ing?.name || exKey}</span>
                            </div>
                            <span className="font-mono text-xs">Unwanted extra (-10)</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Craft Parameters 2x2 Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      {
                        label: "Glassware",
                        actual: build.glass || "None",
                        ok: build.glass === cocktail.glass,
                        expected: cocktail.glass,
                      },
                      {
                        label: "Technique",
                        actual: build.method || "None",
                        ok: build.method === cocktail.method,
                        expected: cocktail.method,
                      },
                      {
                        label: "Ice",
                        actual: build.ice,
                        ok: build.ice === cocktail.ice,
                        expected: cocktail.ice,
                      },
                      {
                        label: "Garnish",
                        actual: build.garnishes.length > 0 ? build.garnishes.join(", ") : "None",
                        status: evaluateGarnishMatch(cocktail.garnish, build.garnishes),
                        ok: evaluateGarnishMatch(cocktail.garnish, build.garnishes) === "exact",
                        expected: cocktail.garnish === "None" ? "No garnish" : cocktail.garnish,
                      },
                    ].map((param) => {
                      const isPartial = "status" in param && param.status === "partial";
                      return (
                        <div
                          key={param.label}
                          className="flex items-center justify-between gap-3 bg-[#0e0704] border border-[#c9a24b]/15 rounded-lg px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="text-[#9d8c73]">{param.label}</div>
                            <div className="font-medium text-[#f3e7d2] mt-0.5 truncate">
                              {param.actual}
                            </div>
                          </div>
                          <div
                            className={`font-mono text-right shrink-0 ${
                              param.ok
                                ? "text-emerald-400"
                                : isPartial
                                ? "text-amber-300"
                                : "text-rose-300"
                            }`}
                          >
                            {param.ok
                              ? "Correct"
                              : isPartial
                              ? `Close (${param.expected})`
                              : `Expected ${param.expected}`}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Classic Preparation Note (hairline framed, no thick left bar) */}
                  <div className="p-4 rounded-lg bg-[#0f0805] border border-[#c9a24b]/20 text-xs text-[#cbbba2] leading-relaxed">
                    <span className="font-serif font-semibold text-[#e7c878] mr-1.5">
                      Bartender's Method:
                    </span>
                    {cocktail.instr}
                  </div>

                  {/* Next Patron / End Shift Actions */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      onClick={() => {
                        playSound.clink();
                        triggerNewCustomer();
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 font-serif text-base font-bold text-[#160d07] bg-gradient-to-b from-[#edd289] to-[#c9a24b] hover:brightness-110 rounded-xl shadow-lg transition-all cursor-pointer whitespace-nowrap"
                    >
                      <span>Serve Next Patron</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        playSound.clink();
                        setScreen("title");
                      }}
                      className="py-3.5 px-5 text-sm font-medium text-[#cbbba2] hover:text-[#f3e7d2] border border-[#c9a24b]/25 hover:border-[#c9a24b]/60 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                    >
                      End Shift
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ================================================================ */}
          {/* SCREEN 5: TASTE EXPLORER — INGREDIENT-DRIVEN DISCOVERY MODE      */}
          {/* ================================================================ */}
          {screen === "discover" && (
            <motion.div
              key="discover"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            >
              <TasteExplorer
                unit={unit}
                onToggleUnit={setUnit}
                onPracticeCocktail={handlePracticeCocktail}
                onBackToTitle={() => {
                  playSound.clink();
                  setScreen("title");
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Companion Recipe Book & Bar Cabinet Modal */}
      <RecipeBookModal
        isOpen={companionOpen}
        onClose={() => setCompanionOpen(false)}
        activeCocktail={cocktail}
        toUnit={unit}
        onToggleUnit={setUnit}
        initialTab={companionTab}
      />
    </div>
  );
}
