"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import {
    LayoutDashboard,
    ClipboardList,
    BookOpen,
    Users,
    BarChart3,
    Award,
    Settings,
    ChevronLeft,
    ChevronRight,
    FileText,
    Bell,
} from "lucide-react"
import Image from "next/image"

// ── Types ─────────────────────────────────────────────────────────────────────

interface NavItem {
    label: string
    href: string
    icon: React.ElementType
    badge?: string | number
}

// ── Nav items ─────────────────────────────────────────────────────────────────

const mainNav: NavItem[] = [
    { label: "Bosh sahifa", href: "/dashboard/user", icon: LayoutDashboard },
    { label: "Guruhlar", href: "/dashboard/user/groups", icon: ClipboardList, badge: 3 },
    { label: "Savollar banki", href: "/dashboard/user/questions", icon: BookOpen },
    { label: "Ishtirokchilar", href: "/dashboard/user/participants", icon: Users },
    { label: "Natijalar", href: "/dashboard/results", icon: BarChart3 },
    { label: "Sertifikatlar", href: "/dashboard/certificates", icon: Award },
    { label: "Hisobotlar", href: "/dashboard/reports", icon: FileText },
]

const bottomNav: NavItem[] = [
    { label: "Bildirishnomalar", href: "/dashboard/notifications", icon: Bell, badge: 5 },
    { label: "Sozlamalar", href: "/dashboard/settings", icon: Settings },
]

const allNav = [...mainNav, ...bottomNav]

function isNavActive(href: string, pathname: string): boolean {
    // 1) Exact match — har doim aktiv
    if (pathname === href) return true

    // 2) Bu item — pathname ning "ota" yo'li
    if (pathname.startsWith(href + "/")) {
        // Boshqa biror nav item bu pathname'ga aniqroq (uzunroq) mos keladimi?
        const hasMoreSpecific = allNav.some((n) => {
            if (n.href === href) return false          // o'zini solishtirishdan saqla
            if (n.href.length <= href.length) return false // qisqaroq bo'lsa e'tiborsiz qoldur
            // Exact match YOKI startsWith — ikkalasini ham tekshir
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

    return (
        <TooltipProvider delayDuration={0}>
            <aside
                className={cn(
                    "relative flex h-screen flex-col border-r bg-card transition-all duration-300 ease-in-out",
                    collapsed ? "w-[68px]" : "w-[240px]"
                )}
            >
                {/* ── Logo ── */}
                <div
                    className={cn(
                        "flex h-16 items-center border-b px-4 shrink-0",
                        collapsed ? "justify-center" : "gap-3"
                    )}
                >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center">
                        <Image src="/logo.svg" width={100} height={100} alt="logo" />
                    </div>
                    {!collapsed && (
                        <div className="min-w-0">
                            <p className="truncate text-sm font-semibold leading-tight">
                                Davlat siyosati
                            </p>
                            <p className="truncate text-[11px] text-muted-foreground leading-tight">
                                va boshqaruvi akademiyasi
                            </p>
                        </div>
                    )}
                </div>

                {/* ── Main nav ── */}
                <nav className="flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden p-2">
                    <div className="flex flex-col gap-0.5">
                        {!collapsed && (
                            <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                Menyu
                            </p>
                        )}
                        {mainNav.map((item) => (
                            <NavLink
                                key={item.href}
                                item={item}
                                collapsed={collapsed}
                                active={isNavActive(item.href, pathname)}
                            />
                        ))}
                    </div>

                    <div className="mt-auto flex flex-col gap-0.5">
                        <Separator className="my-2" />
                        {!collapsed && (
                            <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                                Tizim
                            </p>
                        )}
                        {bottomNav.map((item) => (
                            <NavLink
                                key={item.href}
                                item={item}
                                collapsed={collapsed}
                                active={isNavActive(item.href, pathname)}
                            />
                        ))}
                    </div>
                </nav>

                {/* ── Collapse toggle ── */}
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCollapsed(!collapsed)}
                    className="absolute -right-3 top-[72px] h-6 w-6 rounded-full border bg-background shadow-sm z-10"
                >
                    {collapsed ? (
                        <ChevronRight className="h-3 w-3" />
                    ) : (
                        <ChevronLeft className="h-3 w-3" />
                    )}
                </Button>
            </aside>
        </TooltipProvider>
    )
}

// ── NavLink ───────────────────────────────────────────────────────────────────

function NavLink({
    item,
    collapsed,
    active,
}: {
    item: NavItem
    collapsed: boolean
    active: boolean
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
                                active &&
                                "bg-primary-foreground/20 text-primary-foreground border-transparent"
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