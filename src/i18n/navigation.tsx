import type { ComponentProps } from "react"
import { createNavigation } from "next-intl/navigation"
import NavigationFeedback from "@/components/layout/NavigationFeedback"
import { routing } from "./routing"

const { Link: IntlLink, redirect, usePathname, useRouter } =
  createNavigation(routing)

export { redirect, usePathname, useRouter }

export function Link({ children, feedback = true, ...props }: ComponentProps<typeof IntlLink> & {
  feedback?: boolean
}) {
  return (
    <IntlLink {...props}>
      {children}
      {feedback && <NavigationFeedback />}
    </IntlLink>
  )
}
