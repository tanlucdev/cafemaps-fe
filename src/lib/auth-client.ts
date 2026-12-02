"use client"

import { AUTH_COOKIE_KEYS, AUTH_STORAGE_KEYS } from "@/constants/auth-keys"
import { getMeApi, logoutApi } from "@/api/auth/api"

export interface AuthUser {
  id: string
  email: string
  displayName: string | null
  detailPassExpiresAt?: string | null
  avatarUrl?: string | null
  role: string
}

let meRequest: { key: string; promise: Promise<AuthUser | null> } | null = null
let sessionRevision = 0
let failedSession: string | null = null

function authSessionKey() {
  return JSON.stringify([sessionRevision, localStorage.getItem(AUTH_STORAGE_KEYS.accessToken), getAuthUser()?.id])
}

export function dispatchAuthChange() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new Event("cafe-auth-change"))
}

export function setAccessToken(token: string) {
  if (typeof window === "undefined") return
  sessionRevision++
  failedSession = null
  localStorage.setItem(AUTH_STORAGE_KEYS.accessToken, token)
}

export function clearAccessToken() {
  if (typeof window === "undefined") return
  localStorage.removeItem(AUTH_STORAGE_KEYS.accessToken)
}

export function setAuthUser(user: AuthUser) {
  if (typeof window === "undefined") return
  failedSession = null
  localStorage.setItem(AUTH_STORAGE_KEYS.user, JSON.stringify(user))
  dispatchAuthChange()
}

export function getAuthUser(): AuthUser | null {
  if (typeof window === "undefined") return null
  const raw = localStorage.getItem(AUTH_STORAGE_KEYS.user)
  if (!raw) return null
  try { return JSON.parse(raw) as AuthUser } catch { return null }
}

export function clearAuthUser() {
  if (typeof window === "undefined") return
  localStorage.removeItem(AUTH_STORAGE_KEYS.user)
}

export async function refreshAuthUser(): Promise<AuthUser | null> {
  if (typeof window === "undefined") return null
  const key = authSessionKey()
  if (failedSession === key) return null
  if (meRequest?.key === key) return meRequest.promise

  const promise = getMeApi()
    .then((user) => {
      if (authSessionKey() !== key) return getAuthUser()
      if (user) {
        setAuthUser(user)
        return user
      }
      clearAuthUser()
      failedSession = authSessionKey()
      dispatchAuthChange()
      return null
    })
    .catch((error) => {
      if (authSessionKey() !== key) return getAuthUser()
      const status = error instanceof Error ? (error as Error & { status?: number }).status : undefined
      if (!status || ![401, 403].includes(status)) throw error
      clearAccessToken()
      clearAuthUser()
      failedSession = authSessionKey()
      dispatchAuthChange()
      return null
    })
    .finally(() => {
      if (meRequest?.promise === promise) meRequest = null
    })

  meRequest = { key, promise }
  return promise
}

export async function logout() {
  sessionRevision++
  try {
    await logoutApi()
  } catch {}
  sessionRevision++
  clearAccessToken()
  clearAuthUser()
  failedSession = authSessionKey()
  dispatchAuthChange()
}

export async function getCurrentAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null
  const token = localStorage.getItem(AUTH_STORAGE_KEYS.accessToken)
  if (token) return token
  try {
    return (await refreshAuthUser()) ? AUTH_COOKIE_KEYS.accessToken : null
  } catch {
    return null
  }
}

export function saveAuthReturnUrl() {
  if (typeof window === "undefined") return
  sessionStorage.setItem(AUTH_STORAGE_KEYS.returnUrl, window.location.href)
}

export function savePlusCheckoutAfterAuth(slug: string, returnUrl: string) {
  sessionStorage.setItem(AUTH_STORAGE_KEYS.plusCheckout, slug)
  sessionStorage.setItem(AUTH_STORAGE_KEYS.returnUrl, returnUrl)
}

function toSameOriginPath(value: string | null | undefined, fallback: string) {
  if (typeof window === "undefined") return fallback
  if (!value) return fallback

  try {
    const url = new URL(value, window.location.origin)
    if (url.origin !== window.location.origin) return fallback
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return fallback
  }
}

export function getAuthReturnUrl(fallback: string, explicitReturnUrl?: string | null) {
  if (typeof window === "undefined") return fallback

  const returnUrl = explicitReturnUrl ?? sessionStorage.getItem(AUTH_STORAGE_KEYS.returnUrl)
  if (!returnUrl) return fallback

  sessionStorage.removeItem(AUTH_STORAGE_KEYS.returnUrl)
  return toSameOriginPath(returnUrl, fallback)
}

export function redirectAfterAuth(returnUrl: string) {
  if (typeof window === "undefined") return
  window.location.replace(toSameOriginPath(returnUrl, "/"))
}
