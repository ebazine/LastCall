import React, { useState, useEffect, useRef } from "react";
import { BookOpen, Check, Minus, Plus, Search, X } from "lucide-react";
import { COCKTAILS, INGREDIENTS } from "../data";
import { Cocktail, Ingredient } from "../types";
import { convertAmount } from "../utils";
import { playSound } from "../utils/audio";

interface RecipeBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeCocktail?: Cocktail | null;
  toUnit?: "oz" | "cl";
  onToggleUnit?: (unit: "oz" | "cl") => void;
  initialTab?: "recipes" | "cabinet";
}

const CAT_LABEL: Record<string, string> = {
  whiskey: "Whisky & Whiskey",
  gin: "Gin",
  vodka: "Vodka",
  rum: "Rum",
  agave: "Agave & Tequila",
  brandy: "Brandy & Cognac",
  amaro: "Amari & Bittersweet",
  fortified: "Vermouth & Fortified Wine",
  liqueur: "Liqueurs",
  sparkling: "Sparkling & Champagne",
  bitters: "Aromatic Bitters",
  absinthe: "Absinthe",
  syrup: "Syrups & Sweeteners",
  juice: "Fresh Juices",
  mixer: "Sodas & Mixers",
  dairy: "Dairy & Cream",
  pantry: "Pantry & Botanicals",
};

export const RecipeBookModal: React.FC<RecipeBookModalProps> = ({
  isOpen,
  onClose,
  activeCocktail,
  toUnit = "oz",
  onToggleUnit,
  initialTab = "recipes",
}) => {
  const [tab, setTab] = useState<"recipes" | "cabinet">(initialTab);
  const [search, setSearch] = useState("");
  const [cabinetSearch, setCabinetSearch] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "can-make" | "missing-1">("all");

  const activeRowRef = useRef<HTMLDivElement>(null);

  const [cabinet, setCabinet] = useState<Set<string>>(() => {
    const saved = localStorage.getItem("lastcall_cabinet_keys");
    if (saved) {
      try {
        return new Set(JSON.parse(saved));
      } catch {
        return new Set();
      }
    }
    return new Set();
  });

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
      setSearch("");
      setCabinetSearch("");
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (isOpen && tab === "recipes" && activeCocktail) {
      const timer = setTimeout(() => {
        if (activeRowRef.current) {
          activeRowRef.current.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [isOpen, tab, activeCocktail]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  const toggleCabinetItem = (key: string) => {
    setCabinet((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      localStorage.setItem("lastcall_cabinet_keys", JSON.stringify(Array.from(next)));
      return next;
    });
  };

  const clearCabinet = () => {
    setCabinet(new Set());
    localStorage.setItem("lastcall_cabinet_keys", JSON.stringify([]));
  };

  const selectAllCabinet = () => {
    const allKeys = INGREDIENTS.map((i) => i.key);
    setCabinet(new Set(allKeys));
    localStorage.setItem("lastcall_cabinet_keys", JSON.stringify(allKeys));
  };

  const loadCommonPreset = () => {
    const common = [
      "bourbon",
      "gin",
      "vodka",
      "white rum",
      "tequila",
      "sweet vermouth",
      "dry vermouth",
      "campari",
      "triple sec",
      "angostura bitters",
      "simple syrup",
      "lemon juice",
      "lime juice",
      "club soda",
      "orange juice",
    ];
    setCabinet(new Set(common));
    localStorage.setItem("lastcall_cabinet_keys", JSON.stringify(common));
  };

  if (!isOpen) return null;

  const list = [...COCKTAILS].sort((a, b) => a.name.localeCompare(b.name));
  const readyCount = list.filter((c) => c.recipe.every((r) => cabinet.has(r.key))).length;
  const missingOneCount = list.filter(
    (c) => c.recipe.filter((r) => cabinet.has(r.key)).length >= c.recipe.length - 1
  ).length;

  const filteredList = list.filter((c) => {
    const f = search.trim().toLowerCase();
    const matchesText =
      !f ||
      c.name.toLowerCase().includes(f) ||
      c.recipe.some((r) => r.name.toLowerCase().includes(f)) ||
      c.glass.toLowerCase().includes(f) ||
      c.method.toLowerCase().includes(f);
    if (!matchesText) return false;

    const total = c.recipe.length;
    const owned = c.recipe.filter((r) => cabinet.has(r.key)).length;
    if (filterMode === "can-make") return owned === total;
    if (filterMode === "missing-1") return owned >= total - 1;
    return true;
  });

  return (
    <div
      id="book"
      role="dialog"
      aria-modal="true"
      aria-labelledby="companion-book-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060302]/85 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl h-[88vh] flex flex-col bg-[#160d08] border border-[#c9a24b]/40 rounded-2xl shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden">
        {/* Brass Corner Flourishes */}
        <div className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t border-l border-[#c9a24b]/50" />
        <div className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t border-r border-[#c9a24b]/50" />
        <div className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b border-l border-[#c9a24b]/50" />
        <div className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b border-r border-[#c9a24b]/50" />

        {/* Ledger Header */}
        <div className="flex items-center justify-between gap-4 px-6 pt-6 pb-4 border-b border-[#c9a24b]/15 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BookOpen className="w-5 h-5 text-[#c9a24b] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2
                id="companion-book-title"
                className="font-serif text-xl sm:text-2xl font-semibold text-[#f3e7d2] tracking-wide truncate"
              >
                The Bartender's Companion
              </h2>
              <p className="text-xs text-[#a9987e] mt-0.5">
                {COCKTAILS.length} Classic Formulas · {cabinet.size} Bottles in Cabinet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {onToggleUnit && (
              <div className="flex items-center bg-[#0d0704] border border-[#c9a24b]/20 rounded-lg p-0.5 font-mono text-xs">
                <button
                  onClick={() => {
                    playSound.clink();
                    onToggleUnit("oz");
                  }}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    toUnit === "oz"
                      ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                      : "text-[#a9987e] hover:text-[#f3e7d2]"
                  }`}
                >
                  oz
                </button>
                <button
                  onClick={() => {
                    playSound.clink();
                    onToggleUnit("cl");
                  }}
                  className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    toUnit === "cl"
                      ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                      : "text-[#a9987e] hover:text-[#f3e7d2]"
                  }`}
                >
                  cl
                </button>
              </div>
            )}

            <button
              onClick={onClose}
              aria-label="Close companion book"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#cbbba2] hover:text-[#f3e7d2] border border-[#c9a24b]/20 hover:border-[#c9a24b]/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <X className="w-4 h-4" />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex px-6 border-b border-[#c9a24b]/15 shrink-0 gap-6">
          <button
            onClick={() => {
              playSound.clink();
              setTab("recipes");
            }}
            className={`py-3.5 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              tab === "recipes"
                ? "border-[#e7c878] text-[#e7c878]"
                : "border-transparent text-[#9d8c73] hover:text-[#f3e7d2]"
            }`}
          >
            Recipe Book ({COCKTAILS.length})
          </button>
          <button
            onClick={() => {
              playSound.clink();
              setTab("cabinet");
            }}
            className={`py-3.5 text-sm font-medium border-b-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              tab === "cabinet"
                ? "border-[#e7c878] text-[#e7c878]"
                : "border-transparent text-[#9d8c73] hover:text-[#f3e7d2]"
            }`}
          >
            My Bar Cabinet ({cabinet.size})
          </button>
        </div>

        {/* Body */}
        {tab === "recipes" ? (
          <div className="flex-1 flex flex-col min-h-0 px-6 py-5">
            {/* Search & Segmented Filter Row */}
            <div className="flex flex-col sm:flex-row gap-3 mb-4 shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#9d8c73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by cocktail, spirit, glass, or method..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm text-[#f3e7d2] placeholder-[#8c7b63] bg-[#0c0704] border border-[#c9a24b]/25 focus:border-[#e7c878] rounded-lg focus:outline-none transition-colors"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-[#0c0704] border border-[#c9a24b]/20 rounded-lg self-start sm:self-auto shrink-0">
                <button
                  onClick={() => {
                    playSound.clink();
                    setFilterMode("all");
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    filterMode === "all"
                      ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                      : "text-[#b8a78e] hover:text-[#f3e7d2]"
                  }`}
                >
                  All ({list.length})
                </button>
                <button
                  onClick={() => {
                    playSound.clink();
                    setFilterMode("can-make");
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    filterMode === "can-make"
                      ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                      : "text-[#b8a78e] hover:text-[#f3e7d2]"
                  }`}
                >
                  Ready ({readyCount})
                </button>
                <button
                  onClick={() => {
                    playSound.clink();
                    setFilterMode("missing-1");
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                    filterMode === "missing-1"
                      ? "bg-[#c9a24b] text-[#140b06] font-semibold"
                      : "text-[#b8a78e] hover:text-[#f3e7d2]"
                  }`}
                >
                  Missing 1 ({missingOneCount})
                </button>
              </div>
            </div>

            {/* Scrollable Recipe Index */}
            <div className="flex-1 overflow-y-auto speakeasy-scroll divide-y divide-[#c9a24b]/12 pr-2">
              {filteredList.length > 0 ? (
                filteredList.map((c) => {
                  const isActive = activeCocktail && activeCocktail.id === c.id;
                  const total = c.recipe.length;
                  const owned = c.recipe.filter((r) => cabinet.has(r.key)).length;
                  const missingCount = total - owned;

                  return (
                    <div
                      key={c.id}
                      ref={isActive ? activeRowRef : null}
                      className={`py-4 px-3 transition-colors rounded-lg ${
                        isActive ? "bg-[#c9a24b]/10 border border-[#c9a24b]/40 my-1" : "hover:bg-[#1f130c]/60"
                      }`}
                    >
                      {/* Title & Unboxed Metadata */}
                      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                        <div className="flex flex-wrap items-baseline gap-2.5">
                          <h3 className="font-serif text-lg font-semibold text-[#e7c878]">
                            {c.name}
                          </h3>
                          {isActive && (
                            <span className="text-xs font-mono text-[#e7c878]">
                              · Current Order
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-mono tabular-nums text-[#a9987e]">
                          {missingCount === 0 ? (
                            <span className="text-emerald-400">Ready to mix</span>
                          ) : missingCount === 1 ? (
                            <span className="text-amber-300">Missing 1 bottle</span>
                          ) : (
                            <span>Missing {missingCount} of {total}</span>
                          )}
                        </div>
                      </div>

                      {/* Ingredients Clean Horizontal List */}
                      <div className="flex flex-wrap gap-x-5 gap-y-1.5 mb-2.5 text-sm">
                        {c.recipe.map((r, i) => {
                          const isStocked = cabinet.has(r.key);
                          return (
                            <span
                              key={i}
                              className={`inline-flex items-center gap-1.5 ${
                                isStocked ? "text-[#f3e7d2]" : "text-[#cbbba2]"
                              }`}
                            >
                              {isStocked ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" aria-label="In cabinet" />
                              ) : (
                                <Minus className="w-3.5 h-3.5 text-[#7a6852] shrink-0" aria-label="Not stocked" />
                              )}
                              <span className="font-mono text-xs font-medium text-[#e7c878] tabular-nums">
                                {convertAmount(r.amount, toUnit as "oz" | "cl")}
                              </span>
                              <span>{r.name}</span>
                            </span>
                          );
                        })}
                      </div>

                      {/* Clean Unboxed Specs & Instructions */}
                      <div className="text-xs text-[#9d8c73] flex flex-wrap items-center gap-2 mb-1.5">
                        <span>{c.glass}</span>
                        <span aria-hidden="true">·</span>
                        <span>{c.method}</span>
                        <span aria-hidden="true">·</span>
                        <span>{c.ice} ice</span>
                        {c.garnish !== "None" && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Garnish: {c.garnish}</span>
                          </>
                        )}
                      </div>
                      <p className="text-xs text-[#cbbba2]/85 leading-relaxed">
                        {c.instr}
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-16 text-[#9d8c73] text-sm">
                  {filterMode !== "all"
                    ? "No classic recipes match your current bar cabinet filter. Stock more bottles in My Bar Cabinet to unlock them."
                    : `No classic recipes found matching "${search}".`}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Bar Cabinet Inventory Manager */
          <div className="flex-1 flex flex-col min-h-0 px-6 py-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#c9a24b]/15 shrink-0">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#9d8c73] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={cabinetSearch}
                  onChange={(e) => setCabinetSearch(e.target.value)}
                  placeholder="Filter spirits, syrups, bitters, or mixers..."
                  className="w-full pl-10 pr-4 py-2 text-sm text-[#f3e7d2] placeholder-[#8c7b63] bg-[#0c0704] border border-[#c9a24b]/25 focus:border-[#e7c878] rounded-lg focus:outline-none transition-colors"
                />
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => {
                    playSound.pour();
                    loadCommonPreset();
                  }}
                  className="px-3 py-2 text-xs font-medium text-[#e7c878] bg-[#24160e] hover:bg-[#311f13] border border-[#c9a24b]/30 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Home Bar Essentials
                </button>
                <button
                  onClick={() => {
                    playSound.clink();
                    selectAllCabinet();
                  }}
                  className="px-3 py-2 text-xs font-medium text-[#cbbba2] hover:text-[#f3e7d2] border border-[#c9a24b]/20 hover:border-[#c9a24b]/50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Stock All
                </button>
                <button
                  onClick={() => {
                    playSound.clink();
                    clearCabinet();
                  }}
                  className="px-3 py-2 text-xs font-medium text-rose-300 hover:text-rose-200 border border-rose-500/25 hover:border-rose-400/50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto speakeasy-scroll space-y-6 pr-2 pt-4">
              {(() => {
                const q = cabinetSearch.trim().toLowerCase();
                const filteredIngs = INGREDIENTS.filter(
                  (i) => !q || i.name.toLowerCase().includes(q)
                );

                if (filteredIngs.length === 0) {
                  return (
                    <div className="text-center py-12 text-[#9d8c73] text-sm">
                      No bottles matching "{cabinetSearch}".
                    </div>
                  );
                }

                const groups: Record<string, Ingredient[]> = {};
                filteredIngs.forEach((ing) => {
                  groups[ing.category] = groups[ing.category] || [];
                  groups[ing.category].push(ing);
                });

                return Object.keys(groups).map((catKey) => {
                  const ings = groups[catKey];
                  const label = CAT_LABEL[catKey] || catKey;

                  return (
                    <div key={catKey}>
                      <h3 className="font-serif text-sm font-semibold text-[#c9a24b] pb-2 mb-2.5 border-b border-[#c9a24b]/12">
                        {label}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {ings.map((ing) => {
                          const isChecked = cabinet.has(ing.key);
                          return (
                            <button
                              key={ing.key}
                              onClick={() => {
                                playSound.pour();
                                toggleCabinetItem(ing.key);
                              }}
                              className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg border text-left text-xs transition-colors cursor-pointer ${
                                isChecked
                                  ? "bg-[#c9a24b]/15 border-[#c9a24b]/60 text-[#f8ecd4]"
                                  : "bg-[#110a06] border-[#c9a24b]/12 text-[#b8a78e] hover:border-[#c9a24b]/35 hover:text-[#f3e7d2]"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/15"
                                  style={{ backgroundColor: ing.color }}
                                />
                                <span className="truncate font-medium">{ing.name}</span>
                              </div>
                              {isChecked ? (
                                <Check className="w-3.5 h-3.5 text-[#e7c878] shrink-0" />
                              ) : (
                                <Plus className="w-3.5 h-3.5 text-[#7a6852] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RecipeBookModal;
