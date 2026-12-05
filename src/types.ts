export interface RecipeIngredient {
  key: string;
  name: string;
  amount: string;
}

export interface Cocktail {
  id: number;
  name: string;
  recipe: RecipeIngredient[];
  glass: string;
  method: string;
  ice: string;
  garnish: string;
  instr: string;
}

export interface Ingredient {
  key: string;
  name: string;
  category: string;
  color: string;
}

export interface BuildItem {
  key: string;
  name: string;
  color: string;
  category: string;
  amount: string;
}

export interface Patron {
  name: string;
  skin: string;
  hair: string;
  shirt: string;
  hairStyle: number;
  beard: boolean;
  glasses: boolean;
  hat: boolean;
  smile: boolean;
  note: string;
  order: string;
}

export interface GameBuild {
  glass: string | null;
  items: BuildItem[];
  method: string | null;
  ice: string;
  garnishes: string[];
}

export interface GameState {
  mode: "learn" | "service";
  maxIng: number;
  label: string;
  score: number;
  served: number;
  streak: number;
  cocktail: Cocktail | null;
  customer: Patron | null;
  build: GameBuild;
  peeksLeft: number;
  filter: string;
  cat: string;
}
