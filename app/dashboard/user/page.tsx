"use client"

import { useState, useEffect } from "react"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Skeleton } from "@/components/ui/skeleton"
import {
    User, CreditCard, Calendar, MapPin, Flag,
    Users, ClipboardList, CheckCircle2, Clock,
    Trophy, BookOpen, BarChart3, Layers,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"
import { useSession } from "@/hooks/use-session"

// ── Types ─────────────────────────────────────────────────────────────────────

interface Group {
    _id: string
    name: string
    subject: string
    status: string
    startDate?: string
    endDate?: string
    studentsCount: number
}

interface ProfileData {
    _id: string
    pinfl: string
    document: string
    birth_date: string
    full_name_lat: string
    full_name_cyr: string
    first_name: string
    last_name: string
    middle_name: string
    birth_place: string
    nationality: string
    sex: number
    photo_base64: string
    group: Group | null
    stats: {
        total_assignments: number
        completed_assignments: number
        in_progress: number
        avg_score: number
        best_score: number
    }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getAge(iso: string) {
    if (!iso) return null
    return Math.floor((Date.now() - new Date(iso).getTime()) / (365.25 * 24 * 3600 * 1000))
}

function fmtDate(iso: string) {
    if (!iso) return "—"
    return new Date(iso).toLocaleDateString("uz-UZ", {
        day: "2-digit", month: "long", year: "numeric",
    })
}

function getInitials(name: string) {
    const p = name.trim().split(/\s+/)
    return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase() || "?"
}

function scoreColor(score: number) {
    if (score >= 75) return "text-emerald-600"
    if (score >= 50) return "text-amber-600"
    return "text-red-600"
}

function scoreBarColor(score: number) {
    if (score >= 75) return "bg-emerald-500"
    if (score >= 50) return "bg-amber-500"
    return "bg-red-500"
}

// ── Sub-components ────────────────────────────────────────────────────────────

function InfoRow({ icon: Icon, label, value, mono = false }: {
    icon: React.ElementType
    label: string
    value: string | null | undefined
    mono?: boolean
}) {
    return (
        <div className="flex items-start gap-3 py-3 border-b last:border-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                <Icon className="h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground font-semibold">{label}</p>
                <p className={cn("text-sm font-medium mt-0.5 break-words leading-snug", mono && "font-mono tracking-wider")}>
                    {value || "—"}
                </p>
            </div>
        </div>
    )
}

function StatCard({ icon: Icon, label, value, sub, color, bg }: {
    icon: React.ElementType
    label: string
    value: number | string
    sub?: string
    color: string
    bg: string
}) {
    return (
        <div className="rounded-xl border bg-card p-4 flex items-start gap-3">
            <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", bg)}>
                <Icon className={cn("h-4 w-4", color)} />
            </div>
            <div className="min-w-0">
                <p className="text-xs text-muted-foreground leading-none">{label}</p>
                <p className="text-2xl font-bold tabular-nums mt-1">{value}</p>
                {sub && <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>}
            </div>
        </div>
    )
}

function InfoSkeleton() {
    return (
        <div className="flex items-start gap-3 py-3 border-b last:border-0">
            <Skeleton className="h-8 w-8 rounded-lg shrink-0" />
            <div className="flex-1 flex flex-col gap-1.5">
                <Skeleton className="h-2.5 w-16" />
                <Skeleton className="h-4 w-36" />
            </div>
        </div>
    )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function UserProfilePage() {
    const { user } = useSession()
    const [profile, setProfile] = useState<ProfileData | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (!user) return
        axiosClient.get("/api/user/profile")
            .then((r) => setProfile(r.data.data))
            .catch(() => toast.error("Profil yuklanmadi"))
            .finally(() => setLoading(false))
    }, [user])

    const age = profile?.birth_date ? getAge(profile.birth_date) : null
    const initials = profile ? getInitials(profile.full_name_lat || profile.pinfl) : "?"
    const stats = profile?.stats
    const pct = stats?.total_assignments
        ? Math.round((stats.completed_assignments / stats.total_assignments) * 100)
        : 0

    return (
        <div className="flex flex-col gap-6 w-full">

            {/* ── Hero card ── */}
            <div className="rounded-2xl border bg-card overflow-hidden shadow-sm">
                {/* Banner */}
                <div className="relative h-32 bg-gradient-to-br from-primary/25 via-primary/10 to-transparent">
                    <svg className="absolute inset-0 w-full h-full opacity-10" viewBox="0 0 400 128" preserveAspectRatio="none">
                        <defs>
                            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="currentColor" strokeWidth="0.5" />
                            </pattern>
                        </defs>
                        <rect width="400" height="128" fill="url(#grid)" />
                    </svg>
                </div>

                <div className="px-6 pb-6">
                    {/* Avatar row */}
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 -mt-14 mb-4">
                        {/* Photo */}
                        <div className="relative w-fit">
                            {loading ? (
                                <Skeleton className="h-[88px] w-[88px] rounded-full ring-4 ring-background" />
                            ) : profile?.photo_base64 ? (
                                <img
                                    src={`data:image/jpeg;base64,${profile.photo_base64}`}
                                    alt={profile.full_name_lat}
                                    className="h-[88px] w-[88px] rounded-full object-cover ring-4 ring-background shadow-md"
                                />
                            ) : (
                                <div className="h-[88px] w-[88px] rounded-full ring-4 ring-background shadow-md bg-primary/10 flex items-center justify-center text-2xl font-bold text-primary">
                                    {initials}
                                </div>
                            )}
                            {!loading && profile && (
                                <span className={cn(
                                    "absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-background",
                                    profile.sex === 1 ? "bg-blue-400" : "bg-rose-400"
                                )} />
                            )}
                        </div>

                        {/* Badges top-right */}
                        {!loading && profile && (
                            <div className="flex flex-wrap gap-2 sm:mt-0 mt-2">
                                {profile.group && (
                                    <Badge variant="outline" className="font-mono text-[11px] gap-1.5">
                                        <Layers className="h-3 w-3" /> {profile.group.name}
                                    </Badge>
                                )}
                                <Badge variant="secondary" className="text-[11px] gap-1.5">
                                    <User className="h-3 w-3" />
                                    {profile.sex === 1 ? "Erkak" : "Ayol"}
                                </Badge>
                            </div>
                        )}
                    </div>

                    {/* Name block */}
                    {loading ? (
                        <div className="flex flex-col gap-2">
                            <Skeleton className="h-7 w-72" />
                            <Skeleton className="h-4 w-48" />
                            <div className="flex gap-2 mt-1">
                                <Skeleton className="h-5 w-20 rounded-full" />
                                <Skeleton className="h-5 w-28 rounded-full" />
                            </div>
                        </div>
                    ) : profile ? (
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">{profile.full_name_lat}</h1>
                            <p className="text-muted-foreground text-sm mt-0.5 font-mono tracking-wide">{profile.full_name_cyr}</p>
                            <div className="flex flex-wrap gap-2 mt-3">
                                {age && (
                                    <Badge variant="secondary" className="text-xs gap-1.5">
                                        <Calendar className="h-3 w-3" />
                                        {age} yosh
                                    </Badge>
                                )}
                                {profile.nationality && (
                                    <Badge variant="secondary" className="text-xs gap-1.5">
                                        <Flag className="h-3 w-3" />
                                        {profile.nationality}
                                    </Badge>
                                )}
                                {profile.birth_place && (
                                    <Badge variant="secondary" className="text-xs gap-1.5">
                                        <MapPin className="h-3 w-3" />
                                        {profile.birth_place}
                                    </Badge>
                                )}
                                {profile.group && (
                                    <Badge variant="secondary" className="text-xs gap-1.5">
                                        <BookOpen className="h-3 w-3" />
                                        {profile.group.subject}
                                    </Badge>
                                )}
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>

            {/* ── Body grid ── */}
            <div className="grid gap-5 lg:grid-cols-5">

                {/* ── Left column ── */}
                <div className="lg:col-span-2 flex flex-col gap-5">

                    {/* Shaxsiy ma'lumotlar */}
                    <div className="rounded-xl border bg-card">
                        <div className="flex items-center gap-2 px-5 py-4 border-b">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <h2 className="text-sm font-semibold">Shaxsiy ma'lumotlar</h2>
                        </div>
                        <div className="px-5">
                            {loading
                                ? Array.from({ length: 5 }).map((_, i) => <InfoSkeleton key={i} />)
                                : profile ? (
                                    <>
                                        <InfoRow
                                            icon={CreditCard} label="PINFL"
                                            value={profile.pinfl} mono
                                        />
                                        <InfoRow
                                            icon={CreditCard} label="Passport seriyasi"
                                            value={
                                                profile.document.length > 2
                                                    ? `${profile.document.slice(0, 2)} ${profile.document.slice(2)}`
                                                    : profile.document
                                            }
                                            mono
                                        />
                                        <InfoRow
                                            icon={Calendar} label="Tug'ilgan sana"
                                            value={fmtDate(profile.birth_date)}
                                        />
                                        <InfoRow
                                            icon={MapPin} label="Tug'ilgan joy"
                                            value={profile.birth_place}
                                        />
                                        <InfoRow
                                            icon={Flag} label="Millati"
                                            value={profile.nationality}
                                        />
                                    </>
                                ) : null
                            }
                        </div>
                    </div>

                    {/* Guruh */}
                    {!loading && profile?.group ? (
                        <div className="rounded-xl border bg-card">
                            <div className="flex items-center gap-2 px-5 py-4 border-b">
                                <Users className="h-4 w-4 text-muted-foreground" />
                                <h2 className="text-sm font-semibold">O'quv guruhi</h2>
                            </div>
                            <div className="px-5">
                                <InfoRow icon={Layers} label="Guruh nomi" value={profile.group.name} />
                                <InfoRow icon={BookOpen} label="Fan / Kurs" value={profile.group.subject} />
                                <InfoRow icon={CheckCircle2} label="Holat" value={profile.group.status} />
                                <InfoRow icon={Users} label="Guruh a'zolari" value={`${profile.group.studentsCount ?? 0} ta ishtirokchi`} />
                                {profile.group.startDate && (
                                    <InfoRow icon={Calendar} label="Boshlanish" value={fmtDate(profile.group.startDate)} />
                                )}
                            </div>
                        </div>
                    ) : !loading && (
                        <div className="rounded-xl border bg-card px-5 py-8 flex flex-col items-center gap-2 text-center">
                            <Users className="h-8 w-8 text-muted-foreground" />
                            <p className="text-sm font-semibold">Guruhga biriktirilmagan</p>
                            <p className="text-xs text-muted-foreground">Administrator tomonidan guruhga qo'shilasiz</p>
                        </div>
                    )}
                </div>

                {/* ── Right column ── */}
                <div className="lg:col-span-3 flex flex-col gap-5">

                    {/* 4 stat karta */}
                    {loading ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="rounded-xl border bg-card p-4 flex items-start gap-3">
                                    <Skeleton className="h-9 w-9 rounded-lg shrink-0" />
                                    <div className="flex flex-col gap-1.5">
                                        <Skeleton className="h-3 w-20" />
                                        <Skeleton className="h-6 w-10" />
                                        <Skeleton className="h-3 w-24" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="grid gap-3 sm:grid-cols-2">
                            <StatCard
                                icon={ClipboardList} label="Jami testlar"
                                value={stats?.total_assignments ?? 0}
                                sub="Guruhga biriktirilgan"
                                color="text-blue-600" bg="bg-blue-500/10"
                            />
                            <StatCard
                                icon={CheckCircle2} label="Topshirilgan"
                                value={stats?.completed_assignments ?? 0}
                                sub="Muvaffaqiyatli yakunlangan"
                                color="text-emerald-600" bg="bg-emerald-500/10"
                            />
                            <StatCard
                                icon={Trophy} label="O'rtacha ball"
                                value={stats?.avg_score ?? 0}
                                sub="Barcha topshirilgan testlar"
                                color="text-amber-600" bg="bg-amber-500/10"
                            />
                            <StatCard
                                icon={Clock} label="Davom etmoqda"
                                value={stats?.in_progress ?? 0}
                                sub="Tugallanmagan sessiyalar"
                                color="text-violet-600" bg="bg-violet-500/10"
                            />
                        </div>
                    )}

                    {/* Progress block */}
                    {!loading && stats && stats.total_assignments > 0 ? (
                        <div className="rounded-xl border bg-card p-5 flex flex-col gap-5">
                            {/* Topshirish foizi */}
                            <div>
                                <div className="flex items-end justify-between mb-2">
                                    <div>
                                        <p className="text-sm font-semibold">Testlarni bajarish</p>
                                        <p className="text-xs text-muted-foreground mt-0.5">
                                            {stats.completed_assignments} ta topshirildi, {stats.total_assignments} tadan
                                        </p>
                                    </div>
                                    <span className="text-3xl font-bold tabular-nums">{pct}%</span>
                                </div>
                                <Progress value={pct} className="h-2.5" />
                            </div>

                            {/* Ball ko'rsatkichi */}
                            {stats.avg_score > 0 && (
                                <div className="pt-4 border-t">
                                    <div className="flex items-center justify-between mb-3">
                                        <p className="text-sm font-semibold">O'rtacha ball</p>
                                        <span className={cn("text-2xl font-bold tabular-nums", scoreColor(stats.avg_score))}>
                                            {stats.avg_score}
                                        </span>
                                    </div>
                                    <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                                        <div
                                            className={cn("h-full rounded-full transition-all duration-700", scoreBarColor(stats.avg_score))}
                                            style={{ width: `${Math.min(stats.avg_score, 100)}%` }}
                                        />
                                    </div>
                                    <div className="flex justify-between text-[10px] text-muted-foreground mt-1.5">
                                        <span>0</span>
                                        <span className="text-amber-500 font-semibold">50</span>
                                        <span className="text-emerald-500 font-semibold">75</span>
                                        <span>100</span>
                                    </div>

                                    {/* Eng yaxshi ball */}
                                    {stats.best_score > 0 && (
                                        <div className="mt-3 flex items-center justify-between rounded-lg bg-amber-500/10 border border-amber-500/20 px-4 py-2.5">
                                            <div className="flex items-center gap-2">
                                                <Trophy className="h-4 w-4 text-amber-600" />
                                                <span className="text-sm font-medium text-amber-700">Eng yuqori natija</span>
                                            </div>
                                            <span className="text-lg font-bold text-amber-600 tabular-nums">
                                                {stats.best_score}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Mini breakdown */}
                            <div className="pt-4 border-t grid grid-cols-3 gap-2 text-center">
                                {[
                                    {
                                        label: "Topshirilgan",
                                        value: stats.completed_assignments,
                                        color: "text-emerald-600",
                                        bg: "bg-emerald-500/10",
                                    },
                                    {
                                        label: "Davom etmoqda",
                                        value: stats.in_progress,
                                        color: "text-blue-600",
                                        bg: "bg-blue-500/10",
                                    },
                                    {
                                        label: "Kutilmoqda",
                                        value: Math.max(0, stats.total_assignments - stats.completed_assignments - stats.in_progress),
                                        color: "text-muted-foreground",
                                        bg: "bg-muted",
                                    },
                                ].map((item) => (
                                    <div key={item.label} className={cn("rounded-lg px-2 py-3", item.bg)}>
                                        <p className={cn("text-xl font-bold tabular-nums", item.color)}>{item.value}</p>
                                        <p className="text-[10px] text-muted-foreground mt-0.5 leading-tight">{item.label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ) : !loading && (
                        <div className="rounded-xl border bg-card p-8 flex flex-col items-center gap-3 text-center">
                            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted">
                                <BarChart3 className="h-7 w-7 text-muted-foreground" />
                            </div>
                            <div>
                                <p className="font-semibold text-sm">Hali testlar yo'q</p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                    Guruhingizga test biriktirilganda statistika shu yerda ko'rinadi
                                </p>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}