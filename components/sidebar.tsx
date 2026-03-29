"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import {
    Tooltip, TooltipContent,
    TooltipProvider, TooltipTrigger,
} from "@/components/ui/tooltip"
import {
    LayoutDashboard, ClipboardList, BookOpen,
    Users, BarChart3, ChevronLeft, ChevronRight,
    UserCheck2Icon, Shield,
} from "lucide-react"
import Image from "next/image"
import { useSession } from "@/hooks/use-session"

// ── Types ─────────────────────────────────────────────────────────────────────

interface NavItem {
    label: string
    href: string
    icon: React.ElementType
    badge?: string | number
}

// ── Nav menus ─────────────────────────────────────────────────────────────────

const ADMIN_NAV: NavItem[] = [
    { label: "Bosh sahifa", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Guruhlar", href: "/dashboard/admin/groups", icon: ClipboardList },
    { label: "Savollar banki", href: "/dashboard/admin/questions", icon: BookOpen },
    { label: "Ishtirokchilar", href: "/dashboard/admin/participants", icon: Users },
    { label: "Test biriktirish", href: "/dashboard/admin/test-assignments", icon: BarChart3 },
    { label: "Adminlar", href: "/dashboard/admin/admins", icon: UserCheck2Icon },
]

const USER_NAV: NavItem[] = [
    { label: "Bosh sahifa", href: "/dashboard/user", icon: LayoutDashboard },
    { label: "Testlar", href: "/dashboard/user/test-assessment", icon: ClipboardList },
]

// ── Active helper ─────────────────────────────────────────────────────────────

function isNavActive(href: string, pathname: string, navItems: NavItem[]): boolean {
    if (pathname === href) return true
    if (pathname.startsWith(href + "/")) {
        const moreSpecific = navItems.some(
            (n) => n.href !== href &&
                n.href.length > href.length &&
                (pathname === n.href || pathname.startsWith(n.href + "/"))
        )
        return !moreSpecific
    }
    return false
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

export function DashboardSidebar() {
    const [collapsed, setCollapsed] = useState(false)
    const pathname = usePathname()
    const { user, loading } = useSession()

    const isAdmin = user && ["superadmin", "admin", "moderator"].includes(user.role)
    const navItems = isAdmin ? ADMIN_NAV : USER_NAV
    const menuLabel = isAdmin ? "Admin panel" : "Menyu"

    return (
        <TooltipProvider delayDuration={0}>
            <aside className={cn(
                "relative flex h-screen flex-col border-r bg-card transition-all duration-300 ease-in-out",
                collapsed ? "w-[68px]" : "w-[240px]"
            )}>
                {/* ── Logo ── */}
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

                {/* ── Nav ── */}
                <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden p-2">
                    <div className="flex flex-col gap-0.5">
                        {/* Skeleton loading */}
                        {loading ? (
                            Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className={cn(
                                    "flex items-center gap-2.5 rounded-lg px-3 h-9",
                                    collapsed && "justify-center px-0"
                                )}>
                                    <Skeleton className="h-[18px] w-[18px] rounded shrink-0" />
                                    {!collapsed && <Skeleton className="h-4 flex-1" />}
                                </div>
                            ))
                        ) : (
                            <>
                                {!collapsed && (
                                    <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                        {menuLabel}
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
                            </>
                        )}
                    </div>
                </nav>

                {/* ── Role indicator (pastda) ── */}
                {!loading && user && !collapsed && (
                    <div className="border-t px-4 py-3 flex items-center gap-2">
                        <Shield className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="text-[11px] text-muted-foreground truncate">
                            {user.role === "superadmin" ? "Super Admin"
                                : user.role === "admin" ? "Admin"
                                    : user.role === "moderator" ? "Moderator"
                                        : "Ishtirokchi"}
                        </span>
                    </div>
                )}

                {/* ── Collapse toggle ── */}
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

function NavLink({
    item, collapsed, active,
}: {
    item: NavItem; collapsed: boolean; active: boolean
}) {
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
                            <Badge variant="secondary" className="h-4 px-1 text-[10px]">
                                {item.badge}
                            </Badge>
                        )}
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        )
    }

    return content
}