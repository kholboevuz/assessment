/* eslint-disable react/no-unescaped-entities */
"use client"

import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import {
    Bell,
    Search,
    ChevronDown,
    LogOut,
    User,
    Settings,
    Moon,
    Sun,
} from "lucide-react"
import { useTheme } from "next-themes"
import React from "react"

// ── Route → breadcrumb map ───────────────────────────────────────────────────

const routeLabels: Record<string, string> = {
    dashboard: "Bosh sahifa",
    assessments: "Testlar",
    questions: "Savollar banki",
    participants: "Ishtirokchilar",
    results: "Natijalar",
    certificates: "Sertifikatlar",
    reports: "Hisobotlar",
    notifications: "Bildirishnomalar",
    settings: "Sozlamalar",
}

function useBreadcrumbs() {
    const pathname = usePathname()
    const segments = pathname.split("/").filter(Boolean)

    return segments.map((seg, i) => ({
        label: routeLabels[seg] ?? seg,
        href: "/" + segments.slice(0, i + 1).join("/"),
        isLast: i === segments.length - 1,
    }))
}

// ── Component ─────────────────────────────────────────────────────────────────

export function DashboardHeader() {
    const breadcrumbs = useBreadcrumbs()

    return (
        <header className="flex h-16 shrink-0 items-center gap-4 border-b bg-card px-6">
            {/* ── Breadcrumb ── */}
            <Breadcrumb className="flex-1">
                <BreadcrumbList>
                    {breadcrumbs.map((crumb, index) => (
                        <React.Fragment key={crumb.href}>
                            {index > 0 && <BreadcrumbSeparator />}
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

            {/* ── Search ── */}
            <div className="relative hidden sm:block">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                    placeholder="Qidirish..."
                    className="h-8 w-[200px] pl-8 text-sm bg-background focus-visible:w-[280px] transition-all duration-200"
                />
            </div>

            <Separator orientation="vertical" className="h-6" />

            {/* ── Notifications ── */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative h-8 w-8 shrink-0">
                        <Bell className="h-4 w-4" />
                        <Badge className="absolute -right-0.5 -top-0.5 h-4 w-4 rounded-full p-0 text-[9px] flex items-center justify-center">
                            5
                        </Badge>
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-80">
                    <DropdownMenuLabel className="flex items-center justify-between">
                        <span>Bildirishnomalar</span>
                        <Badge variant="secondary" className="text-[10px]">5 yangi</Badge>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    {[
                        { title: "Yangi test topshirildi", time: "2 daqiqa oldin", dot: true },
                        { title: "Sertifikat yaratildi", time: "15 daqiqa oldin", dot: true },
                        { title: "Hisobot tayyor", time: "1 soat oldin", dot: true },
                        { title: "Yangi ishtirokchi qo'shildi", time: "2 soat oldin", dot: false },
                    ].map((n, i) => (
                        <DropdownMenuItem key={i} className="flex flex-col items-start gap-0.5 py-2.5 cursor-pointer">
                            <div className="flex w-full items-center gap-2">
                                {n.dot && <span className="h-1.5 w-1.5 rounded-full bg-primary shrink-0" />}
                                <span className={n.dot ? "font-medium text-sm" : "text-sm text-muted-foreground pl-3.5"}>
                                    {n.title}
                                </span>
                            </div>
                            <span className="pl-3.5 text-[11px] text-muted-foreground">{n.time}</span>
                        </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="justify-center text-sm text-primary font-medium cursor-pointer">
                        Barchasini ko'rish
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <Separator orientation="vertical" className="h-6" />

            {/* ── User dropdown ── */}
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button variant="ghost" className="h-8 gap-2 pl-2 pr-2.5">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                            A
                        </div>
                        <span className="hidden text-sm font-medium sm:block">Admin</span>
                        <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuLabel>
                        <p className="font-semibold">Admin</p>
                        <p className="text-[11px] font-normal text-muted-foreground">
                            admin@academy.uz
                        </p>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="gap-2 cursor-pointer">
                        <User className="h-4 w-4" /> Profil
                    </DropdownMenuItem>
                    <DropdownMenuItem className="gap-2 cursor-pointer">
                        <Settings className="h-4 w-4" /> Sozlamalar
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="gap-2 cursor-pointer text-destructive focus:text-destructive">
                        <LogOut className="h-4 w-4" /> Chiqish
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </header>
    )
}