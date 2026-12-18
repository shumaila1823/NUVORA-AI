import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  logFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  DEMO_MARKETPLACE_LISTINGS,
  IMPACT_FACTORS,
  REWARD_BADGES,
  SAMPLE_ANALYSES,
  SAMPLE_TRANSFORMATIONS,
} from '../data/demoData';
import type {
  ActivityRecord,
  ChatMessage,
  MarketplaceListing,
  ObjectAnalysis,
  TransformationIdea,
  UserStatsSummary,
  ViewId,
} from '../types/nuvora';
import { ToastHost, type ToastItem } from '../components/ToastHost';

interface ProfilePrefs {
  displayName: string;
  bio: string;
  locationLabel: string;
  reducedMotion: boolean;
}

interface GuestStore {
  savedObjects: ObjectAnalysis[];
  savedTransformations: TransformationIdea[];
  activities: ActivityRecord[];
  favoriteListingIds: string[];
  localListings: MarketplaceListing[];
  profile: ProfilePrefs;
}

const GUEST_STORAGE_KEY = 'nuvora_guest_state_v1';

const DEFAULT_GUEST: GuestStore = {
  savedObjects: [],
  savedTransformations: [],
  activities: [],
  favoriteListingIds: [],
  localListings: [],
  profile: {
    displayName: 'Guest Explorer',
    bio: 'Exploring creative reuse and everyday repair.',
    locationLabel: '',
    reducedMotion: false,
  },
};

function readGuestStore(): GuestStore {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (!raw) return DEFAULT_GUEST;
    const parsed = JSON.parse(raw) as Partial<GuestStore>;
    return {
      savedObjects: Array.isArray(parsed.savedObjects) ? parsed.savedObjects : [],
      savedTransformations: Array.isArray(parsed.savedTransformations) ? parsed.savedTransformations : [],
      activities: Array.isArray(parsed.activities) ? parsed.activities : [],
      favoriteListingIds: Array.isArray(parsed.favoriteListingIds) ? parsed.favoriteListingIds : [],
      localListings: Array.isArray(parsed.localListings) ? parsed.localListings : [],
      profile: {
        displayName: parsed.profile?.displayName || DEFAULT_GUEST.profile.displayName,
        bio: parsed.profile?.bio || DEFAULT_GUEST.profile.bio,
        locationLabel: parsed.profile?.locationLabel || '',
        reducedMotion: Boolean(parsed.profile?.reducedMotion),
      },
    };
  } catch {
    return DEFAULT_GUEST;
  }
}

function writeGuestStore(store: GuestStore) {
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'] as const;
const VALID_DIAGRAM_TYPES = ['planter', 'lamp', 'shelf', 'organizer', 'bag', 'furniture', 'art'] as const;

function clampFinite(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, num));
}

interface NuvoraContextValue {
  activeView: ViewId;
  navigateTo: (view: ViewId) => void;
  user: User | null;
  authReady: boolean;
  isGuest: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  profile: ProfilePrefs;
  updateProfilePrefs: (next: Partial<ProfilePrefs>) => Promise<void>;
  aiConfigured: boolean | null;
  // Workspace active object & generated ideas
  currentObject: ObjectAnalysis | null;
  setCurrentObject: (obj: ObjectAnalysis | null) => void;
  generatedIdeas: TransformationIdea[];
  setGeneratedIdeas: (ideas: TransformationIdea[]) => void;
  // Saved collections
  savedObjects: ObjectAnalysis[];
  saveObjectAnalysis: (obj: ObjectAnalysis) => Promise<void>;
  removeSavedObject: (id: string) => Promise<void>;
  savedTransformations: TransformationIdea[];
  saveTransformation: (idea: TransformationIdea) => Promise<void>;
  removeSavedTransformation: (id: string) => Promise<void>;
  // Activities & rewards
  activities: ActivityRecord[];
  logActivity: (entry: {
    actionType: ActivityRecord['actionType'];
    title: string;
    material?: string;
    weightKg?: number;
    moneySavedUsd?: number;
    xpEarned?: number;
    verification?: 'Self-reported' | 'App-recorded';
    dedupeKey?: string;
  }) => Promise<boolean>;
  stats: UserStatsSummary;
  unlockedBadgeIds: string[];
  // Marketplace
  listings: MarketplaceListing[];
  favoriteListingIds: string[];
  toggleFavoriteListing: (listingId: string) => Promise<void>;
  createListing: (input: {
    title: string;
    description: string;
    category: string;
    condition: string;
    priceUsd: number;
    isFree: boolean;
    location: string;
    imageUrl?: string;
  }) => Promise<void>;
  inquiries: Record<string, Array<{ id: string; senderName: string; message: string; createdAt: string }>>;
  sendInquiry: (listing: MarketplaceListing, message: string) => Promise<void>;
  // Assistant chat
  chatMessages: ChatMessage[];
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  // Utility
  notify: (message: string, tone?: ToastItem['tone']) => void;
  clearGuestData: () => void;
}

const NuvoraContext = createContext<NuvoraContextValue | null>(null);

export const useNuvora = (): NuvoraContextValue => {
  const ctx = useContext(NuvoraContext);
  if (!ctx) throw new Error('useNuvora must be used inside NuvoraProvider');
  return ctx;
};

export const NuvoraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [guestStore, setGuestStore] = useState<GuestStore>(() =>
    typeof window !== 'undefined' ? readGuestStore() : DEFAULT_GUEST
  );

  const [cloudProfile, setCloudProfile] = useState<ProfilePrefs>(DEFAULT_GUEST.profile);
  const [cloudSavedObjects, setCloudSavedObjects] = useState<ObjectAnalysis[]>([]);
  const [cloudSavedTransformations, setCloudSavedTransformations] = useState<TransformationIdea[]>([]);
  const [cloudActivities, setCloudActivities] = useState<ActivityRecord[]>([]);
  const [cloudFavoriteIds, setCloudFavoriteIds] = useState<string[]>([]);
  const [cloudListings, setCloudListings] = useState<MarketplaceListing[]>([]);

  const [currentObject, setCurrentObject] = useState<ObjectAnalysis | null>(SAMPLE_ANALYSES[0]);
  const [generatedIdeas, setGeneratedIdeas] = useState<TransformationIdea[]>(SAMPLE_TRANSFORMATIONS);

  const [inquiries, setInquiries] = useState<
    Record<string, Array<{ id: string; senderName: string; message: string; createdAt: string }>>
  >({});

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      content:
        'Welcome to NUVORA AI. I am connected to your active object workspace. Ask how to reuse, repair, donate, or sort any material.',
      suggestedFollowUps: [
        'How can I reuse my current object?',
        'What tools would I need to repair it?',
        'How should I prepare it for recycling?',
      ],
      createdAt: new Date().toISOString(),
    },
  ]);

  const notify = useCallback((message: string, tone: ToastItem['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigateTo = useCallback((view: ViewId) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Check backend Gemini availability once
  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : { aiConfigured: false }))
      .then((data: { aiConfigured?: boolean }) => setAiConfigured(Boolean(data?.aiConfigured)))
      .catch(() => setAiConfigured(false));
  }, []);

  // Sync guest store to localStorage
  useEffect(() => {
    writeGuestStore(guestStore);
  }, [guestStore]);

  // Listen to Firebase auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (!nextUser) {
        setCloudSavedObjects([]);
        setCloudSavedTransformations([]);
        setCloudActivities([]);
        setCloudFavoriteIds([]);
        return;
      }

      // Ensure user profile doc exists (owner-only)
      try {
        const profileRef = doc(db, 'users', nextUser.uid);
        const snap = await getDoc(profileRef);
        if (!snap.exists() && nextUser.emailVerified) {
          const initialName = (nextUser.displayName || 'NUVORA Member').slice(0, 80);
          await setDoc(profileRef, {
            uid: nextUser.uid,
            displayName: initialName,
            email: (nextUser.email || '').slice(0, 160),
            bio: 'Exploring circular living with NUVORA AI.',
            locationLabel: '',
            xp: 0,
            reducedMotion: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setCloudProfile({
            displayName: initialName,
            bio: 'Exploring circular living with NUVORA AI.',
            locationLabel: '',
            reducedMotion: false,
          });
        } else if (snap.exists()) {
          const d = snap.data();
          setCloudProfile({
            displayName: String(d.displayName || nextUser.displayName || 'NUVORA Member'),
            bio: String(d.bio || ''),
            locationLabel: String(d.locationLabel || ''),
            reducedMotion: Boolean(d.reducedMotion),
          });
        }
      } catch (err) {
        console.warn('Could not load user profile:', err);
      }

      // Load user-scoped collections with bounded queries (sorted client-side to avoid requiring composite indexes)
      try {
        const objQ = query(
          collection(db, 'users', nextUser.uid, 'savedObjects'),
          where('ownerId', '==', nextUser.uid),
          limit(40)
        );
        const objSnap = await getDocs(objQ);
        const items: ObjectAnalysis[] = objSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            objectName: String(data.objectName || 'Saved object'),
            category: (data.category || 'Other') as ObjectAnalysis['category'],
            summary: String(data.summary || ''),
            likelyMaterials: Array.isArray(data.likelyMaterials) ? data.likelyMaterials : [],
            visibleCondition: (data.visibleCondition || 'Unclear from photo') as ObjectAnalysis['visibleCondition'],
            conditionNotes: '',
            visibleDamage: [],
            reusePotential: (data.reusePotential || 'Moderate') as ObjectAnalysis['reusePotential'],
            reusePotentialReason: '',
            repairability: 'Moderate skill',
            repairabilityNotes: '',
            recommendedActions: [],
            safetyConcerns: [],
            recyclingGuidance: '',
            estimatedWeightKg: Number(data.estimatedWeightKg || 1),
            observationLimitNote: 'Saved snapshot from your account.',
            source: 'gemini',
            analyzedAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        items.sort((a, b) => b.analyzedAt.localeCompare(a.analyzedAt));
        setCloudSavedObjects(items);
      } catch (err) {
        console.warn('Saved objects load skipped:', err);
      }

      try {
        const trQ = query(
          collection(db, 'users', nextUser.uid, 'savedTransformations'),
          where('ownerId', '==', nextUser.uid),
          limit(40)
        );
        const trSnap = await getDocs(trQ);
        const items = trSnap.docs.map((d) => {
          const data = d.data();
          return {
            ts: data.createdAt?.toDate?.()?.getTime?.() || 0,
            item: {
              id: d.id,
              title: String(data.title || 'Saved concept'),
              sourceObject: String(data.sourceObject || ''),
              description: String(data.description || ''),
              requiredMaterials: [],
              requiredTools: [],
              estimatedCost: String(data.estimatedCost || '$0–$15'),
              difficulty: (data.difficulty || 'Beginner') as TransformationIdea['difficulty'],
              completionTime: String(data.completionTime || '2 hours'),
              steps: [],
              safetyPrecautions: [],
              environmentalBenefit: 'Saved from your second-life studio.',
              estimatedWasteDivertedKg: Number(data.estimatedWasteDivertedKg || 1.5),
              diagramType: (data.diagramType || 'planter') as TransformationIdea['diagramType'],
              source: 'gemini' as const,
            },
          };
        });
        items.sort((a, b) => b.ts - a.ts);
        setCloudSavedTransformations(items.map((x) => x.item));
      } catch (err) {
        console.warn('Saved transformations load skipped:', err);
      }

      try {
        const actQ = query(
          collection(db, 'users', nextUser.uid, 'activities'),
          where('ownerId', '==', nextUser.uid),
          limit(60)
        );
        const actSnap = await getDocs(actQ);
        const items: ActivityRecord[] = actSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            actionType: data.actionType || 'reuse',
            title: String(data.title || 'Recorded action'),
            material: String(data.material || 'Other'),
            weightKg: Number(data.weightKg || 0),
            co2eKg: Number(data.co2eKg || 0),
            moneySavedUsd: Number(data.moneySavedUsd || 0),
            xpEarned: Number(data.xpEarned || 0),
            verification: data.verification || 'Self-reported',
            dedupeKey: data.dedupeKey || undefined,
            createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
          };
        });
        items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setCloudActivities(items);
      } catch (err) {
        console.warn('Activities load skipped:', err);
      }

      try {
        const favQ = query(
          collection(db, 'users', nextUser.uid, 'favorites'),
          where('ownerId', '==', nextUser.uid),
          limit(50)
        );
        const favSnap = await getDocs(favQ);
        setCloudFavoriteIds(favSnap.docs.map((d) => d.id));
      } catch (err) {
        console.warn('Favorites load skipped:', err);
      }
    });
    return unsub;
  }, []);

  // Load public available marketplace listings once auth is ready
  useEffect(() => {
    if (!authReady) return;
    const loadListings = async () => {
      try {
        const q = query(
          collection(db, 'marketplaceListings'),
          where('status', '==', 'available'),
          limit(30)
        );
        const snap = await getDocs(q);
        setCloudListings(
          snap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              sellerId: String(data.sellerId || ''),
              sellerDisplayName: String(data.sellerDisplayName || 'Community Member'),
              title: String(data.title || ''),
              description: String(data.description || ''),
              category: String(data.category || 'Other'),
              condition: String(data.condition || 'Good'),
              priceUsd: Number(data.priceUsd || 0),
              isFree: Boolean(data.isFree),
              location: String(data.location || 'Local'),
              status: data.status || 'available',
              imageUrl: data.imageUrl ? String(data.imageUrl) : undefined,
              isDemo: false,
              createdAt: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
            };
          })
        );
      } catch {
        // Fallback smoothly to demo entries when offline or unseeded
      }
    };
    void loadListings();
  }, [authReady]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      notify('Signed in with Google. Your records now sync to Firestore.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in.';
      notify(msg.includes('popup-closed') ? 'Sign-in cancelled.' : msg, 'error');
    }
  }, [notify]);

  const signOutUser = useCallback(async () => {
    try {
      await signOut(auth);
      notify('Signed out. You are now browsing in guest mode.', 'info');
    } catch {
      notify('Could not sign out cleanly.', 'error');
    }
  }, [notify]);

  const profile = user ? cloudProfile : guestStore.profile;
  const savedObjects = user ? cloudSavedObjects : guestStore.savedObjects;
  const savedTransformations = user ? cloudSavedTransformations : guestStore.savedTransformations;
  const activities = user ? cloudActivities : guestStore.activities;
  const favoriteListingIds = user ? cloudFavoriteIds : guestStore.favoriteListingIds;

  const listings = useMemo(() => {
    const custom = user ? cloudListings : guestStore.localListings;
    return [...custom, ...DEMO_MARKETPLACE_LISTINGS];
  }, [user, cloudListings, guestStore.localListings]);

  const updateProfilePrefs = useCallback(
    async (next: Partial<ProfilePrefs>) => {
      if (!user) {
        setGuestStore((prev) => ({
          ...prev,
          profile: { ...prev.profile, ...next },
        }));
        notify('Guest preferences updated locally.', 'success');
        return;
      }
      const merged = { ...cloudProfile, ...next };
      const safeDisplayName = merged.displayName.trim().slice(0, 80) || user.displayName?.slice(0, 80) || 'NUVORA Member';
      const safeBio = merged.bio.slice(0, 320);
      const safeLocation = merged.locationLabel.slice(0, 120);
      const safeReduced = Boolean(merged.reducedMotion);
      const profileRef = doc(db, 'users', user.uid);
      try {
        await updateDoc(profileRef, {
          displayName: safeDisplayName,
          bio: safeBio,
          locationLabel: safeLocation,
          reducedMotion: safeReduced,
          updatedAt: serverTimestamp(),
        });
        setCloudProfile({
          displayName: safeDisplayName,
          bio: safeBio,
          locationLabel: safeLocation,
          reducedMotion: safeReduced,
        });
        notify('Profile saved to your account.', 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('No document to update') || msg.includes('not-found')) {
          try {
            await setDoc(profileRef, {
              uid: user.uid,
              displayName: safeDisplayName,
              email: (user.email || '').slice(0, 160),
              bio: safeBio,
              locationLabel: safeLocation,
              xp: 0,
              reducedMotion: safeReduced,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            setCloudProfile({
              displayName: safeDisplayName,
              bio: safeBio,
              locationLabel: safeLocation,
              reducedMotion: safeReduced,
            });
            notify('Profile saved to your account.', 'success');
            return;
          } catch (createErr) {
            notify(logFirestoreError(createErr, OperationType.CREATE, `users/${user.uid}`), 'error');
            return;
          }
        }
        notify(logFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`), 'error');
      }
    },
    [user, cloudProfile, notify]
  );

  const saveObjectAnalysis = useCallback(
    async (obj: ObjectAnalysis) => {
      if (savedObjects.some((item) => item.id === obj.id || (item.objectName === obj.objectName && item.summary === obj.summary))) {
        notify('This object analysis is already saved.', 'info');
        return;
      }
      if (!user) {
        setGuestStore((prev) => ({
          ...prev,
          savedObjects: [obj, ...prev.savedObjects].slice(0, 40),
        }));
        notify('Object analysis saved locally.', 'success');
        return;
      }
      const path = `users/${user.uid}/savedObjects`;
      try {
        const ref = await addDoc(collection(db, path), {
          ownerId: user.uid,
          objectName: (obj.objectName || 'Analyzed object').trim().slice(0, 160) || 'Analyzed object',
          category: (obj.category || 'Other').trim().slice(0, 60) || 'Other',
          summary: (obj.summary || 'Saved object analysis.').trim().slice(0, 800) || 'Saved object analysis.',
          likelyMaterials: Array.isArray(obj.likelyMaterials)
            ? obj.likelyMaterials
                .filter((m): m is string => typeof m === 'string' && m.trim().length > 0)
                .slice(0, 10)
                .map((m) => m.slice(0, 80))
            : [],
          visibleCondition: (obj.visibleCondition || 'Unclear from photo').trim().slice(0, 80) || 'Unclear from photo',
          reusePotential: (obj.reusePotential || 'Moderate').slice(0, 60),
          estimatedWeightKg: clampFinite(obj.estimatedWeightKg, 0, 5000, 1),
          createdAt: serverTimestamp(),
        });
        setCloudSavedObjects((prev) => [{ ...obj, id: ref.id }, ...prev]);
        notify('Object saved to your account.', 'success');
      } catch (err) {
        notify(logFirestoreError(err, OperationType.CREATE, path), 'error');
      }
    },
    [user, savedObjects, notify]
  );

  const removeSavedObject = useCallback(
    async (id: string) => {
      if (!user) {
        setGuestStore((prev) => ({
          ...prev,
          savedObjects: prev.savedObjects.filter((item) => item.id !== id),
        }));
        notify('Removed saved object.', 'info');
        return;
      }
      if (!VALID_ID_RE.test(id)) {
        notify('Invalid object reference.', 'error');
        return;
      }
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'savedObjects', id));
        setCloudSavedObjects((prev) => prev.filter((item) => item.id !== id));
        notify('Removed saved object.', 'info');
      } catch (err) {
        notify(logFirestoreError(err, OperationType.DELETE, `users/${user.uid}/savedObjects/${id}`), 'error');
      }
    },
    [user, notify]
  );

  const saveTransformation = useCallback(
    async (idea: TransformationIdea) => {
      if (savedTransformations.some((item) => item.title === idea.title && item.sourceObject === idea.sourceObject)) {
        notify('This transformation idea is already saved.', 'info');
        return;
      }
      if (!user) {
        setGuestStore((prev) => ({
          ...prev,
          savedTransformations: [idea, ...prev.savedTransformations].slice(0, 40),
        }));
        notify('Transformation idea saved.', 'success');
        return;
      }
      const path = `users/${user.uid}/savedTransformations`;
      const safeDifficulty = VALID_DIFFICULTIES.includes(idea.difficulty)
        ? idea.difficulty
        : 'Beginner';
      const safeDiagramType = VALID_DIAGRAM_TYPES.includes(idea.diagramType)
        ? idea.diagramType
        : 'planter';
      try {
        const ref = await addDoc(collection(db, path), {
          ownerId: user.uid,
          title: (idea.title || 'Second-life concept').trim().slice(0, 140) || 'Second-life concept',
          sourceObject: (idea.sourceObject || 'Household object').trim().slice(0, 160) || 'Household object',
          description: (idea.description || '').slice(0, 800),
          difficulty: safeDifficulty,
          estimatedCost: (idea.estimatedCost || '').slice(0, 40),
          completionTime: (idea.completionTime || '').slice(0, 60),
          diagramType: safeDiagramType,
          estimatedWasteDivertedKg: clampFinite(idea.estimatedWasteDivertedKg, 0, 5000, 1.5),
          createdAt: serverTimestamp(),
        });
        setCloudSavedTransformations((prev) => [{ ...idea, id: ref.id }, ...prev]);
        notify('Transformation saved to your account.', 'success');
      } catch (err) {
        notify(logFirestoreError(err, OperationType.CREATE, path), 'error');
      }
    },
    [user, savedTransformations, notify]
  );

  const removeSavedTransformation = useCallback(
    async (id: string) => {
      if (!user) {
        setGuestStore((prev) => ({
          ...prev,
          savedTransformations: prev.savedTransformations.filter((item) => item.id !== id),
        }));
        notify('Removed saved transformation.', 'info');
        return;
      }
      if (!VALID_ID_RE.test(id)) {
        notify('Invalid transformation reference.', 'error');
        return;
      }
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'savedTransformations', id));
        setCloudSavedTransformations((prev) => prev.filter((item) => item.id !== id));
        notify('Removed saved transformation.', 'info');
      } catch (err) {
        notify(logFirestoreError(err, OperationType.DELETE, `users/${user.uid}/savedTransformations/${id}`), 'error');
      }
    },
    [user, notify]
  );

  const logActivity = useCallback<NuvoraContextValue['logActivity']>(
    async ({
      actionType,
      title,
      material = 'Other',
      weightKg = 1.0,
      moneySavedUsd,
      xpEarned,
      verification = 'Self-reported',
      dedupeKey,
    }) => {
      // Prevent duplicate mission or reward claims
      if (dedupeKey && activities.some((a) => a.dedupeKey === dedupeKey)) {
        notify('You have already claimed this activity.', 'info');
        return false;
      }

      const factor = IMPACT_FACTORS[material] || IMPACT_FACTORS.Other;
      const safeWeight = Number(clampFinite(weightKg, 0, 5000, 1).toFixed(2));
      const co2eKg = Number(clampFinite(safeWeight * factor.co2ePerKg, 0, 10000, 0).toFixed(2));
      const savedUsd =
        moneySavedUsd !== undefined
          ? clampFinite(moneySavedUsd, 0, 50000, 0)
          : actionType === 'reuse' || actionType === 'repair' || actionType === 'transform'
          ? clampFinite(factor.avgSavingsUsd, 0, 50000, 0)
          : 0;
      const xp = clampFinite(
        xpEarned ?? (actionType === 'repair' ? 60 : actionType === 'transform' ? 75 : actionType === 'donate' ? 50 : actionType === 'listing' ? 45 : actionType === 'analyze' ? 25 : 35),
        0,
        500,
        25
      );
      const safeTitle = (title || 'Recorded action').trim().slice(0, 140) || 'Recorded action';

      const newRecord: ActivityRecord = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        actionType,
        title: safeTitle,
        material: (material || 'Other').slice(0, 60),
        weightKg: safeWeight,
        co2eKg,
        moneySavedUsd: savedUsd,
        xpEarned: xp,
        verification,
        dedupeKey,
        createdAt: new Date().toISOString(),
      };

      if (!user) {
        setGuestStore((prev) => ({
          ...prev,
          activities: [newRecord, ...prev.activities].slice(0, 100),
        }));
        notify(`Logged (+${xp} XP): ${safeTitle}`, 'success');
        return true;
      }

      const path = `users/${user.uid}/activities`;
      try {
        const ref = await addDoc(collection(db, path), {
          ownerId: user.uid,
          actionType,
          title: newRecord.title,
          material: newRecord.material.slice(0, 60),
          weightKg: newRecord.weightKg,
          co2eKg: newRecord.co2eKg,
          moneySavedUsd: newRecord.moneySavedUsd,
          xpEarned: newRecord.xpEarned,
          verification: newRecord.verification,
          ...(dedupeKey ? { dedupeKey: dedupeKey.slice(0, 120) } : {}),
          createdAt: serverTimestamp(),
        });
        setCloudActivities((prev) => [{ ...newRecord, id: ref.id }, ...prev]);
        notify(`Logged (+${xp} XP): ${safeTitle}`, 'success');
        return true;
      } catch (err) {
        notify(logFirestoreError(err, OperationType.CREATE, path), 'error');
        return false;
      }
    },
    [user, activities, notify]
  );

  const toggleFavoriteListing = useCallback(
    async (listingId: string) => {
      const exists = favoriteListingIds.includes(listingId);
      if (!user) {
        setGuestStore((prev) => ({
          ...prev,
          favoriteListingIds: exists
            ? prev.favoriteListingIds.filter((id) => id !== listingId)
            : [...prev.favoriteListingIds, listingId],
        }));
        notify(exists ? 'Removed from saved listings.' : 'Saved to favorites.', 'info');
        return;
      }

      if (!VALID_ID_RE.test(listingId)) {
        notify('Invalid listing reference.', 'error');
        return;
      }

      const favRef = doc(db, 'users', user.uid, 'favorites', listingId);
      try {
        if (exists) {
          await deleteDoc(favRef);
          setCloudFavoriteIds((prev) => prev.filter((id) => id !== listingId));
          notify('Removed from saved listings.', 'info');
        } else {
          await setDoc(favRef, {
            ownerId: user.uid,
            listingId,
            createdAt: serverTimestamp(),
          });
          setCloudFavoriteIds((prev) => [...prev, listingId]);
          notify('Saved to favorites.', 'success');
        }
      } catch (err) {
        notify(
          logFirestoreError(
            err,
            exists ? OperationType.DELETE : OperationType.CREATE,
            `users/${user.uid}/favorites/${listingId}`
          ),
          'error'
        );
      }
    },
    [user, favoriteListingIds, notify]
  );

  const createListing = useCallback<NuvoraContextValue['createListing']>(
    async (input) => {
      const safeTitle = input.title.trim().slice(0, 140);
      const safeDesc = input.description.trim().slice(0, 1000);
      const safeLocation = input.location.trim().slice(0, 120);
      if (safeTitle.length < 2 || safeDesc.length < 2 || safeLocation.length < 1) {
        notify('Please enter a title, description (2+ characters), and location.', 'error');
        return;
      }
      const safePrice = input.isFree ? 0 : clampFinite(input.priceUsd, 0, 100000, 0);
      const newListing: MarketplaceListing = {
        id: `listing-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sellerId: user?.uid || 'guest-local',
        sellerDisplayName: (profile.displayName || 'Community Member').trim().slice(0, 80) || 'Community Member',
        title: safeTitle,
        description: safeDesc,
        category: (input.category || 'Other').trim().slice(0, 60) || 'Other',
        condition: (input.condition || 'Good').trim().slice(0, 60) || 'Good',
        priceUsd: safePrice,
        isFree: Boolean(input.isFree),
        location: safeLocation,
        status: 'available',
        imageUrl: input.imageUrl && input.imageUrl.length <= 400 ? input.imageUrl : undefined,
        isDemo: !user,
        createdAt: new Date().toISOString(),
      };

      if (!user) {
        setGuestStore((prev) => ({
          ...prev,
          localListings: [newListing, ...prev.localListings],
        }));
        await logActivity({
          actionType: 'listing',
          title: `Listed: ${newListing.title}`,
          material: newListing.category === 'Furniture' ? 'Furniture' : 'Household objects',
          weightKg: 2.0,
          xpEarned: 45,
          verification: 'App-recorded',
        });
        notify('Listing created locally in guest mode.', 'success');
        return;
      }

      const path = 'marketplaceListings';
      try {
        const ref = await addDoc(collection(db, path), {
          sellerId: user.uid,
          sellerDisplayName: newListing.sellerDisplayName,
          title: newListing.title,
          description: newListing.description,
          category: newListing.category,
          condition: newListing.condition,
          priceUsd: newListing.priceUsd,
          isFree: newListing.isFree,
          location: newListing.location,
          status: 'available',
          ...(newListing.imageUrl ? { imageUrl: newListing.imageUrl } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setCloudListings((prev) => [{ ...newListing, id: ref.id, isDemo: false }, ...prev]);
        await logActivity({
          actionType: 'listing',
          title: `Listed: ${newListing.title}`,
          material: newListing.category === 'Furniture' ? 'Furniture' : 'Household objects',
          weightKg: 2.0,
          xpEarned: 45,
          verification: 'App-recorded',
        });
        notify('Marketplace listing published!', 'success');
      } catch (err) {
        notify(logFirestoreError(err, OperationType.CREATE, path), 'error');
      }
    },
    [user, profile.displayName, logActivity, notify]
  );

  const sendInquiry = useCallback(
    async (listing: MarketplaceListing, message: string) => {
      const trimmed = message.trim().slice(0, 600);
      if (!trimmed) return;

      const entry = {
        id: `inq-${Date.now()}`,
        senderName: profile.displayName || 'Visitor',
        message: trimmed,
        createdAt: new Date().toISOString(),
      };

      if (!user || listing.isDemo || !VALID_ID_RE.test(listing.id) || !VALID_ID_RE.test(listing.sellerId)) {
        setInquiries((prev) => ({
          ...prev,
          [listing.id]: [...(prev[listing.id] || []), entry],
        }));
        notify(
          listing.isDemo
            ? 'Demo inquiry recorded locally (no real seller contacted).'
            : 'Inquiry saved in local session.',
          'info'
        );
        return;
      }

      const path = `marketplaceListings/${listing.id}/inquiries`;
      try {
        await addDoc(collection(db, path), {
          listingId: listing.id,
          senderId: user.uid,
          senderName: (profile.displayName || 'Member').trim().slice(0, 80) || 'Member',
          sellerId: listing.sellerId,
          message: trimmed,
          createdAt: serverTimestamp(),
        });
        setInquiries((prev) => ({
          ...prev,
          [listing.id]: [...(prev[listing.id] || []), entry],
        }));
        notify('Inquiry sent safely to the seller.', 'success');
      } catch (err) {
        notify(logFirestoreError(err, OperationType.CREATE, path), 'error');
      }
    },
    [user, profile.displayName, notify]
  );

  const stats = useMemo<UserStatsSummary>(() => {
    const analyzedCount = activities.filter((a) => a.actionType === 'analyze').length;
    const transformedCount = activities.filter((a) => a.actionType === 'transform').length;
    const reusedCount = activities.filter((a) => a.actionType === 'reuse').length;
    const repairedCount = activities.filter((a) => a.actionType === 'repair').length;
    const donatedCount = activities.filter((a) => a.actionType === 'donate').length;
    const recycledCount = activities.filter((a) => a.actionType === 'recycle').length;
    const listingsCount = activities.filter((a) => a.actionType === 'listing').length;
    const wasteDivertedKg = Number(
      activities.reduce((sum, a) => sum + (a.weightKg || 0), 0).toFixed(1)
    );
    const co2eSavedKg = Number(
      activities.reduce((sum, a) => sum + (a.co2eKg || 0), 0).toFixed(1)
    );
    const moneySavedUsd = Number(
      activities.reduce((sum, a) => sum + (a.moneySavedUsd || 0), 0).toFixed(0)
    );
    const xp = activities.reduce((sum, a) => sum + (a.xpEarned || 0), 0);
    const level = Math.max(1, Math.floor(xp / 200) + 1);
    return {
      analyzedCount,
      transformedCount,
      reusedCount,
      repairedCount,
      donatedCount,
      recycledCount,
      listingsCount,
      wasteDivertedKg,
      co2eSavedKg,
      moneySavedUsd,
      xp,
      level,
    };
  }, [activities]);

  const unlockedBadgeIds = useMemo(
    () => REWARD_BADGES.filter((b) => b.check(stats)).map((b) => b.id),
    [stats]
  );

  const clearGuestData = useCallback(() => {
    setGuestStore(DEFAULT_GUEST);
    try {
      window.localStorage.removeItem(GUEST_STORAGE_KEY);
    } catch {
      // Ignore storage access errors cleanly
    }
    notify('Local guest history cleared.', 'info');
  }, [notify]);

  const value: NuvoraContextValue = {
    activeView,
    navigateTo,
    user,
    authReady,
    isGuest: !user,
    signInWithGoogle,
    signOutUser,
    profile,
    updateProfilePrefs,
    aiConfigured,
    currentObject,
    setCurrentObject,
    generatedIdeas,
    setGeneratedIdeas,
    savedObjects,
    saveObjectAnalysis,
    removeSavedObject,
    savedTransformations,
    saveTransformation,
    removeSavedTransformation,
    activities,
    logActivity,
    stats,
    unlockedBadgeIds,
    listings,
    favoriteListingIds,
    toggleFavoriteListing,
    createListing,
    inquiries,
    sendInquiry,
    chatMessages,
    setChatMessages,
    notify,
    clearGuestData,
  };

  return (
    <NuvoraContext.Provider value={value}>
      {children}
      <ToastHost toasts={toasts} onDismiss={dismissToast} />
    </NuvoraContext.Provider>
  );
};
