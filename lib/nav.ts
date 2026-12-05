import {
  ActivityIcon,
  FlaskConicalIcon,
  LayoutDashboardIcon,
  LightbulbIcon,
  ScaleIcon,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  title: string
  path: string // page path under /[product]; "" is the overview
  icon: LucideIcon
}

export const navItems: NavItem[] = [
  { title: "Overview", path: "", icon: LayoutDashboardIcon },
  { title: "Tests", path: "/tests", icon: FlaskConicalIcon },
  { title: "Matchups", path: "/matchups", icon: ScaleIcon },
  { title: "Suggestions", path: "/suggestions", icon: LightbulbIcon },
  { title: "AI traffic", path: "/traffic", icon: ActivityIcon },
]

// Pages that show one test round and so use the header's test picker.
export const testPickerPaths = ["", "/tests"]

/** "/fic_example_auth/tests?test=2026-11-09". No test means the latest. */
export function productPath(
  productId: string,
  path = "",
  test?: string | null
): string {
  return `/${productId}${path}${test ? `?test=${test}` : ""}`
}

/** The page path under the product, e.g. "/tests", or null outside it. */
export function pagePathOf(pathname: string, productId: string): string | null {
  const base = `/${productId}`
  if (pathname === base) return ""
  return pathname.startsWith(`${base}/`) ? pathname.slice(base.length) : null
}

// The overview only matches itself; other items also match their sub-pages.
export function isNavItemActive(
  pathname: string,
  productId: string,
  path: string
): boolean {
  const page = pagePathOf(pathname, productId)
  if (page === null) return false
  if (path === "") return page === ""
  return page === path || page.startsWith(`${path}/`)
}

/** The product id from route params (useParams() in client components). */
export function productIdOf(params: Record<string, string | string[] | undefined>): string {
  const product = params.product
  return Array.isArray(product) ? product[0] : (product ?? "")
}

/** A `?test=` value if it names one of the test dates, else null (latest). */
export function parseTestParam(
  value: string | string[] | undefined,
  testDates: readonly string[]
): string | null {
  const test = Array.isArray(value) ? value[0] : value
  return test && testDates.includes(test) ? test : null
}
