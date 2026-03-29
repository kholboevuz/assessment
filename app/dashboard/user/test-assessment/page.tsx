"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import {
    Clock, CalendarRange, PlayCircle, CheckCircle2,
    ClipboardList, ListChecks, BookOpenCheck, BrainCircuit,
    Timer, AlertCircle, RefreshCw,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"

import { useSession } from "@/hooks/use-session"
import axiosClient from "@/http/axios"

// ── Types ─────────────────────────────────────────────────────────────────────

type AssignmentStatus =
    | "kutilmoqda"
    | "boshlash_mumkin"
    | "davom_etmoqda"
    | "topshirilgan"
    | "muddat_otgan"

interface TestInfo {
    test_type: "oddiy" | "keysli" | "keysli-vaziyat"
    test_name: string
    duration_minutes: number
}

interface Assignment {
    _id: string
    name: string
    group_name: string
    start_datetime: string
    end_datetime: string
    tests: TestInfo[]
    total_duration_minutes: number
    status: AssignmentStatus
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_CFG = {
    oddiy: {
        label: "Oddiy test",
        icon: ListChecks,
        bg: "bg-blue-500/10",
        color: "text-blue-600",
        badge: "bg-blue-500/10 text-blue-600 border-blue-500/20",
    },
    keysli: {
        label: "Keysli test",
        icon: BookOpenCheck,
        bg: "bg-amber-500/10",
        color: "text-amber-600",
        badge: "bg-amber-500/10 text-amber-600 border-amber-500/20",
    },
    "keysli-vaziyat": {
        label: "Keysli / Vaziyat",
        icon: BrainCircuit,
        bg: "bg-violet-500/10",
        color: "text-violet-600",
        badge: "bg-violet-500/10 text-violet-600 border-violet-500/20",
    },
}

const STATUS_CFG: Record<AssignmentStatus, {
    label: string
    variant: "default" | "outline" | "secondary"
    color: string
    dot: string
}> = {
    kutilmoqda: { label: "Kutilmoqda", variant: "outline", color: "text-amber-600", dot: "bg-amber-400" },
    boshlash_mumkin: { label: "Boshlash mumkin", variant: "default", color: "text-primary-foreground", dot: "bg-emerald-400" },
    davom_etmoqda: { label: "Davom etmoqda", variant: "secondary", color: "", dot: "bg-blue-400" },
    topshirilgan: { label: "Topshirilgan", variant: "secondary", color: "text-emerald-700", dot: "bg-emerald-400" },
    muddat_otgan: { label: "Muddat o'tgan", variant: "secondary", color: "text-muted-foreground", dot: "bg-slate-400" },
}

function fmtDT(iso: string) {
    return new Date(iso).toLocaleString("uz-UZ", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
    })
}

// ── Assignment card ───────────────────────────────────────────────────────────

function AssignmentCard({ a, onStart }: { a: Assignment; onStart: (id: string, status: AssignmentStatus) => void }) {
    const sCfg = STATUS_CFG[a.status]
    const canAct = a.status === "boshlash_mumkin" || a.status === "davom_etmoqda"

    return (
        <div className={cn(
            "rounded-xl border bg-card p-5 flex flex-col gap-4 transition-all",
            canAct && "hover:border-primary/30 hover:shadow-sm"
        )}>
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base leading-snug truncate">{a.name}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{a.group_name}</p>
                </div>
                <Badge
                    variant={sCfg.variant}
                    className={cn("gap-1.5 text-[11px] shrink-0", sCfg.color)}
                >
                    <span className={cn("inline-block w-1.5 h-1.5 rounded-full", sCfg.dot)} />
                    {sCfg.label}
                </Badge>
            </div>

            {/* Test types */}
            <div className="flex flex-wrap gap-2">
                {a.tests.map((t, i) => {
                    const cfg = TYPE_CFG[t.test_type]
                    const Icon = cfg.icon
                    return (
                        <div key={i} className="flex flex-col gap-1">
                            <Badge variant="outline" className={cn("gap-1.5 text-[10px] font-semibold", cfg.badge)}>
                                <Icon className="h-3 w-3" />
                                {cfg.label}
                            </Badge>
                            <span className="text-[11px] text-muted-foreground pl-1 flex items-center gap-1">
                                <Timer className="h-3 w-3" /> {t.duration_minutes} daqiqa
                            </span>
                        </div>
                    )
                })}
            </div>

            {/* Time info */}
            <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5">
                    <CalendarRange className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{fmtDT(a.start_datetime)}</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{fmtDT(a.end_datetime)}</span>
                </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-1 border-t">
                <span className="text-xs text-muted-foreground">
                    Jami: <span className="font-semibold text-foreground">{a.total_duration_minutes} daqiqa</span>
                </span>

                {a.status === "topshirilgan" ? (
                    <div className="flex items-center gap-1.5 text-emerald-600 text-sm font-medium">
                        <CheckCircle2 className="h-4 w-4" />
                        Topshirildi
                    </div>
                ) : a.status === "muddat_otgan" ? (
                    <div className="flex items-center gap-1.5 text-muted-foreground text-sm">
                        <AlertCircle className="h-4 w-4" />
                        Muddati o'tgan
                    </div>
                ) : a.status === "kutilmoqda" ? (
                    <Button variant="outline" size="sm" disabled className="gap-2 text-xs">
                        <ClipboardList className="h-3.5 w-3.5" /> Hali boshlanmagan
                    </Button>
                ) : (
                    <Button
                        size="sm"
                        className="gap-2 text-xs"
                        onClick={() => onStart(a._id, a.status)}
                    >
                        <PlayCircle className="h-3.5 w-3.5" />
                        {a.status === "davom_etmoqda" ? "Davom ettirish" : "Testni boshlash"}
                    </Button>
                )}
            </div>
        </div>
    )
}

// ── Card skeleton ─────────────────────────────────────────────────────────────

function CardSkeleton() {
    return (
        <div className="rounded-xl border bg-card p-5 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
                <div className="flex-1 flex flex-col gap-1.5">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-3 w-28" />
                </div>
                <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <div className="flex gap-2">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
            </div>
            <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
            </div>
            <div className="flex items-center justify-between pt-1 border-t">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-28 rounded-md" />
            </div>
        </div>
    )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function UserDashboard() {
    const router = useRouter()
    const { user } = useSession()

    const [assignments, setAssignments] = useState<Assignment[]>([])
    const [loading, setLoading] = useState(true)
    const [starting, setStarting] = useState<string | null>(null)

    const fetchAssignments = useCallback(async () => {
        setLoading(true)
        try {
            const res = await axiosClient.get("/api/user/assignments")
            setAssignments(res.data.data ?? [])
        } catch {
            toast.error("Testlarni yuklashda xato")
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => { fetchAssignments() }, [fetchAssignments])

    const handleStart = async (assignmentId: string, status: AssignmentStatus) => {
        setStarting(assignmentId)
        try {
            if (status === "davom_etmoqda") {
                // Mavjud sessionni topamiz
                const res = await axiosClient.get(`/api/user/test-sessions?assignment_id=${assignmentId}`)
                router.push(`/dashboard/user/test/${assignmentId}?session=${res.data.data._id}`)
            } else {
                // Yangi session yaratamiz
                const res = await axiosClient.post("/api/user/test-sessions", { assignment_id: assignmentId })
                router.push(`/dashboard/user/test/${assignmentId}?session=${res.data.session_id}`)
            }
        } catch (err: unknown) {
            const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? "Boshlanmadi"
            toast.error(msg)
        } finally {
            setStarting(null)
        }
    }

    const active = assignments.filter((a) => ["boshlash_mumkin", "davom_etmoqda"].includes(a.status))
    const waiting = assignments.filter((a) => a.status === "kutilmoqda")
    const done = assignments.filter((a) => ["topshirilgan", "muddat_otgan"].includes(a.status))

    return (
        <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Xush kelibsiz{user?.name ? `, ${user.name.split(" ")[0]}` : ""}!
                    </h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Sizga biriktirilgan testlar ro'yxati
                    </p>
                </div>
                <Button variant="outline" size="sm" className="gap-2 self-start" onClick={fetchAssignments} disabled={loading}>
                    <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                    Yangilash
                </Button>
            </div>

            {loading ? (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)}
                </div>
            ) : assignments.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border bg-card py-16 gap-4 text-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                        <ClipboardList className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <div>
                        <p className="font-semibold">Testlar yo'q</p>
                        <p className="text-sm text-muted-foreground mt-0.5">
                            Sizning guruhingizga hali test biriktirilmagan
                        </p>
                    </div>
                </div>
            ) : (
                <>
                    {/* Active tests */}
                    {active.length > 0 && (
                        <section className="flex flex-col gap-3">
                            <h2 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground text-[11px]">
                                Faol testlar
                            </h2>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {active.map((a) => (
                                    <AssignmentCard
                                        key={a._id} a={a}
                                        onStart={(id, status) => !starting && handleStart(id, status)}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {/* Waiting */}
                    {waiting.length > 0 && (
                        <section className="flex flex-col gap-3">
                            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                                Kutilmoqda
                            </h2>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {waiting.map((a) => <AssignmentCard key={a._id} a={a} onStart={() => { }} />)}
                            </div>
                        </section>
                    )}

                    {/* Completed */}
                    {done.length > 0 && (
                        <section className="flex flex-col gap-3">
                            <h2 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                                Yakunlangan
                            </h2>
                            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                {done.map((a) => <AssignmentCard key={a._id} a={a} onStart={() => { }} />)}
                            </div>
                        </section>
                    )}
                </>
            )}
        </div>
    )
}