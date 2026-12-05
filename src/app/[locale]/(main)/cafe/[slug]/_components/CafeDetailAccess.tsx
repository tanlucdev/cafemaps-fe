"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { useQueryClient } from "@tanstack/react-query";
import { ApiError, cafeDetailQuotaKey, getCafeDetail, getCafeDetailMedia, type CafeDetailQuota } from "@/apis/cafes";
import CafePaymentDialog from "@/components/cafe/CafePaymentDialog";
import { useCafeDetailQuota } from "@/components/providers/CafeDetailQuotaProvider";
import { Button, buttonVariants } from "@/components/ui/Button";
import { Link, useRouter } from "@/i18n/navigation";
import { saveAuthReturnUrl } from "@/lib/auth-client";
import type { CafeSignupAction } from "@/lib/cafe-signup-preview";
import type { Cafe } from "@/types/cafe";
import CafeDetailContent from "./CafeDetailContent";
import CafeDetailLoading from "./CafeDetailLoading";

type Props = {
  slug: string;
  preview: ReactNode;
  locale: string;
  aboveReviews?: ReactNode;
  checkout?: boolean;
  signupPreview?: { cafe: Cafe; hasMenu: boolean; action?: CafeSignupAction };
};
type Detail = Awaited<ReturnType<typeof getCafeDetail>>;
type Status = "loading" | "login-required" | "guest-quota-exhausted" | "quota-exhausted" | "cookie" | "failed";
type DetailRequest = { controller: AbortController; promise: Promise<Detail>; consumers: number; abortTimer?: ReturnType<typeof setTimeout> };
const detailRequests = new Map<string, DetailRequest>();
const mediaAbortTimers = new Map<string, ReturnType<typeof setTimeout>>();

export default function CafeDetailAccess(props: Props) {
  const { isAuthPending, quota, scope } = useCafeDetailQuota();
  const router = useRouter();
  const hasPass = quota?.status === "unlimited";
  useEffect(() => {
    if (props.checkout && hasPass) router.replace(`/cafe/${encodeURIComponent(props.slug)}`);
  }, [hasPass, props.checkout, props.slug, router]);

  if (isAuthPending) return <LoadingPreview preview={props.preview} />;
  if (props.checkout && !hasPass) return <PassCheckout key={scope} {...props} />;
  return <SessionDetail key={scope} {...props} />;
}

function LoadingPreview({ preview }: { preview: ReactNode }) {
  return <article className="mx-auto max-w-[960px] space-y-5 px-4 pt-24 pb-24 sm:px-6 lg:px-10">{preview || <CafeDetailLoading />}</article>;
}

function PassCheckout({ slug, preview }: Props) {
  const t = useTranslations("cafe");
  const { user } = useCafeDetailQuota();
  const cafePath = `/cafe/${encodeURIComponent(slug)}`;

  return (
    <article className="mx-auto max-w-[960px] space-y-5 px-4 pt-24 pb-24 sm:px-6 lg:px-10">
      {preview}
      <div className="flex flex-wrap items-center gap-2">
        <CafePaymentDialog cafeSlug={slug} requiresLogin={!user} explicitCheckout />
        <Link href={cafePath} className={buttonVariants({ variant: "outline" })}>
          {t("viewDetail")}
        </Link>
      </div>
    </article>
  );
}

function isFresh(quota: CafeDetailQuota | undefined) {
  if (!quota) return false;
  return Date.parse(quota.status === "unlimited" ? quota.expiresAt : quota.resetAt) > Date.now();
}

function SessionDetail({ slug, preview, locale, aboveReviews, signupPreview }: Props) {
  const t = useTranslations("cafe");
  const queryClient = useQueryClient();
  const { scope, quota, readQuota, recordOpen, user } = useCafeDetailQuota();
  const detailKey = ["cafe-detail", scope, slug, locale];
  const [detail, setDetail] = useState<Detail | undefined>(() => {
    const cached = queryClient.getQueryData<Detail>(detailKey);
    return cached && !cached.recordOpen && Date.parse(cached.expiresAt) > Date.now() ? cached : undefined;
  });
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [mediaAttempt, setMediaAttempt] = useState(0);
  const [mediaFailed, setMediaFailed] = useState(false);

  const retry = useCallback(() => {
    queryClient.removeQueries({ queryKey: ["cafe-detail", scope, slug, locale], exact: true });
    queryClient.removeQueries({ queryKey: ["cafe-detail-media", scope, slug, locale], exact: true });
    setDetail(undefined);
    setStatus("loading");
    setAttempt((value) => value + 1);
  }, [locale, queryClient, scope, slug]);

  const hasDetail = Boolean(detail);
  useEffect(() => {
    if (hasDetail || status !== "loading") return;
    let active = true;
    const key = ["cafe-detail", scope, slug, locale];
    const requestKey = JSON.stringify(key);
    let request = detailRequests.get(requestKey);
    if (request?.abortTimer) clearTimeout(request.abortTimer);
    if (!request) {
      const controller = new AbortController();
      request = { controller, consumers: 0, promise: Promise.resolve(undefined as never) };
      request.promise = queryClient.fetchQuery({ queryKey: key, staleTime: Infinity, retry: false, queryFn: async () => {
        await readQuota();
        if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
        const load = () => getCafeDetail(slug, locale, controller.signal);
        return load().catch(async (error: unknown) => {
          if (controller.signal.aborted || !(error instanceof ApiError) || error.code !== "DETAIL_READ_GRANT_REQUIRED") throw error;
          await readQuota(true);
          if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
          return load();
        });
      }}).finally(() => detailRequests.delete(requestKey));
      detailRequests.set(requestKey, request);
    }
    request.consumers += 1;

    const fetchDetail = async () => {
      const cached = queryClient.getQueryData<Detail>(key);
      if (cached && (cached.recordOpen || Date.parse(cached.expiresAt) <= Date.now())) queryClient.removeQueries({ queryKey: key, exact: true });
      const detail = await request!.promise;
      if (!active) return;

      const quota = queryClient.getQueryData<CafeDetailQuota>([...cafeDetailQuotaKey, scope]);
      if (quota && quota.status === "limited" && isFresh(quota) && quota.openedCafeIds.includes(detail.cafe.id)) {
        detail.recordOpen = false;
        detail.expiresAt = quota.resetAt;
      }
      if (detail.recordOpen) queryClient.removeQueries({ queryKey: key, exact: true });
      else queryClient.setQueryData(key, detail);
      setDetail(detail);
    };

    void fetchDetail().catch((error: unknown) => {
      if (!active) return;
      switch (error instanceof ApiError ? error.code : undefined) {
        case "DETAIL_LOGIN_REQUIRED": setStatus("login-required"); break;
        case "DETAIL_GUEST_QUOTA_EXHAUSTED": setStatus("guest-quota-exhausted"); break;
        case "DETAIL_QUOTA_EXHAUSTED": setStatus("quota-exhausted"); break;
        case "DETAIL_READ_GRANT_REQUIRED": setStatus("cookie"); break;
        default: setStatus("failed");
      }
    });
    return () => {
      active = false;
      const current = detailRequests.get(requestKey);
      if (!current) return;
      current.consumers -= 1;
      if (current.consumers <= 0) current.abortTimer = setTimeout(() => {
        if (current.consumers <= 0) current.controller.abort();
      }, 0);
    };
  }, [attempt, hasDetail, locale, queryClient, readQuota, scope, slug, status]);

  const record = detail?.recordOpen ? detail : undefined;
  const authorizedCafeId = detail && !record ? detail.cafe.id : undefined;
  useEffect(() => {
    if (!authorizedCafeId || process.env.NEXT_PUBLIC_CAFE_DETAIL_SPLIT_MEDIA !== "true") return;
    const mediaKey = ["cafe-detail-media", scope, slug, locale];
    const timerKey = JSON.stringify(mediaKey);
    const timer = mediaAbortTimers.get(timerKey);
    if (timer) { clearTimeout(timer); mediaAbortTimers.delete(timerKey); }
    let active = true;
    void queryClient.fetchQuery({
      queryKey: mediaKey,
      staleTime: Infinity,
      retry: false,
      queryFn: ({ signal }) => getCafeDetailMedia(slug, locale, signal).catch(async (error: unknown) => {
        if (signal.aborted || !(error instanceof ApiError) || error.code !== "DETAIL_READ_GRANT_REQUIRED") throw error;
        await readQuota(true);
        if (signal.aborted) throw new DOMException("Aborted", "AbortError");
        return getCafeDetailMedia(slug, locale, signal);
      }),
    }).then((media) => {
      if (!active || !media) return;
      setDetail((current) => current ? {
        ...current,
        cafe: {
          ...current.cafe,
          images: media.images,
          image_orientations: media.imageOrientations,
          imageSourceUsernames: media.imageSourceUsernames,
          experienceUrls: media.experienceUrls,
          menuImages: media.menuImages,
          menuImage: media.menuImage,
        },
      } : current);
      setMediaFailed(false);
    }).catch(() => { if (active) setMediaFailed(true); });
    return () => {
      active = false;
      mediaAbortTimers.set(timerKey, setTimeout(() => {
        mediaAbortTimers.delete(timerKey);
        void queryClient.cancelQueries({ queryKey: mediaKey, exact: true });
      }, 0));
    };
  }, [authorizedCafeId, locale, mediaAttempt, queryClient, readQuota, scope, slug]);

  useEffect(() => {
    if (!record) return;
    let frame = 0;
    let active = true;
    // Give the browser a paint before starting the quota write.
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        void recordOpen(slug, record.cafe.id).then((result) => {
          if (result.status !== "granted") {
            queryClient.removeQueries({ queryKey: ["cafe-detail", scope, slug, locale] });
            if (active) {
              setDetail(undefined);
              setStatus(result.status);
            }
            return;
          }
          const expiresAt = result.quota.status === "unlimited" ? result.quota.expiresAt
            : result.quota.status === "limited" ? result.quota.resetAt : record.expiresAt;
          const confirmed = { ...record, recordOpen: false, expiresAt };
          queryClient.setQueryData(["cafe-detail", scope, slug, locale], confirmed);
          if (active) setDetail(confirmed);
        }).catch(() => {
          if (active) {
            setDetail(undefined);
            setStatus("failed");
          }
        });
      });
    });
    return () => {
      cancelAnimationFrame(frame);
      active = false;
    };
  }, [record, locale, queryClient, recordOpen, scope, slug]);

  // Recheck a confirmed open when its month or Plus access ends, even if the page stays open.
  const expiresAt = detail && !detail.recordOpen ? detail.expiresAt : undefined;
  useEffect(() => {
    if (!expiresAt) return;
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      const delay = Date.parse(expiresAt) - Date.now();
      if (delay <= 0) retry();
      else timer = setTimeout(check, Math.min(delay, 2_147_483_647));
    };
    check();
    return () => clearTimeout(timer);
  }, [expiresAt, retry]);

  const previousQuota = useRef(quota);
  useEffect(() => {
    const changed = previousQuota.current !== quota;
    previousQuota.current = quota;
    const blocked = status === "login-required" || status === "quota-exhausted" || status === "guest-quota-exhausted";
    if (changed && blocked && (quota?.status === "unlimited" || quota?.status === "measure" ||
      (quota?.status === "limited" && quota.remaining > 0))) retry();
  }, [quota, retry, status]);

  if (detail && !record) return <><CafeDetailContent cafe={process.env.NEXT_PUBLIC_CAFE_DETAIL_SPLIT_MEDIA === "true" && !detail.cafe.images.length && detail.cafe.coverImage ? { ...detail.cafe, images: [detail.cafe.coverImage] } : detail.cafe} locale={locale} aboveReviews={aboveReviews} photosPending={false} signupPreview={signupPreview && { action: signupPreview.action, inviteOnEntry: !user }} />{mediaFailed && <Button type="button" onClick={() => setMediaAttempt((value) => value + 1)}>{t("detailRetry")}</Button>}</>;
  if (status === "loading") return <LoadingPreview preview={preview} />;
  return <Preview slug={slug} preview={preview} aboveReviews={aboveReviews} locale={locale} status={status} retry={retry} />;
}

function Preview({ slug, preview, aboveReviews, status, retry }: Props & {
  status: Exclude<Status, "loading">;
  retry?: () => void;
}) {
  const t = useTranslations("cafe");
  return (
    <article className="mx-auto max-w-[960px] space-y-5 px-4 pt-24 pb-24 sm:px-6 lg:px-10">
      {preview}
      <div role="status">
        {(status === "quota-exhausted" || status === "guest-quota-exhausted") && t(status === "quota-exhausted" ? "detailQuota" : "detailNoticeQuota")}
        {status === "cookie" && t("detailCookie")}
        {status === "failed" && t("detailFailed")}
      </div>
      {status === "login-required" && (
        <Link href="/login" className={buttonVariants()} onClick={saveAuthReturnUrl}>
          {t("detailSignIn")}
        </Link>
      )}
      {(status === "quota-exhausted" || status === "guest-quota-exhausted") && (
        <CafePaymentDialog key={status} cafeSlug={slug} requiresLogin={status === "guest-quota-exhausted"} />
      )}
      {(status === "cookie" || status === "failed") && (
        <Button type="button" onClick={retry}>{t("detailRetry")}</Button>
      )}
      {aboveReviews}
    </article>
  );
}
