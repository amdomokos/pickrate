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
  href: string
  icon: LucideIcon
}

export const navItems: NavItem[] = [
  { title: "Overview", href: "/", icon: LayoutDashboardIcon },
  { title: "Tests", href: "/tests", icon: FlaskConicalIcon },
  { title: "Matchups", href: "/matchups", icon: ScaleIcon },
  { title: "Suggestions", href: "/suggestions", icon: LightbulbIcon },
  { title: "AI traffic", href: "/traffic", icon: ActivityIcon },
]

// "/" only matches itself; other items also match their sub-pages.
export function isNavItemActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}
