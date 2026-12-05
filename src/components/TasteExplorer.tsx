import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Heart,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  X,
} from "lucide-react";
import { COCKTAILS, INGREDIENTS } from "../data";
import { BuildItem, Cocktail, Ingredient } from "../types";
import BottleVisual from "./BottleVisual";
import GlassVisual from "./GlassVisual";
import { convertAmount } from "../utils";
import { playSound } from "../utils/audio";

interface TasteExplorerProps {
  unit: "oz" | "cl";
  onToggleUnit: (unit: "oz" | "cl") => void;
  onPracticeCocktail: (cocktail: Cocktail) => void;
  onBackToTitle: () => void;
}

const PALATE_PRESETS: { label: string; keys: string[] }[] = [
  { label: "Bitter & Bold", keys: ["bourbon", "campari", "sweet vermouth"] },
  { label: "Bright & Citrus", keys: ["gin", "lemon juice", "elderflower liqueur"] },
  { label: "Tropical & Rum", keys: ["dark rum", "pineapple juice", "lime juice", "orgeat"] },
  { label: "Smoky Agave", keys: ["mezcal", "tequila", "lime juice", "grapefruit soda"] },
  { label: "Crisp & Bubbly", keys: ["prosecco", "aperol", "champagne", "mint leaves"] },
  { label: "Rich & Coffee", keys: ["espresso", "coffee liqueur", "irish cream", "vodka"] },
];

const GROUP_FILTERS: { id: string; label: string; cats: string[] }[] = [
  { id: "all", label: "All", cats: [] },
  { id: "spirits", label: "Base Spirits", cats: ["whiskey", "gin", "vodka", "rum", "agave", "brandy"] },
  { id: "liqueurs", label: "Liqueurs & Amari", cats: ["liqueur", "amaro", "fortified", "absinthe"] },
  { id: "citrus", label: "Juices & Syrups", cats: ["juice", "syrup"] },
  { id: "mixers", label: "Mixers & Bubbly", cats: ["mixer", "sparkling", "dairy"] },
  { id: "botanicals", label: "Bitters & Pantry", cats: ["bitters", "pantry"] },
];

const INGREDIENT_MAP = new Map<string, Ingredient>(INGREDIENTS.map((i) => [i.key, i]));

function cocktailToBuildItems(cocktail: Cocktail): BuildItem[] {
  return cocktail.recipe.map((r) => {
    const meta = INGREDIENT_MAP.get(r.key);
    return {
      key: r.key,
      name: r.name,
      color: meta?.color || "#c9a24b",
      category: meta?.category || "liqueur",
      amount: r.amount,
    };
  });
}

interface ScoredCocktail {
  cocktail: Cocktail;
  directMatches: string[];
  newIngredients: string[];
  categoryMatches: number;
  affinityScore: number;
  affinityPct: number;
}

export const TasteExplorer: React.FC<TasteExplorerProps> = ({
  unit,
  onToggleUnit,
  onPracticeCocktail,
  onBackToTitle,
}) => {
  const [likedKeys, setLikedKeys] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState("all");
  const [matchMode, setMatchMode] = useState<"best" | "all-liked" | "discover">("best");
  const [shuffleSeed, setShuffleSeed] = useState(0);

  const likedSet = useMemo(() => new Set(likedKeys), [likedKeys]);

  const likedCategories = useMemo(() => {
    const set = new Set<string>();
    likedKeys.forEach((k) => {
      const ing = INGREDIENT_MAP.get(k);
      if (ing) set.add(ing.category);
    });
    return set;
  }, [likedKeys]);

  const toggleLike = (key: string) => {
    playSound.pour();
    setLikedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const applyPreset = (keys: string[]) => {
    playSound.clink();
    setLikedKeys(keys);
    setMatchMode("best");
  };

  const visibleShelf = useMemo(() => {
    const q = search.trim().toLowerCase();
    const activeGroup = GROUP_FILTERS.find((g) => g.id === groupFilter);
    return INGREDIENTS.filter((ing) => {
      const matchesGroup =
        !activeGroup || activeGroup.cats.length === 0 || activeGroup.cats.includes(ing.category);
      const matchesText = !q || ing.name.toLowerCase().includes(q);
      return matchesGroup && matchesText;
    });
  }, [search, groupFilter]);

  const recommendations = useMemo<ScoredCocktail[]>(() => {
    if (likedKeys.length === 0) {
      // Curated iconic highlights when no likes picked yet
      const featuredIds = [1, 2, 16, 18, 24, 156, 201, 203, 206, 207, 212, 224];
      return COCKTAILS.filter((c) => featuredIds.includes(c.id)).map((cocktail) => ({
        cocktail,
        directMatches: [],
        newIngredients: cocktail.recipe.map((r) => r.name),
        categoryMatches: 0,
        affinityScore: 0,
        affinityPct: 0,
      }));
    }

    const scored: ScoredCocktail[] = [];

    for (const cocktail of COCKTAILS) {
      const directMatches: string[] = [];
      const newIngredients: string[] = [];
      let categoryMatches = 0;

      for (const r of cocktail.recipe) {
        if (likedSet.has(r.key)) {
          directMatches.push(r.name);
        } else {
          newIngredients.push(r.name);
          const meta = INGREDIENT_MAP.get(r.key);
          if (meta && likedCategories.has(meta.category)) {
            categoryMatches += 1;
          }
        }
      }

      if (matchMode === "all-liked") {
        // Must include every liked ingredient together
        if (directMatches.length < likedKeys.length) continue;
      } else if (matchMode === "discover") {
        // Must share at least 1 liked flavor AND introduce 1–3 new bottles to discover
        if (directMatches.length === 0 || newIngredients.length === 0 || newIngredients.length > 3) {
          continue;
        }
      } else {
        if (directMatches.length === 0 && categoryMatches === 0) continue;
      }

      const overlapRatio = directMatches.length / cocktail.recipe.length;
      const likeCoverage = directMatches.length / Math.max(1, likedKeys.length);
      const discoveryBonus =
        directMatches.length > 0 && newIngredients.length >= 1 && newIngredients.length <= 2 ? 12 : 0;

      const affinityScore =
        directMatches.length * 36 +
        overlapRatio * 30 +
        likeCoverage * 24 +
        categoryMatches * 7 +
        discoveryBonus;

      const affinityPct = Math.min(
        99,
        Math.max(
          28,
          Math.round(
            overlapRatio * 55 +
              likeCoverage * 35 +
              Math.min(10, categoryMatches * 5) +
              (directMatches.length === cocktail.recipe.length ? 10 : 0)
          )
        )
      );

      scored.push({
        cocktail,
        directMatches,
        newIngredients,
        categoryMatches,
        affinityScore,
        affinityPct,
      });
    }

    scored.sort((a, b) => {
      if (shuffleSeed > 0 && matchMode === "discover") {
        const hashA = ((a.cocktail.id * 31 + shuffleSeed * 17) % 97) / 97;
        const hashB = ((b.cocktail.id * 31 + shuffleSeed * 17) % 97) / 97;
        return b.affinityScore * (0.75 + hashB * 0.5) - a.affinityScore * (0.75 + hashA * 0.5);
      }
      if (b.affinityScore !== a.affinityScore) return b.affinityScore - a.affinityScore;
      return b.directMatches.length - a.directMatches.length;
    });

    return scored.slice(0, 36);
  }, [likedKeys, likedSet, likedCategories, matchMode, shuffleSeed]);

  return (
    <div className="space-y-6">
      {/* Top Mode Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#c9a24b]/18">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#c9a24b] mb-1">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Taste Explorer · {COCKTAILS.length} Recipes Indexed</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#f8eedb]">
            Discover Drinks by Flavor
          </h1>
          <p className="text-sm text-[#b8a78e] mt-1">
            Tap bottles and ingredients you enjoy. We will pair them across our full speakeasy
            catalog to uncover new cocktails tailored to your palate.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center bg-[#0d0704] border border-[#c9a24b]/20 rounded-lg p-0.5 font-mono text-xs">
            <button
              onClick={() => {
                playSound.clink();
                onToggleUnit("oz");
              }}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                unit === "oz" ? "bg-[#c9a24b] text-[#140b06] font-semibold" : "text-[#9d8c73] hover:text-[#f3e7d2]"
              }`}
            >
              oz
            </button>
            <button
              onClick={() => {
                playSound.clink();
                onToggleUnit("cl");
              }}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                unit === "cl" ? "bg-[#c9a24b] text-[#140b06] font-semibold" : "text-[#9d8c73] hover:text-[#f3e7d2]"
              }`}
            >
              cl
            </button>
          </div>

          <button
            onClick={() => {
              playSound.clink();
              onBackToTitle();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#d8c8b0] hover:text-[#f8ecd4] border border-[#c9a24b]/25 hover:border-[#c9a24b]/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Saloon Entrance</span>
          </button>
        </div>
      </div>

      {/* Main 12-Column Interactive Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN (5/12): CLICKABLE INGREDIENT PALATE PICKER */}
        <section className="lg:col-span-5 bg-[#150c07] border border-[#c9a24b]/25 rounded-2xl p-5 space-y-4 shadow-xl">
          <div className="flex items-baseline justify-between">
            <h2 className="font-serif text-lg font-semibold text-[#e7c878]">
              1. Pick Flavors You Like
            </h2>
            {likedKeys.length > 0 && (
              <button
                onClick={() => {
                  playSound.miss();
                  setLikedKeys([]);
                }}
                className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset ({likedKeys.length})</span>
              </button>
            )}
          </div>

          {/* Quick Palate Starters */}
          <div className="space-y-1.5">
            <div className="text-xs text-[#9d8c73]">Quick taste profiles</div>
            <div className="flex flex-wrap gap-1.5">
              {PALATE_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => applyPreset(preset.keys)}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#d8c8b0] hover:text-[#140b06] bg-[#1e120b] hover:bg-[#c9a24b] border border-[#c9a24b]/20 rounded-md transition-colors cursor-pointer whitespace-nowrap"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          {/* Selected Liked Flavors Summary */}
          {likedKeys.length > 0 && (
            <div className="p-3 rounded-xl bg-[#0d0704] border border-[#c9a24b]/25 space-y-2">
              <div className="text-xs font-mono text-[#c9a24b] tabular-nums">
                Liked Ingredients ({likedKeys.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {likedKeys.map((k) => {
                  const ing = INGREDIENT_MAP.get(k);
                  return (
                    <button
                      key={k}
                      onClick={() => toggleLike(k)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#160d07] bg-[#e7c878] hover:bg-[#f2da9a] rounded-md transition-colors cursor-pointer"
                      title="Click to remove"
                    >
                      <span>{ing?.name || k}</span>
                      <X className="w-3 h-3" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Search & Group Filter */}
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#9d8c73] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search bourbon, gin, lime, coffee, mint..."
                className="w-full pl-9 pr-8 py-2 text-sm text-[#f3e7d2] placeholder-[#8c7b63] bg-[#0c0704] border border-[#c9a24b]/25 focus:border-[#e7c878] rounded-lg focus:outline-none"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  aria-label="Clear filter"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9d8c73] hover:text-[#f3e7d2] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1">
              {GROUP_FILTERS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => {
                    playSound.clink();
                    setGroupFilter(g.id);
                  }}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    groupFilter === g.id
                      ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                      : "text-[#bba98f] hover:text-[#f3e7d2] hover:bg-[#24160d]/70"
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          {/* Scrollable Illustrated Bottle Selector */}
          <div className="max-h-[52vh] overflow-y-auto speakeasy-scroll pr-1">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
              {visibleShelf.map((ing) => {
                const isLiked = likedSet.has(ing.key);
                return (
                  <button
                    key={ing.key}
                    onClick={() => toggleLike(ing.key)}
                    className={`relative group flex flex-col items-center justify-end pt-3 pb-2 px-1.5 rounded-xl border transition-all duration-150 cursor-pointer ${
                      isLiked
                        ? "bg-[#c9a24b]/18 border-[#e7c878] shadow-[0_0_16px_rgba(231,200,120,0.16)]"
                        : "bg-[#100805] border-[#c9a24b]/12 hover:border-[#c9a24b]/45 hover:bg-[#1e120b]"
                    }`}
                  >
                    {isLiked && (
                      <span className="absolute top-1.5 right-1.5 text-[#e7c878]">
                        <Heart className="w-3.5 h-3.5 fill-[#e7c878]" />
                      </span>
                    )}
                    <div className="h-[74px] flex items-end justify-center scale-[0.86] origin-bottom transition-transform duration-150 group-hover:-translate-y-1">
                      <BottleVisual ingredient={ing} />
                    </div>
                    <span className="text-[11px] font-medium text-[#d8c8b0] group-hover:text-[#f8ecd4] text-center leading-tight line-clamp-2 min-h-[26px] flex items-center mt-1">
                      {ing.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN (7/12): LIVE PERSONALIZED DRINK RECOMMENDATIONS */}
        <section className="lg:col-span-7 space-y-4">
          {/* Recommendation Filter Header */}
          <div className="bg-[#150c07] border border-[#c9a24b]/25 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[#f3e7d2]">
                {likedKeys.length === 0
                  ? "House Bartender Picks"
                  : `Drinks Tailored to Your Palate (${recommendations.length})`}
              </h2>
              <p className="text-xs text-[#9d8c73] mt-0.5">
                {likedKeys.length === 0
                  ? "Select one or more ingredients on the left to unlock personalized matches."
                  : "Ranked by direct flavor overlap and complementary craft spirits."}
              </p>
            </div>

            {likedKeys.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <div className="flex items-center gap-1 p-1 bg-[#0c0704] border border-[#c9a24b]/20 rounded-lg">
                  <button
                    onClick={() => {
                      playSound.clink();
                      setMatchMode("best");
                    }}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      matchMode === "best"
                        ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                        : "text-[#b8a78e] hover:text-[#f3e7d2]"
                    }`}
                  >
                    Best Matches
                  </button>
                  <button
                    onClick={() => {
                      playSound.clink();
                      setMatchMode("discover");
                    }}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      matchMode === "discover"
                        ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                        : "text-[#b8a78e] hover:text-[#f3e7d2]"
                    }`}
                  >
                    Discover New
                  </button>
                  <button
                    onClick={() => {
                      playSound.clink();
                      setMatchMode("all-liked");
                    }}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      matchMode === "all-liked"
                        ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                        : "text-[#b8a78e] hover:text-[#f3e7d2]"
                    }`}
                  >
                    Uses All Likes
                  </button>
                </div>

                {matchMode === "discover" && (
                  <button
                    onClick={() => {
                      playSound.shaker();
                      setShuffleSeed((s) => s + 1);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#e7c878] bg-[#1e120b] hover:bg-[#2c1a10] border border-[#c9a24b]/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                    <span>Shuffle</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Recommendation Cards List */}
          {recommendations.length > 0 ? (
            <div className="space-y-4 max-h-[72vh] overflow-y-auto speakeasy-scroll pr-1">
              {recommendations.map((rec) => {
                const { cocktail, directMatches, newIngredients, affinityPct } = rec;
                const previewItems = cocktailToBuildItems(cocktail);

                return (
                  <article
                    key={cocktail.id}
                    className="bg-[#150c07] border border-[#c9a24b]/22 hover:border-[#c9a24b]/50 rounded-2xl p-4 sm:p-5 transition-colors shadow-lg flex flex-col sm:flex-row gap-5 items-center sm:items-stretch"
                  >
                    {/* Live Visual Cocktail Preview */}
                    <div className="w-28 sm:w-32 shrink-0 rounded-xl bg-gradient-to-b from-[#1e120a] to-[#0d0704] border border-[#c9a24b]/15 flex items-center justify-center p-2">
                      <GlassVisual
                        glassType={cocktail.glass}
                        items={previewItems}
                        ice={cocktail.ice}
                        garnish={cocktail.garnish}
                        method={cocktail.method}
                        className="w-[100px] h-[142px]"
                      />
                    </div>

                    {/* Details & Actions */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-3 w-full">
                      <div>
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-serif text-xl font-bold text-[#f6ebd5]">
                            {cocktail.name}
                          </h3>
                          {likedKeys.length > 0 && (
                            <span className="font-mono text-xs font-semibold text-[#e7c878] tabular-nums">
                              {affinityPct}% Taste Match
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-[#9d8c73] flex flex-wrap items-center gap-2 mt-1">
                          <span>{cocktail.glass}</span>
                          <span aria-hidden="true">·</span>
                          <span>{cocktail.method}</span>
                          <span aria-hidden="true">·</span>
                          <span>{cocktail.ice} ice</span>
                          {cocktail.garnish !== "None" && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Garnish: {cocktail.garnish}</span>
                            </>
                          )}
                        </div>

                        {/* Interactive Recipe Ingredients (click any to add to liked palate) */}
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-xs">
                          {cocktail.recipe.map((r, i) => {
                            const isLiked = likedSet.has(r.key);
                            return (
                              <button
                                key={i}
                                onClick={() => toggleLike(r.key)}
                                title={isLiked ? "Remove from liked flavors" : "Add to liked flavors"}
                                className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                                  isLiked
                                    ? "text-[#e7c878] font-semibold"
                                    : "text-[#cbbba2] hover:text-[#f8ecd4]"
                                }`}
                              >
                                {isLiked ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                ) : (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#c9a24b]/45 shrink-0" />
                                )}
                                <span className="font-mono text-[11px] tabular-nums opacity-85">
                                  {convertAmount(r.amount, unit)}
                                </span>
                                <span>{r.name}</span>
                              </button>
                            );
                          })}
                        </div>

                        {likedKeys.length > 0 && newIngredients.length > 0 && directMatches.length > 0 && (
                          <p className="text-xs text-[#a9987e] mt-2.5">
                            Shares <strong className="text-[#f3e7d2] font-medium">{directMatches.join(", ")}</strong>
                            {" · "}Introduces <span className="text-[#e7c878]">{newIngredients.slice(0, 3).join(", ")}</span>
                          </p>
                        )}

                        <p className="text-xs text-[#b8a78e]/85 mt-2 leading-relaxed">
                          {cocktail.instr}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#c9a24b]/12">
                        <button
                          onClick={() => {
                            playSound.clink();
                            onPracticeCocktail(cocktail);
                          }}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#160d07] bg-gradient-to-b from-[#edd289] to-[#c9a24b] hover:brightness-110 rounded-lg transition-all cursor-pointer whitespace-nowrap"
                        >
                          <span>Mix This Drink</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="bg-[#150c07] border border-[#c9a24b]/20 rounded-2xl p-10 text-center space-y-3">
              <p className="font-serif text-lg text-[#e7c878]">
                No cocktails combine all {likedKeys.length} selected flavors at once
              </p>
              <p className="text-xs text-[#a9987e] max-w-md mx-auto leading-relaxed">
                Switch to Best Matches or Discover New to see cocktails that blend your favorites
                with classic complementary bottles.
              </p>
              <button
                onClick={() => {
                  playSound.clink();
                  setMatchMode("best");
                }}
                className="px-4 py-2 text-xs font-semibold text-[#160d07] bg-[#c9a24b] hover:bg-[#e7c878] rounded-lg transition-colors cursor-pointer"
              >
                Show Best Matches
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default TasteExplorer;
