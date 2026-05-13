export type HouseholdType = "single" | "couple" | "family" | "shared";
export type PrimaryGoal = "save_money" | "reduce_waste" | "eat_healthy" | "save_time";
export type SubscriptionTier = "free" | "pro" | "family";
export type PantryCategory =
  | "produce"
  | "dairy"
  | "pantry"
  | "frozen"
  | "meat"
  | "beverages"
  | "snacks"
  | "condiments"
  | "other";

export type ItemUnit = "count" | "g" | "kg" | "ml" | "L" | "oz" | "lb" | "cup" | "tbsp" | "tsp";

export interface UserProfile {
  id: string;
  email: string;
  name: string | null;
  household_size: number;
  household_type: HouseholdType;
  dietary_restrictions: string[];
  primary_goal: PrimaryGoal;
  weekly_budget: number | null;
  onboarding_complete: boolean;
  subscription_tier: SubscriptionTier;
  created_at: string;
}

export interface PantryItem {
  id: string;
  user_id: string;
  name: string;
  brand: string | null;
  quantity: number;
  unit: ItemUnit;
  fill_level: number;
  category: PantryCategory;
  last_scanned_at: string;
  estimated_depletion_date: string | null;
  image_url: string | null;
  created_at: string;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ScanSession {
  id: string;
  user_id: string;
  image_urls: string[];
  items_identified: ScannedItem[];
  items_confirmed: number;
  created_at: string;
}

export interface ScannedItem {
  name: string;
  brand: string | null;
  estimated_quantity: number;
  unit: ItemUnit;
  fill_level_percent: number;
  category: PantryCategory;
  selected: boolean;
}

export const CATEGORY_EMOJI: Record<PantryCategory, string> = {
  produce: "🥬",
  dairy: "🧀",
  pantry: "🥫",
  frozen: "🧊",
  meat: "🥩",
  beverages: "🥤",
  snacks: "🍿",
  condiments: "🧂",
  other: "📦",
};

export const DIETARY_OPTIONS = [
  "Vegetarian",
  "Vegan",
  "Gluten-free",
  "Dairy-free",
  "Nut allergy",
  "None of these",
] as const;

export const GOAL_OPTIONS: { value: PrimaryGoal; label: string; emoji: string }[] = [
  { value: "save_money", label: "Save money", emoji: "💰" },
  { value: "reduce_waste", label: "Reduce food waste", emoji: "🌱" },
  { value: "eat_healthy", label: "Eat healthier", emoji: "🥗" },
  { value: "save_time", label: "Save time", emoji: "⏰" },
];

export const HOUSEHOLD_OPTIONS: { value: HouseholdType; label: string; size: number }[] = [
  { value: "single", label: "Just me", size: 1 },
  { value: "couple", label: "Me + partner", size: 2 },
  { value: "family", label: "Family with kids", size: 4 },
  { value: "shared", label: "Shared house", size: 3 },
];
