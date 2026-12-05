"use client";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useRouter } from "@/i18n/navigation";
import { motion } from "framer-motion";
import { toast } from "sonner";
import type { Cafe } from "@/types/cafe";
import { useTranslations } from "next-intl";
import { AUTH_STORAGE_KEYS } from "@/constants/auth-keys";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import {
  getMyCafeVotes,
  isUnauthorizedError,
  toggleSaveCafe,
  unvoteCafe,
  voteCafe,
} from "@/lib/api";
import { getCurrentAccessToken, saveAuthReturnUrl } from "@/lib/auth-client";
import SaveToFolderModal from "@/components/cafe/SaveToFolderModal";
import CafeDetailActions from "./CafeDetailActions";
import CafeDetailInfo from "./CafeDetailInfo";
import CafeDetailGallery from "./CafeDetailGallery";
import CafeSignupInvite from "./CafeSignupInvite";
import CafeMenuModal from "./CafeMenuModal";
import CafeReviews from "./CafeReviews";
import { NearViewport, SimilarCafes } from "./DeferredDetail";
import { useCafeVisited } from "./useCafeVisited";
import { useTrackCafeView } from "./useTrackCafeView";
import type { CafeSignupAction } from "@/lib/cafe-signup-preview";
import { useFeedbackCafeId } from "@/components/layout/FeedbackCafeContext";
interface CafeDetailContentProps {
  cafe: Cafe;
  locale: string;
  aboveReviews?: ReactNode;
  photosPending: boolean;
  signupPreview?: { locked?: boolean; pending?: boolean; hasMenu?: boolean; action?: CafeSignupAction; onContinue?: () => void; inviteOnEntry?: boolean };
}
export default function CafeDetailContent({ cafe, locale, aboveReviews, photosPending, signupPreview }: CafeDetailContentProps) {
  useFeedbackCafeId(cafe.id);
  const t = useTranslations("cafe");
  const router = useRouter();
  const reduceMotion = usePrefersReducedMotion();
  const resumeAction = signupPreview?.action;
  const locked = Boolean(signupPreview?.locked);
  const [invite, setInvite] = useState<{ action: CafeSignupAction; open: boolean }>();
  const inviteTrigger = useRef<HTMLButtonElement>(null);
  const entryShown = useRef(false);
  useEffect(() => {
    if (!signupPreview?.inviteOnEntry || entryShown.current) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout>;
    const timeout = setTimeout(() => showInvite(), 5000);
    let scheduled = false;
    const showInvite = () => {
      if (!active || scheduled) return;
      scheduled = true;
      clearTimeout(timeout);
      timer = setTimeout(() => {
        if (!active || entryShown.current) return;
        entryShown.current = true;
        setInvite({ action: "entry", open: true });
      }, 600);
    };
    const cover = new window.Image();
    cover.onload = showInvite;
    cover.onerror = showInvite;
    if (cafe.coverImage) cover.src = cafe.coverImage;
    else showInvite();
    return () => {
      active = false;
      clearTimeout(timer);
      clearTimeout(timeout);
      cover.onload = null;
      cover.onerror = null;
    };
  }, [signupPreview?.inviteOnEntry, cafe.coverImage]);
  function openInvite(action: CafeSignupAction, trigger: HTMLButtonElement) {
    entryShown.current = true;
    inviteTrigger.current = trigger;
    setInvite({ action, open: true });
  }
  const [saved, setSaved] = useState(false);
  const [voted, setVoted] = useState(cafe.hasUserVote ?? false);
  const [loadingSave, setLoadingSave] = useState(false);
  const [loadingVote, setLoadingVote] = useState(false);
  const [pickerToken, setPickerToken] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    if (resumeAction === "menu") setMenuOpen(true);
    if (resumeAction !== "save") return;
    let active = true;
    void getCurrentAccessToken().then((token) => {
      if (active && token) setPickerToken(token);
    }).catch(() => undefined);
    return () => { active = false; };
  }, [resumeAction]);
  const viewCount = useTrackCafeView(cafe.id, cafe.viewCount, !locked);
  const menuImages = (cafe.menuImages?.length ? cafe.menuImages : cafe.menuImage ? [cafe.menuImage] : []).filter(Boolean) as string[];
  const mapsUrl =
    cafe.googleMapsUrl ??
    `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      cafe.name + " " + (cafe.address ?? ""),
    )}`;
  const { visited, loadingVisited, handleVisited } = useCafeVisited(cafe.id, locale);
  const saveLabel = saved ? t("saved") : t("saveShort");
  const visitedLabel = visited ? t("visited") : t("markVisited");
  const voteLabel = t("vote");
  const votedLabel = t("voted");
  const directionsLabel = t("directions");
  const heroTransition = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 180, damping: 24, mass: 0.82 };
  useEffect(() => {
    let cancelled = false;
    async function loadVoteState() {
      const token = await getCurrentAccessToken();
      if (!token) return;
      const ids = await getMyCafeVotes(token);
      if (!cancelled && ids.includes(cafe.id)) setVoted(true);
    }
    void loadVoteState().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [cafe.id]);
  async function handleSave(event: MouseEvent<HTMLButtonElement>) {
    if (loadingSave || signupPreview?.pending) return;
    if (locked) return openInvite("save", event.currentTarget);
    const token = await getCurrentAccessToken();
    if (!token) {
      saveAuthReturnUrl();
      router.push("/login");
      return;
    }

    const prev = saved;
    if (!prev) {
      setPickerToken(token);
      return;
    }

    setLoadingSave(true);
    setSaved(false);
    try {
      const result = await toggleSaveCafe(cafe.id, token, prev);
      setSaved(result.saved);
    } catch (error) {
      setSaved(prev);
      if (isUnauthorizedError(error)) {
        saveAuthReturnUrl();
        router.push("/login");
      }
    } finally {
      setLoadingSave(false);
    }
  }

  async function handleSaveToFolder(collectionName: string | null) {
    if (!pickerToken || loadingSave) return;
    setLoadingSave(true);
    try {
      const result = await toggleSaveCafe(cafe.id, pickerToken, false, collectionName);
      setSaved(result.saved);
      setPickerToken(null);
      toast.success(
        result.collectionName
          ? t("savedToFolder", { folder: result.collectionName })
          : t("savedToAll")
      );
    } catch (error) {
      if (isUnauthorizedError(error)) {
        saveAuthReturnUrl();
        router.push("/login");
      }
    } finally {
      setLoadingSave(false);
    }
  }

  async function handleVote() {
    if (loadingVote) return;

    function redirectToLogin() {
      toast.warning(t("loginRequiredToVote"));
      saveAuthReturnUrl();
      setTimeout(() => router.push("/login"), 700);
    }

    const token = await getCurrentAccessToken();
    if (!token) {
      redirectToLogin();
      return;
    }

    setLoadingVote(true);
    const nextVoted = !voted;
    setVoted(nextVoted);
    try {
      await (nextVoted ? voteCafe : unvoteCafe)(cafe.id, token);
      toast.success(t(nextVoted ? "voteSuccess" : "unvoteSuccess"));
    } catch (error) {
      setVoted(!nextVoted);
      if (isUnauthorizedError(error)) redirectToLogin();
    } finally {
      setLoadingVote(false);
    }
  }

  function handleBack() {
    const returnUrl =
      typeof window !== "undefined" ? sessionStorage.getItem(AUTH_STORAGE_KEYS.returnUrl) : null;
    if (returnUrl) {
      sessionStorage.removeItem(AUTH_STORAGE_KEYS.returnUrl);
      router.push(returnUrl);
      return;
    }

    router.back();
  }

  return (
    <article className="cafe-detail-page relative isolate overflow-hidden bg-[var(--background)] pt-16 !pb-[calc(var(--mobile-bottom-nav-height)+env(safe-area-inset-bottom,0px)+1rem)] md:!pb-8">
      <div className="pointer-events-none absolute inset-0 -z-20 bg-[linear-gradient(180deg,var(--background)_0%,#fff8ee_36%,var(--background-secondary)_100%)] dark:bg-[linear-gradient(180deg,var(--background)_0%,#251b13_42%,#1a1714_100%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 opacity-[0.04] mix-blend-multiply [background-image:url('data:image/svg+xml,%3Csvg_viewBox=%220_0_160_160%22_xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter_id=%22n%22%3E%3CfeTurbulence_type=%22fractalNoise%22_baseFrequency=%220.74%22_numOctaves=%223%22_stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect_width=%22100%25%22_height=%22100%25%22_filter=%22url(%23n)%22_opacity=%220.45%22/%3E%3C/svg%3E')] dark:mix-blend-screen" />

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={heroTransition}
        className="mx-auto w-full max-w-2xl min-w-0 px-4 pt-5 pb-3 sm:px-6 lg:max-w-[960px] lg:px-10"
      >
        <CafeDetailActions
          cafe={cafe}
          locale={locale}
          mapsUrl={mapsUrl}
          reducedMotion={reduceMotion}
          onBack={handleBack}
        />
      </motion.div>
      <div className="mx-auto w-full max-w-2xl min-w-0 space-y-5 px-4 pb-4 sm:px-6 lg:max-w-[960px] lg:px-10">
        <CafeDetailGallery
          cafe={cafe}
          photosPending={photosPending}
          signupPreview={locked ? signupPreview : undefined}
          onGalleryOpen={locked ? (trigger) => openInvite("gallery", trigger) : undefined}
          showMenu={locked ? Boolean(signupPreview?.hasMenu) : menuImages.length > 0}
          onMenuOpen={(trigger) => locked ? openInvite("menu", trigger) : setMenuOpen(true)}
        />
        <CafeDetailInfo
          cafe={{ ...cafe, viewCount }}
          locale={locale}
            saved={saved}
            loadingSave={loadingSave || Boolean(signupPreview?.pending)}
            visited={visited}
            loadingVisited={loadingVisited}
            voted={voted}
            loadingVote={loadingVote}
            mapsUrl={mapsUrl}
            saveLabel={saveLabel}
            visitedLabel={visitedLabel}
            voteLabel={voteLabel}
            votedLabel={votedLabel}
            directionsLabel={directionsLabel}
            onSave={handleSave}
            onVisited={handleVisited}
            onVote={handleVote}
          />
        {aboveReviews}
        {!locked && <NearViewport><SimilarCafes slug={cafe.slug} locale={locale} /></NearViewport>}
        {!locked && <NearViewport><CafeReviews cafeId={cafe.id} locale={locale} /></NearViewport>}
      </div>
      {!photosPending && menuImages.length > 0 && (
        <CafeMenuModal
          open={menuOpen}
          focusOnOpen={resumeAction === "menu"}
          onClose={() => setMenuOpen(false)}
          cafeName={cafe.name}
          menuImages={menuImages}
        />
      )}
      {invite && <CafeSignupInvite {...invite} onContinue={signupPreview?.onContinue} slug={cafe.slug} onClose={() => setInvite({ ...invite, open: false })} trigger={inviteTrigger} />}
      <SaveToFolderModal
        open={Boolean(pickerToken)}
        focusOnOpen={resumeAction === "save"}
        token={pickerToken}
        saving={loadingSave}
        onClose={() => setPickerToken(null)}
        onSelect={handleSaveToFolder}
      />
    </article>
  );
}
