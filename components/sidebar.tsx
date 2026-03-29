"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
    Tooltip, TooltipContent,
    TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip"
import {
    LayoutDashboard, ClipboardList, BookOpen,
    Users, BarChart3, ChevronLeft, ChevronRight,
} from "lucide-react"
import Image from "next/image"

// ── Role — hozircha shu yerda, keyinroq auth context dan olish mumkin ──────────
// "admin" | "user"
const CURRENT_ROLE: "admin" | "user" = "user"

// ── Types ─────────────────────────────────────────────────────────────────────

interface NavItem {
    label: string
    href: string
    icon: React.ElementType
    badge?: string | number
}

// ── Nav items ─────────────────────────────────────────────────────────────────

const adminNav: NavItem[] = [
    { label: "Bosh sahifa", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Guruhlar", href: "/dashboard/admin/groups", icon: ClipboardList },
    { label: "Savollar banki", href: "/dashboard/admin/questions", icon: BookOpen },
    { label: "Ishtirokchilar", href: "/dashboard/admin/participants", icon: Users },
    { label: "Test biriktirish", href: "/dashboard/admin/test-assignments", icon: BarChart3 },
]

const userNav: NavItem[] = [
    { label: "Bosh sahifa", href: "/dashboard/user", icon: LayoutDashboard },
    { label: "Testlar", href: "/dashboard/user/groups", icon: ClipboardList },
]

function isNavActive(href: string, pathname: string, navItems: NavItem[]): boolean {
    if (pathname === href) return true

    if (pathname.startsWith(href + "/")) {
        const hasMoreSpecific = navItems.some((n) => {
            if (n.href === href) return false
            if (n.href.length <= href.length) return false
            return pathname === n.href || pathname.startsWith(n.href + "/")
        })
        return !hasMoreSpecific
    }

    return false
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

export function DashboardSidebar() {
    const [collapsed, setCollapsed] = useState(false)
    const pathname = usePathname()

    const navItems = CURRENT_ROLE === "admin" ? adminNav : userNav
    const roleLabel = CURRENT_ROLE === "admin" ? "Admin panel" : "Foydalanuvchi"

    return (
        <TooltipProvider delayDuration={0}>
            <aside className={cn(
                "relative flex h-screen flex-col border-r bg-card transition-all duration-300 ease-in-out",
                collapsed ? "w-[68px]" : "w-[240px]"
            )}>
                {/* Logo */}
                <div className={cn(
                    "flex h-16 items-center border-b px-4 shrink-0",
                    collapsed ? "justify-center" : "gap-3"
                )}>
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center">
                        <Image src="/logo.svg" width={100} height={100} alt="logo" />
                    </div>
                    {!collapsed && (
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold leading-tight">Davlat siyosati</p>
                            <p className="truncate text-[11px] text-muted-foreground leading-tight">
                                va boshqaruvi akademiyasi
                            </p>
                        </div>
                    )}
                </div>

                {/* Nav */}
                <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden p-2">
                    <div className="flex flex-col gap-0.5">
                        {!collapsed && (
                            <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                {roleLabel}
                            </p>
                        )}
                        {navItems.map((item) => (
                            <NavLink
                                key={item.href}
                                item={item}
                                collapsed={collapsed}
                                active={isNavActive(item.href, pathname, navItems)}
                            />
                        ))}
                    </div>
                </nav>

                {/* Collapse toggle */}
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCollapsed(!collapsed)}
                    className="absolute -right-3 top-[72px] h-6 w-6 rounded-full border bg-background shadow-sm z-10"
                >
                    {collapsed
                        ? <ChevronRight className="h-3 w-3" />
                        : <ChevronLeft className="h-3 w-3" />
                    }
                </Button>
            </aside>
        </TooltipProvider>
    )
}

// ── NavLink ───────────────────────────────────────────────────────────────────

function NavLink({ item, collapsed, active }: { item: NavItem; collapsed: boolean; active: boolean }) {
    const Icon = item.icon

    const content = (
        <Link
            href={item.href}
            className={cn(
                "group flex h-9 items-center gap-2.5 rounded-lg px-3 text-sm font-medium transition-all",
                "hover:bg-accent hover:text-accent-foreground",
                active
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 hover:text-primary-foreground"
                    : "text-muted-foreground",
                collapsed && "w-9 justify-center px-0"
            )}
        >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {!collapsed && (
                <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge !== undefined && (
                        <Badge
                            variant={active ? "secondary" : "outline"}
                            className={cn(
                                "h-5 min-w-5 px-1.5 text-[10px] font-semibold",
                                active && "bg-primary-foreground/20 text-primary-foreground border-transparent"
                            )}
                        >
                            {item.badge}
                        </Badge>
                    )}
                </>
            )}
        </Link>
    )

    if (collapsed) {
        return (
            <TooltipProvider delayDuration={0}>
                <Tooltip>
                    <TooltipTrigger asChild>{content}</TooltipTrigger>
                    <TooltipContent side="right" className="flex items-center gap-2">
                        {item.label}
                        {item.badge !== undefined && (
                            <Badge variant="secondary" className="h-4 px-1 text-[10px]">{item.badge}</Badge>
                        )}
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        )
    }

    return content
}