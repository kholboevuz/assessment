"use client"

import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Breadcrumb, BreadcrumbItem, BreadcrumbLink,
    BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
    ChevronDown, LogOut, Shield, ShieldCheck, ShieldAlert,
} from "lucide-react"
import React from "react"
import { useSession } from "@/hooks/use-session"
import { cn } from "@/lib/utils"

// ── Route labels ──────────────────────────────────────────────────────────────

const ROUTE_LABELS: Record<string, string> = {
    dashboard: "Bosh sahifa",
    admin: "Admin",
    user: "Foydalanuvchi",
    groups: "Guruhlar",
    questions: "Savollar banki",
    participants: "Ishtirokchilar",
    results: "Natijalar",
    certificates: "Sertifikatlar",
    reports: "Hisobotlar",
    notifications: "Bildirishnomalar",
    settings: "Sozlamalar",
    admins: "Adminlar",
    "test-assignments": "Test biriktirish",
}

function useBreadcrumbs() {
    const pathname = usePathname()
    const segments = pathname.split("/").filter(Boolean)
    return segments.map((seg, i) => ({
        label: ROUTE_LABELS[seg] ?? seg,
        href: "/" + segments.slice(0, i + 1).join("/"),
        isLast: i === segments.length - 1,
    }))
}

// ── Role config ───────────────────────────────────────────────────────────────

type Role = "superadmin" | "admin" | "moderator" | "participant"

const ROLE_CFG: Record<Role, { label: string; Icon: React.ElementType; color: string }> = {
    superadmin: { label: "Super Admin", Icon: ShieldAlert, color: "text-red-600" },
    admin: { label: "Admin", Icon: ShieldCheck, color: "text-blue-600" },
    moderator: { label: "Moderator", Icon: Shield, color: "text-emerald-600" },
    participant: { label: "Ishtirokchi", Icon: Shield, color: "text-muted-foreground" },
}

function getInitials(name: string) {
    const p = name.trim().split(/\s+/)
    return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase() || "?"
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DashboardHeader() {
    const breadcrumbs = useBreadcrumbs()
    const { user, logout } = useSession()

    const role = (user?.role ?? "participant") as Role
    const cfg = ROLE_CFG[role] ?? ROLE_CFG.participant
    const { Icon: RoleIcon } = cfg
    const ini = user ? getInitials(user.name) : "?"

    return (
        <header className="flex h-16 shrink-0 items-center gap-4 border-b bg-card px-6">
            {/* ── Breadcrumb ── */}
            <Breadcrumb className="flex-1 min-w-0">
                <BreadcrumbList>
                    {breadcrumbs.map((crumb, i) => (
                        <React.Fragment key={crumb.href}>
                            {i > 0 && <BreadcrumbSeparator />}
                            <BreadcrumbItem>
                                {crumb.isLast ? (
                                    <BreadcrumbPage className="font-semibold text-foreground">
                                        {crumb.label}
                                    </BreadcrumbPage>
                                ) : (
                                    <BreadcrumbLink
                                        href={crumb.href}
                                        className="text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        {crumb.label}
                                    </BreadcrumbLink>
                                )}
                            </BreadcrumbItem>
                        </React.Fragment>
                    ))}
                </BreadcrumbList>
            </Breadcrumb>

            <Separator orientation="vertical" className="h-6" />

            {/* ── User dropdown ── */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 gap-2 pl-2 pr-2.5 shrink-0">
                        {/* Avatar */}
                        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                            {ini}
                        </div>
                        {/* Name + role */}
                        <div className="hidden sm:flex flex-col items-start min-w-0">
                            <span className="text-sm font-medium leading-none truncate max-w-[130px]">
                                {user?.name ?? "..."}
                            </span>
                            <span className={cn(
                                "flex items-center gap-0.5 text-[10px] leading-none mt-0.5",
                                cfg.color
                            )}>
                                <RoleIcon className="h-2.5 w-2.5" />
                                {cfg.label}
                            </span>
                        </div>
                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end" className="w-52">
                    {/* User info */}
                    <DropdownMenuLabel className="pb-2.5">
                        <p className="font-semibold text-sm truncate">{user?.name ?? "—"}</p>
                        <p className="text-[11px] font-mono text-muted-foreground mt-0.5 tracking-wide truncate">
                            {user?.pinfl ?? ""}
                        </p>
                        <div className={cn(
                            "flex items-center gap-1 mt-1.5 text-[11px] font-medium",
                            cfg.color
                        )}>
                            <RoleIcon className="h-3 w-3 shrink-0" />
                            {cfg.label}
                        </div>
                    </DropdownMenuLabel>

                    <DropdownMenuSeparator />

                    {/* Logout only */}
                    <DropdownMenuItem
                        className="gap-2 cursor-pointer text-destructive focus:text-destructive focus:bg-destructive/10"
                        onClick={logout}
                    >
                        <LogOut className="h-4 w-4" />
                        Tizimdan chiqish
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </header>
    )
}