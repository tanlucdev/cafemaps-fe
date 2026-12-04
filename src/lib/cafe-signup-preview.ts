export const cafeSignupPreviewEnabled =
  process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_CAFE_SIGNUP_PREVIEW === "1";

export const cafeSignupPreviewSlug =
  process.env.NEXT_PUBLIC_CAFE_SIGNUP_PREVIEW_SLUG ?? "hem-nang-demo";

export const cafeSignupPreviewHasMenu = process.env.NEXT_PUBLIC_CAFE_SIGNUP_PREVIEW_HAS_MENU === "1";

export const cafeSignupActions = ["entry", "gallery", "menu", "save"] as const;
export type CafeSignupAction = (typeof cafeSignupActions)[number];

export function getCafeSignupAction(value: unknown): CafeSignupAction | undefined {
  return cafeSignupActions.find((action) => action === value);
}

export function getCafeSignupReturnUrl(value: unknown) {
  if (!cafeSignupPreviewEnabled || typeof value !== "string") return undefined;
  return /^\/(?:vi|en)\/cafe\/[^/?#]+\?signupAction=(?:entry|gallery|menu|save)$/.test(value)
    ? value
    : undefined;
}
