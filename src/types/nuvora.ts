export type ViewId =
  | 'home'
  | 'intelligence'
  | 'generator'
  | 'repair'
  | 'marketplace'
  | 'finder'
  | 'universe'
  | 'impact'
  | 'rewards'
  | 'assistant'
  | 'dashboard'
  | 'profile';

export const OBJECT_CATEGORIES = [
  'Wood',
  'Plastic',
  'Metal',
  'Glass',
  'Paper',
  'Fabric',
  'Electronics',
  'Furniture',
  'Household objects',
  'Other',
] as const;

export type ObjectCategory = (typeof OBJECT_CATEGORIES)[number];

export interface RecommendedAction {
  action: 'Upcycle' | 'Repair' | 'Reuse / Resell' | 'Donate' | 'Recycle';
  reason: string;
  priority: 'Primary' | 'Alternative';
}

export interface ObjectAnalysis {
  id: string;
  objectName: string;
  category: ObjectCategory;
  summary: string;
  likelyMaterials: string[];
  visibleCondition: 'Like new' | 'Good' | 'Fair / worn' | 'Visibly damaged' | 'Unclear from photo';
  conditionNotes: string;
  visibleDamage: string[];
  reusePotential: 'High' | 'Moderate' | 'Low — best recycled';
  reusePotentialReason: string;
  repairability: 'Straightforward DIY' | 'Moderate skill' | 'Specialist recommended' | 'Not practical to repair';
  repairabilityNotes: string;
  recommendedActions: RecommendedAction[];
  safetyConcerns: string[];
  recyclingGuidance: string;
  estimatedWeightKg: number;
  observationLimitNote: string;
  previewImageUrl?: string;
  source: 'gemini' | 'sample';
  analyzedAt: string;
}

export type DiagramType = 'planter' | 'lamp' | 'shelf' | 'organizer' | 'bag' | 'furniture' | 'art';

export interface TransformationIdea {
  id: string;
  title: string;
  sourceObject: string;
  description: string;
  requiredMaterials: string[];
  requiredTools: string[];
  estimatedCost: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  completionTime: string;
  steps: string[];
  safetyPrecautions: string[];
  environmentalBenefit: string;
  estimatedWasteDivertedKg: number;
  diagramType: DiagramType;
  conceptImageUrl?: string;
  source?: 'gemini' | 'sample';
}

export interface RepairApproach {
  title: string;
  suitability: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Specialist';
  estimatedCost: string;
  estimatedTime: string;
  tools: string[];
  materials: string[];
  steps: string[];
}

export interface RepairPlan {
  itemSummary: string;
  visibleDamageAnalysis: string;
  approaches: RepairApproach[];
  repairVsReplace: {
    estimatedRepairCost: string;
    estimatedReplacementCost: string;
    verdict: 'Strongly worth repairing' | 'Case-by-case' | 'Consider recycling / replacement';
    reasoning: string;
  };
  hazardWarnings: string[];
  safetyDisclaimer: string;
  source: 'gemini' | 'sample';
}

export interface MarketplaceListing {
  id: string;
  sellerId: string;
  sellerDisplayName: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  priceUsd: number;
  isFree: boolean;
  location: string;
  status: 'available' | 'claimed' | 'removed';
  imageUrl?: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface DonationPlace {
  id: string;
  name: string;
  category:
    | 'Donation centre'
    | 'Recycling facility'
    | 'Repair workshop'
    | 'Second-hand store'
    | 'Reuse community'
    | 'Collection centre';
  address: string;
  city: string;
  contact: string;
  services: string[];
  hours: string;
  isDemo: boolean;
}

export interface ActivityRecord {
  id: string;
  actionType: 'analyze' | 'reuse' | 'repair' | 'donate' | 'listing' | 'recycle' | 'transform' | 'mission';
  title: string;
  material: string;
  weightKg: number;
  co2eKg: number;
  moneySavedUsd: number;
  xpEarned: number;
  verification: 'Self-reported' | 'App-recorded';
  dedupeKey?: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  suggestedFollowUps?: string[];
  createdAt: string;
}

export interface UniverseStage {
  id: string;
  index: number;
  title: string;
  tagline: string;
  description: string;
  exampleAction: string;
  targetView: ViewId;
  color: string;
}

export interface RewardBadge {
  id: string;
  title: string;
  description: string;
  requirementText: string;
  xpBonus: number;
  check: (stats: UserStatsSummary) => boolean;
}

export interface UserStatsSummary {
  analyzedCount: number;
  transformedCount: number;
  reusedCount: number;
  repairedCount: number;
  donatedCount: number;
  recycledCount: number;
  listingsCount: number;
  wasteDivertedKg: number;
  co2eSavedKg: number;
  moneySavedUsd: number;
  xp: number;
  level: number;
}
