"use client"

import { Suspense } from "react"
import Link from "next/link"
import { useParams, usePathname, useSearchParams } from "next/navigation"
import { CrosshairIcon } from "lucide-react"

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { isNavItemActive, navItems, productIdOf, productPath } from "@/lib/nav"

function NavMenu({ productId, test }: { productId: string; test: string | null }) {
  const pathname = usePathname()

  return (
    <SidebarMenu className="gap-1">
      {navItems.map((item) => (
        <SidebarMenuItem key={item.path}>
          <SidebarMenuButton
            isActive={isNavItemActive(pathname, productId, item.path)}
            tooltip={item.title}
            render={<Link href={productPath(productId, item.path, test)} />}
          >
            <item.icon />
            <span>{item.title}</span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  )
}

// Links keep the selected test, which is only known once the URL is read.
function NavMenuWithTest({ productId }: { productId: string }) {
  const test = useSearchParams().get("test")
  return <NavMenu productId={productId} test={test} />
}

function SidebarLogo({ href }: { href: string }) {
  return (
    <SidebarHeader>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton size="lg" render={<Link href={href} />}>
            <span className="flex aspect-square size-8 items-center justify-center rounded-lg bg-sidebar-primary text-sidebar-primary-foreground">
              <CrosshairIcon />
            </span>
            <span className="font-heading text-base font-semibold">
              Pickrate
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>
  )
}

function ProductSidebar() {
  const productId = productIdOf(useParams())

  return (
    <>
      <SidebarLogo href={productPath(productId)} />
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <Suspense fallback={<NavMenu productId={productId} test={null} />}>
              <NavMenuWithTest productId={productId} />
            </Suspense>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </>
  )
}

export function AppSidebar() {
  return (
    <Sidebar collapsible="icon">
      {/* The product is unknown only in the generic /[product] shell, which 404s. */}
      <Suspense fallback={<SidebarLogo href="/" />}>
        <ProductSidebar />
      </Suspense>
      <SidebarRail />
    </Sidebar>
  )
}
