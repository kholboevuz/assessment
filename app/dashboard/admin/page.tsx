/* eslint-disable react/no-unescaped-entities */
"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import {
    Card, CardContent, CardDescription,
    CardHeader, CardTitle,
} from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import {
    Table, TableBody, TableCell,
    TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
    ClipboardList, Users, BookOpen, BarChart3,
    ArrowUpRight, CalendarRange, CheckCircle2,
    Clock, ListChecks, BookOpenCheck, BrainCircuit,
    Eye, RefreshCw, Shield, TrendingUp,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { useSession } from "@/hooks/use-session"
import axiosClient from "@/http/axios"

// ── Types ─────────────────────────────────────────────────────────────────────

interface DashboardData {
    stats: {
        groups: { total: number; active: number }
        participants: { total: number; new_this_month: number }
        blanks: { total: number; oddiy: number; keysli: number; vaziyat: number }
        assignments: { total: number; active: number; waiting: number; finished: number }
        sessions: { total: number; completed: number; completion_rate: number }
        admins: { total: number }
        avg_score: number
    }
    weekly_participants: { _id: string; count: number }[]
    recent_assignments: {
        _id: string
        name: string
        group_name: string
        start_datetime: string
        end_datetime: string
        tests_count: number
        status: "Kutilmoqda" | "Faol" | "Yakunlandi" | "Bekor qilingan"
    }[]
}

// ── Constants ─────────────────────────────────────────────────────────────────

const STATUS_CFG = {
    Faol: { variant: "default" as const, dot: "bg-emerald-400" },
    Kutilmoqda: { variant: "outline" as const, dot: "bg-amber-400" },
    Yakunlandi: { variant: "secondary" as const, dot: "bg-slate-400" },
    "Bekor qilingan": { variant: "destructive" as const, dot: "bg-red-400" },
}

function fmtDate(iso: string) {
    return new Date(iso).toLocaleDateString("uz-UZ", {
        day: "2-digit", month: "2-digit", year: "numeric",
    })
}

// ── Skeleton card ─────────────────────────────────────────────────────────────

function StatSkeleton() {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="h-8 w-8 rounded-lg" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-7 w-20 mb-2" />
                <Skeleton className="h-3 w-36" />
            </CardContent>
        </Card>
    )
}

// ── Mini bar chart (weekly) ───────────────────────────────────────────────────

function WeeklyBars({ data }: { data: { _id: string; count: number }[] }) {
    if (!data.length) {
        return (
            <div className="flex items-end gap-1 h-12">
                {Array.from({ length: 7 }).map((_, i) => (
                    <div key={i} className="flex-1 rounded-sm bg-muted h-2" />
                ))}
            </div>
        )
    }

    const max = Math.max(...data.map((d) => d.count), 1)

    // Last 7 days
    const days: { label: string; count: number }[] = []
    for (let i = 6; i >= 0; i--) {
        const d = new Date()
        d.setDate(d.getDate() - i)
        const key = d.toISOString().slice(0, 10)
        const day = ["Yak", "Du", "Se", "Ch", "Pa", "Sh", "Sha"][d.getDay()]
        const found = data.find((x) => x._id === key)
        days.push({ label: day, count: found?.count ?? 0 })
    }

    return (
        <div className="flex items-end gap-1.5 h-14">
            {days.map((d, i) => (
                <div key={i} className="flex flex-col items-center gap-1 flex-1">
                    <div
                        className={cn(
                            "w-full rounded-sm transition-all",
                            d.count > 0 ? "bg-primary/70" : "bg-muted"
                        )}
                        style={{ height: `${Math.max((d.count / max) * 48, d.count > 0 ? 6 : 2)}px` }}
                    />
                    <span className="text-[9px] text-muted-foreground">{d.label}</span>
                </div>
            ))}
        </div>
    )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AdminDashboard() {
    const { user } = useSession()
    const [data, setData] = useState<DashboardData | null>(null)
    const [loading, setLoading] = useState(true)

    const fetchData = async () => {
        setLoading(true)
        try {
            const res = await axiosClient.get("/api/admin/dashboard")
            setData(res.data.data)
        } catch {
            toast.error("Ma'lumotlar yuklanmadi")
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { fetchData() }, [])

    const s = data?.stats

    // ── Main stat cards ────────────────────────────────────────────────────────
    const mainCards = [
        {
            label: "Ishtirokchilar",
            value: s?.participants.total ?? 0,
            sub: `+${s?.participants.new_this_month ?? 0} bu oy`,
            up: true,
            icon: Users,
            bg: "bg-blue-500/10",
            color: "text-blue-600",
            href: "/dashboard/admin/participants",
        },
        {
            label: "Guruhlar",
            value: s?.groups.total ?? 0,
            sub: `${s?.groups.active ?? 0} ta faol`,
            up: true,
            icon: ClipboardList,
            bg: "bg-emerald-500/10",
            color: "text-emerald-600",
            href: "/dashboard/admin/groups",
        },
        {
            label: "Test sessiyalari",
            value: s?.assignments.total ?? 0,
            sub: `${s?.assignments.active ?? 0} ta faol`,
            up: true,
            icon: CalendarRange,
            bg: "bg-amber-500/10",
            color: "text-amber-600",
            href: "/dashboard/admin/test-assignments",
        },
        {
            label: "O'rtacha ball",
            value: s?.avg_score ?? 0,
            sub: `${s?.sessions.completion_rate ?? 0}% topshirish ko'rsatkichi`,
            up: (s?.avg_score ?? 0) >= 60,
            icon: TrendingUp,
            bg: "bg-violet-500/10",
            color: "text-violet-600",
            href: null,
        },
    ]

    return (
        <div className="flex flex-col gap-6">
            {/* ── Header ── */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Bosh sahifa
                    </h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Assessment tizimi umumiy ko'rinishi
                    </p>
                </div>
                <Button
                    variant="outline" size="sm"
                    className="gap-2"
                    onClick={fetchData}
                    disabled={loading}
                >
                    <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                    Yangilash
                </Button>
            </div>

            {/* ── Main stat cards ── */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {loading
                    ? Array.from({ length: 4 }).map((_, i) => <StatSkeleton key={i} />)
                    : mainCards.map((card) => {
                        const Icon = card.icon
                        const content = (
                            <Card className={cn(
                                "transition-all",
                                card.href && "hover:border-primary/30 hover:shadow-sm cursor-pointer"
                            )}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">
                                        {card.label}
                                    </CardTitle>
                                    <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", card.bg)}>
                                        <Icon className={cn("h-4 w-4", card.color)} />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{card.value}</div>
                                    <div className="flex items-center gap-1 mt-1">
                                        <ArrowUpRight className={cn(
                                            "h-3.5 w-3.5",
                                            card.up ? "text-emerald-600" : "text-muted-foreground"
                                        )} />
                                        <span className="text-xs text-muted-foreground">{card.sub}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        )
                        return card.href
                            ? <Link key={card.label} href={card.href}>{content}</Link>
                            : <div key={card.label}>{content}</div>
                    })
                }
            </div>

            {/* ── Second row ── */}
            <div className="grid gap-4 lg:grid-cols-3">

                {/* ── Recent assignments table ── */}
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="text-base">So'nggi test sessiyalari</CardTitle>
                            <CardDescription>Faol va rejalashtirilgan testlar</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" className="gap-1.5 text-xs" asChild>
                            <Link href="/dashboard/admin/test-assignments">
                                <Eye className="h-3.5 w-3.5" /> Barchasini ko'rish
                            </Link>
                        </Button>
                    </CardHeader>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="hover:bg-transparent">
                                    <TableHead className="pl-6 font-semibold">Sessiya</TableHead>
                                    <TableHead className="font-semibold hidden sm:table-cell">Guruh</TableHead>
                                    <TableHead className="font-semibold hidden md:table-cell">Sana</TableHead>
                                    <TableHead className="font-semibold">Holat</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loading ? (
                                    Array.from({ length: 4 }).map((_, i) => (
                                        <TableRow key={i}>
                                            <TableCell className="pl-6"><Skeleton className="h-4 w-40" /></TableCell>
                                            <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
                                            <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
                                            <TableCell><Skeleton className="h-5 w-20 rounded-full" /></TableCell>
                                        </TableRow>
                                    ))
                                ) : !data?.recent_assignments.length ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center text-muted-foreground text-sm">
                                            Hali test sessiyalari yo'q
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    data.recent_assignments.map((a) => {
                                        const scfg = STATUS_CFG[a.status] ?? STATUS_CFG.Kutilmoqda
                                        return (
                                            <Link key={a._id} href={`/dashboard/admin/test-assignments`}>
                                                <TableRow className="cursor-pointer hover:bg-muted/40">
                                                    <TableCell className="pl-6">
                                                        <p className="font-medium text-sm truncate max-w-[160px]">{a.name}</p>
                                                        <p className="text-[11px] text-muted-foreground">{a.tests_count} ta test</p>
                                                    </TableCell>
                                                    <TableCell className="hidden sm:table-cell">
                                                        <Badge variant="outline" className="text-[11px] font-mono">{a.group_name}</Badge>
                                                    </TableCell>
                                                    <TableCell className="hidden md:table-cell text-xs text-muted-foreground tabular-nums">
                                                        {fmtDate(a.start_datetime)}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant={scfg.variant} className="gap-1.5 text-[11px]">
                                                            <span className={cn("inline-block w-1.5 h-1.5 rounded-full", scfg.dot)} />
                                                            {a.status}
                                                        </Badge>
                                                    </TableCell>
                                                </TableRow>
                                            </Link>
                                        )
                                    })
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                {/* ── Right column ── */}
                <div className="flex flex-col gap-4">

                    {/* Savollar banki taqsimoti */}
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                                <BookOpen className="h-4 w-4 text-muted-foreground" />
                                Savollar banki
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                            {loading ? (
                                Array.from({ length: 3 }).map((_, i) => (
                                    <div key={i} className="flex flex-col gap-1.5">
                                        <Skeleton className="h-4 w-full" />
                                        <Skeleton className="h-1.5 w-full rounded" />
                                    </div>
                                ))
                            ) : (
                                [
                                    { label: "Oddiy test", value: s?.blanks.oddiy ?? 0, icon: ListChecks, color: "text-blue-600", prog: "bg-blue-500" },
                                    { label: "Keysli test", value: s?.blanks.keysli ?? 0, icon: BookOpenCheck, color: "text-amber-600", prog: "bg-amber-500" },
                                    { label: "Keysli/Vaziyat", value: s?.blanks.vaziyat ?? 0, icon: BrainCircuit, color: "text-violet-600", prog: "bg-violet-500" },
                                ].map((row) => {
                                    const Icon = row.icon
                                    const total = s?.blanks.total || 1
                                    const pct = Math.round((row.value / total) * 100)
                                    return (
                                        <div key={row.label} className="flex flex-col gap-1.5">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-1.5">
                                                    <Icon className={cn("h-3.5 w-3.5", row.color)} />
                                                    <span className="text-xs font-medium">{row.label}</span>
                                                </div>
                                                <span className="text-xs text-muted-foreground tabular-nums">
                                                    {row.value} ta
                                                </span>
                                            </div>
                                            <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                                                <div
                                                    className={cn("h-full rounded-full", row.prog)}
                                                    style={{ width: `${pct}%`, opacity: 0.7 }}
                                                />
                                            </div>
                                        </div>
                                    )
                                })
                            )}

                            <div className="mt-1 flex items-center justify-between text-xs text-muted-foreground border-t pt-2">
                                <span>Jami banklar</span>
                                {loading
                                    ? <Skeleton className="h-4 w-8" />
                                    : <span className="font-bold text-foreground">{s?.blanks.total ?? 0}</span>
                                }
                            </div>
                        </CardContent>
                    </Card>

                    {/* Topshirish ko'rsatkichi */}
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                                <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                                Topshirish holati
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            {loading ? (
                                <>
                                    <Skeleton className="h-2 w-full rounded-full" />
                                    <div className="grid grid-cols-2 gap-3">
                                        {Array.from({ length: 4 }).map((_, i) => (
                                            <Skeleton key={i} className="h-12 rounded-lg" />
                                        ))}
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="flex flex-col gap-1.5">
                                        <div className="flex justify-between text-xs text-muted-foreground">
                                            <span>Topshirish ko'rsatkichi</span>
                                            <span className="font-bold text-foreground">{s?.sessions.completion_rate ?? 0}%</span>
                                        </div>
                                        <Progress value={s?.sessions.completion_rate ?? 0} className="h-2" />
                                    </div>

                                    <div className="grid grid-cols-2 gap-2">
                                        {[
                                            { label: "Jami", value: s?.sessions.total ?? 0, icon: BarChart3, color: "text-muted-foreground" },
                                            { label: "Topshirdi", value: s?.sessions.completed ?? 0, icon: CheckCircle2, color: "text-emerald-600" },
                                            { label: "Faol test", value: s?.assignments.active ?? 0, icon: Clock, color: "text-amber-600" },
                                            { label: "Adminlar", value: s?.admins.total ?? 0, icon: Shield, color: "text-blue-600" },
                                        ].map((item) => {
                                            const Icon = item.icon
                                            return (
                                                <div key={item.label} className="rounded-lg border bg-muted/20 p-3 flex flex-col gap-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <Icon className={cn("h-3.5 w-3.5", item.color)} />
                                                        <span className="text-[11px] text-muted-foreground">{item.label}</span>
                                                    </div>
                                                    <span className="text-lg font-bold tabular-nums">{item.value}</span>
                                                </div>
                                            )
                                        })}
                                    </div>
                                </>
                            )}
                        </CardContent>
                    </Card>

                    {/* Haftalik yangi ishtirokchilar */}
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-base flex items-center gap-2">
                                <Users className="h-4 w-4 text-muted-foreground" />
                                Haftalik ishtirokchilar
                            </CardTitle>
                            <CardDescription>Oxirgi 7 kun</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {loading
                                ? <Skeleton className="h-16 w-full rounded" />
                                : <WeeklyBars data={data?.weekly_participants ?? []} />
                            }
                        </CardContent>
                    </Card>
                </div>
            </div>

            {/* ── Bottom: Test turlari & Assignment holati ── */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {loading ? (
                    Array.from({ length: 4 }).map((_, i) => <StatSkeleton key={i} />)
                ) : (
                    [
                        {
                            label: "Faol testlar",
                            value: s?.assignments.active ?? 0,
                            sub: "Hozir davom etayotgan",
                            icon: CheckCircle2,
                            bg: "bg-emerald-500/10",
                            color: "text-emerald-600",
                        },
                        {
                            label: "Rejalashtirilgan",
                            value: s?.assignments.waiting ?? 0,
                            sub: "Boshlanmagan testlar",
                            icon: Clock,
                            bg: "bg-amber-500/10",
                            color: "text-amber-600",
                        },
                        {
                            label: "Yakunlangan",
                            value: s?.assignments.finished ?? 0,
                            sub: "Tugallangan sessiyalar",
                            icon: BarChart3,
                            bg: "bg-muted",
                            color: "text-muted-foreground",
                        },
                        {
                            label: "Jami savollar banki",
                            value: s?.blanks.total ?? 0,
                            sub: `${s?.blanks.oddiy ?? 0} oddiy + ${s?.blanks.keysli ?? 0} keysli + ${s?.blanks.vaziyat ?? 0} vaziyat`,
                            icon: BookOpen,
                            bg: "bg-blue-500/10",
                            color: "text-blue-600",
                        },
                    ].map((card) => {
                        const Icon = card.icon
                        return (
                            <Card key={card.label}>
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground">
                                        {card.label}
                                    </CardTitle>
                                    <div className={cn("flex h-8 w-8 items-center justify-center rounded-lg", card.bg)}>
                                        <Icon className={cn("h-4 w-4", card.color)} />
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="text-2xl font-bold">{card.value}</div>
                                    <p className="text-xs text-muted-foreground mt-1 truncate">{card.sub}</p>
                                </CardContent>
                            </Card>
                        )
                    })
                )}
            </div>
        </div>
    )
}