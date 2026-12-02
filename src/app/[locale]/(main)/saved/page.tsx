import type { Metadata } from "next"
import { cookies } from "next/headers"
import { Suspense } from "react"
import { getTranslations } from "next-intl/server"
import { AUTH_COOKIE_KEYS } from "@/constants/auth-keys"
import { getSavedCafeEntries, getSavedCollections } from "@/lib/api"
import { createLocalizedMetadata } from "@/lib/metadata"
import SavedCafesClient from "./_components/SavedCafesClient"
import SavedLoading from "./loading"

interface PageProps {
  params: Promise<{ locale: string }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  const t = await getTranslations({ locale, namespace: "saved" })
  return createLocalizedMetadata({
    locale,
    pathname: "/saved",
    title: t("title"),
    description: t("heroSubtitle"),
  })
}

export default function SavedPage(props: PageProps) {
  return (
    <Suspense fallback={<SavedLoading />}>
      <SavedData {...props} />
    </Suspense>
  )
}

async function SavedData({ params }: PageProps) {
  const { locale } = await params
  const cookieStore = await cookies()
  const token = cookieStore.get(AUTH_COOKIE_KEYS.accessToken)?.value ?? null
  const initialIsLoggedIn = Boolean(token)
  const [initialEntries, initialFolders] = token
    ? await Promise.all([getSavedCafeEntries(token, locale), getSavedCollections(token)])
    : [[], []]

  return (
    <SavedCafesClient
      locale={locale}
      initialIsLoggedIn={initialIsLoggedIn}
      initialEntries={initialEntries}
      initialFolders={initialFolders}
    />
  )
}
