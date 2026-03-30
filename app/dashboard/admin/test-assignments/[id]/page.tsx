"use client"

import { useState, useEffect, useCallback } from "react"
import { useParams, useRouter } from "next/navigation"
import {
    Table, TableBody, TableCell, TableHead,
    TableHeader, TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { Progress } from "@/components/ui/progress"
import {
    Sheet, SheetContent, SheetHeader,
    SheetTitle, SheetDescription,
} from "@/components/ui/sheet"
import {
    ArrowLeft, Trophy, Users, CheckCircle2,
    Clock, Eye, BookOpenCheck, BrainCircuit,
    ListChecks, ChevronDown, ChevronUp,
    RefreshCw, BarChart3, Minus,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"


// ── Types ─────────────────────────────────────────────────────────────────────

type TestType = "oddiy" | "keysli" | "keysli-vaziyat"

interface StepSummary {
    step_index: number
    test_type: TestType
    test_name: string
    duration_seconds: number
    time_spent_seconds: number
    total_score: number
    answered_count: number
    is_completed: boolean
}

interface ParticipantResult {
    participant_id: string
    full_name_lat: string
    full_name_cyr: string
    pinfl: string
    document: string
    status: "topshirilgan" | "davom_etmoqda" | "topshirilmagan"
    total_score: number | null
    steps: StepSummary[]
    started_at: string | null
    completed_at: string | null
}

interface AssignmentInfo {
    _id: string
    name: string
    group_name: string
    start_datetime: string
    end_datetime: string
    tests: { test_type: TestType; test_name: string; duration_minutes: number }[]
}

interface Stats {
    total: number
    submitted: number
    pending: number
    avg_score: number
}

// Detail types
interface OddiyItem {
    q_id: string
    question_text: string
    answers: { label: string; text: string; score: number }[]
    selected_label: string | null
    score: number
    answered: boolean
}

interface SubQuestion {
    q_index: number
    question_text: string
    sub_vaziyat_text?: string
    answers: { label: string; text: string }[]
    scores: { label: string; score: number }[]
    selected_label: string | null
    score: number
    answered: boolean
}

interface KeysliCase {
    case_id: string
    case_type?: string
    keys_text: string
    sub_questions: SubQuestion[]
    case_score: number
}

interface VaziyatItem extends Omit<KeysliCase, "case_id" | "case_type" | "keys_text"> {
    situation_id: string
    situation_type: string
    vaziyat_text: string
}

interface DetailStep {
    step_index: number
    test_type: TestType
    test_name: string
    duration_seconds: number
    time_spent_seconds: number
    total_score: number
    is_completed: boolean
    items: (OddiyItem | KeysliCase | VaziyatItem)[]
}

interface ParticipantDetail {
    session_id: string
    is_completed: boolean
    started_at: string
    completed_at: string | null
    total_score: number
    steps: DetailStep[]
}

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_CFG: Record<TestType, { label: string; icon: React.ElementType; color: string; bg: string }> = {
    oddiy: { label: "Oddiy test", icon: ListChecks, color: "text-blue-600", bg: "bg-blue-500/10" },
    keysli: { label: "Keysli test", icon: BookOpenCheck, color: "text-amber-600", bg: "bg-amber-500/10" },
    "keysli-vaziyat": { label: "Keysli/Vaziyat", icon: BrainCircuit, color: "text-violet-600", bg: "bg-violet-500/10" },
}

const LABELS = ["A", "B", "C", "D", "E"]

function fmtTime(s: number) {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${m}:${String(sec).padStart(2, "0")}`
}

function fmtDT(iso: string) {
    return new Date(iso).toLocaleString("uz-UZ", {
        day: "2-digit", month: "2-digit", year: "numeric",
        hour: "2-digit", minute: "2-digit",
    })
}

function getInitials(name: string) {
    const p = name.trim().split(/\s+/)
    return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase()
}

const AVATAR_COLORS = [
    "bg-blue-500/15 text-blue-700",
    "bg-violet-500/15 text-violet-700",
    "bg-emerald-500/15 text-emerald-700",
    "bg-amber-500/15 text-amber-700",
    "bg-rose-500/15 text-rose-700",
]

// ── Score chip ────────────────────────────────────────────────────────────────

function ScoreChip({ score, maxScore }: { score: number; maxScore?: number }) {
    const pct = maxScore ? (score / maxScore) * 100 : 50
    return (
        <span className={cn(
            "inline-flex items-center justify-center min-w-[36px] h-6 rounded-md px-2 text-xs font-bold tabular-nums",
            pct >= 70 ? "bg-emerald-500/15 text-emerald-700"
                : pct >= 40 ? "bg-amber-500/15 text-amber-700"
                    : "bg-red-500/15 text-red-700"
        )}>
            {score > 0 ? `+${score}` : score}
        </span>
    )
}

// ── Answer row ────────────────────────────────────────────────────────────────

function AnswerRows({ answers, scores, selected }: {
    answers: { label: string; text: string }[]
    scores: { label: string; score: number }[]
    selected: string | null
}) {
    const scoreMap = new Map(scores.map((s) => [s.label, s.score]))
    return (
        <div className="flex flex-col gap-1 mt-2">
            {answers.map((a, ai) => {
                const isSelected = selected === a.label
                const score = scoreMap.get(a.label) ?? 0
                return (
                    <div key={a.label} className={cn(
                        "flex items-start gap-2.5 rounded-lg px-3 py-2 border transition-all",
                        isSelected
                            ? score >= 0
                                ? "border-emerald-500/40 bg-emerald-500/8"
                                : "border-red-500/40 bg-red-500/8"
                            : "border-border bg-muted/20"
                    )}>
                        <span className={cn(
                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                            isSelected
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted text-muted-foreground"
                        )}>
                            {LABELS[ai]}
                        </span>
                        <span className="flex-1 min-w-0 text-xs leading-relaxed break-words">
                            {a.text}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                            {isSelected && (
                                <span className={cn(
                                    "text-[10px] font-semibold",
                                    score > 0 ? "text-emerald-600"
                                        : score < 0 ? "text-red-600"
                                            : "text-muted-foreground"
                                )}>
                                    {score > 0 ? `+${score}` : score}
                                </span>
                            )}
                            {isSelected && (
                                <CheckCircle2 className={cn(
                                    "h-3.5 w-3.5 shrink-0",
                                    score > 0 ? "text-emerald-600" : "text-red-500"
                                )} />
                            )}
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

// ── Oddiy step detail ─────────────────────────────────────────────────────────

function OddiyStepDetail({ step }: { step: DetailStep }) {
    const items = step.items as OddiyItem[]
    return (
        <div className="flex flex-col gap-3">
            {items.map((item, i) => {
                const scoreMap = new Map(item.answers.map((a) => [a.label, a.score]))
                const answerObjs = item.answers.map((a) => ({ label: a.label, text: a.text }))
                const scores = item.answers.map((a) => ({ label: a.label, score: a.score }))
                return (
                    <div key={item.q_id} className="rounded-xl border bg-card overflow-hidden">
                        <div className="flex items-start justify-between gap-3 px-4 py-3 border-b bg-muted/20">
                            <p className="text-sm font-medium leading-snug flex-1">
                                <span className="text-muted-foreground mr-1.5 tabular-nums">{i + 1}.</span>
                                {item.question_text}
                            </p>
                            <div className="shrink-0">
                                {item.answered
                                    ? <ScoreChip score={item.score} />
                                    : <Badge variant="outline" className="text-[10px]">Javobsiz</Badge>
                                }
                            </div>
                        </div>
                        <div className="px-4 py-3">
                            <AnswerRows answers={answerObjs} scores={scores} selected={item.selected_label} />
                        </div>
                    </div>
                )
            })}
        </div>
    )
}

// ── Keysli step detail ────────────────────────────────────────────────────────

function KeysliStepDetail({ step }: { step: DetailStep }) {
    const [expanded, setExpanded] = useState<Set<number>>(new Set([0]))
    const items = step.items as KeysliCase[]

    const toggle = (i: number) => {
        setExpanded((prev) => {
            const s = new Set(prev)
            s.has(i) ? s.delete(i) : s.add(i)
            return s
        })
    }

    return (
        <div className="flex flex-col gap-3">
            {items.map((item, ci) => {
                const isOpen = expanded.has(ci)
                return (
                    <div key={item.case_id} className="rounded-xl border bg-card overflow-hidden">
                        {/* Case header */}
                        <button
                            onClick={() => toggle(ci)}
                            className="w-full flex items-start justify-between gap-3 px-4 py-3 border-b bg-muted/20 text-left hover:bg-muted/30 transition-colors"
                        >
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <Badge variant="outline" className="text-[10px]">
                                        {item.case_type === "kompetensiya" ? "Kompetensiya" : "Vaziyat"}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">{ci + 1}-keys</span>
                                </div>
                                <p className="text-xs leading-relaxed text-foreground line-clamp-2">{item.keys_text}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 mt-1">
                                <ScoreChip score={item.case_score} />
                                {isOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                            </div>
                        </button>

                        {/* Sub-questions */}
                        {isOpen && (
                            <div className="px-4 py-3 flex flex-col gap-3">
                                {item.sub_questions.map((sq) => (
                                    <div key={sq.q_index} className="rounded-lg border bg-muted/10 overflow-hidden">
                                        <div className="flex items-start justify-between gap-2 px-3 py-2.5 border-b bg-muted/20">
                                            <p className="text-xs font-medium leading-snug flex-1">
                                                <span className="text-muted-foreground mr-1">{sq.q_index + 1}.</span>
                                                {sq.question_text}
                                            </p>
                                            {sq.answered
                                                ? <ScoreChip score={sq.score} />
                                                : <Badge variant="outline" className="text-[10px] shrink-0">Javobsiz</Badge>
                                            }
                                        </div>
                                        <div className="px-3 py-2.5">
                                            <AnswerRows answers={sq.answers} scores={sq.scores} selected={sq.selected_label} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

// ── Vaziyat step detail ───────────────────────────────────────────────────────

function VaziyatStepDetail({ step }: { step: DetailStep }) {
    const [expanded, setExpanded] = useState<Set<number>>(new Set([0]))
    const items = step.items as VaziyatItem[]

    const toggle = (i: number) => {
        setExpanded((prev) => {
            const s = new Set(prev)
            s.has(i) ? s.delete(i) : s.add(i)
            return s
        })
    }

    return (
        <div className="flex flex-col gap-3">
            {items.map((item, si) => {
                const isOpen = expanded.has(si)
                return (
                    <div key={item.situation_id} className="rounded-xl border bg-card overflow-hidden">
                        {/* Situation header */}
                        <button
                            onClick={() => toggle(si)}
                            className="w-full flex items-start justify-between gap-3 px-4 py-3 border-b bg-violet-500/5 text-left hover:bg-violet-500/8 transition-colors"
                        >
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <Badge variant="outline" className="text-[10px] text-violet-600 border-violet-500/30">
                                        {item.situation_type === "kompetensiya_1" ? "1-Kompetensiya" : "2-Kompetensiya"}
                                    </Badge>
                                    <span className="text-xs text-muted-foreground">{si + 1}-vaziyat</span>
                                </div>
                                <p className="text-xs leading-relaxed text-foreground line-clamp-2">{item.vaziyat_text}</p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 mt-1">
                                <ScoreChip score={item.case_score} />
                                {isOpen ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                            </div>
                        </button>

                        {isOpen && (
                            <div className="px-4 py-3 flex flex-col gap-3">
                                {item.sub_questions.map((sq) => (
                                    <div key={sq.q_index} className="rounded-lg border bg-muted/10 overflow-hidden">
                                        {/* Sub-vaziyat */}
                                        {sq.sub_vaziyat_text && (
                                            <div className="px-3 py-2 border-b bg-violet-500/5">
                                                <p className="text-[10px] font-semibold uppercase tracking-widest text-violet-600 mb-1">Sub-vaziyat</p>
                                                <p className="text-xs leading-relaxed">{sq.sub_vaziyat_text}</p>
                                            </div>
                                        )}
                                        <div className="flex items-start justify-between gap-2 px-3 py-2.5 border-b bg-muted/20">
                                            <p className="text-xs font-medium leading-snug flex-1">
                                                <span className="text-muted-foreground mr-1">{sq.q_index + 1}.</span>
                                                {sq.question_text}
                                            </p>
                                            {sq.answered
                                                ? <ScoreChip score={sq.score} />
                                                : <Badge variant="outline" className="text-[10px] shrink-0">Javobsiz</Badge>
                                            }
                                        </div>
                                        <div className="px-3 py-2.5">
                                            <AnswerRows answers={sq.answers} scores={sq.scores} selected={sq.selected_label} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )
            })}
        </div>
    )
}

// ── Participant detail Sheet ───────────────────────────────────────────────────

function ParticipantSheet({
    participant, assignmentId, open, onOpenChange,
}: {
    participant: ParticipantResult | null
    assignmentId: string
    open: boolean
    onOpenChange: (v: boolean) => void
}) {
    const [detail, setDetail] = useState<ParticipantDetail | null>(null)
    const [loading, setLoading] = useState(false)
    const [stepIdx, setStepIdx] = useState(0)

    useEffect(() => {
        if (!open || !participant || participant.status === "topshirilmagan") return
        setDetail(null)
        setStepIdx(0)
        setLoading(true)
        axiosClient
            .get(`/api/test-assignments/${assignmentId}/results/${participant.participant_id}`)
            .then((r) => setDetail(r.data.data))
            .catch(() => toast.error("Natijalar yuklanmadi"))
            .finally(() => setLoading(false))
    }, [open, participant, assignmentId])

    if (!participant) return null

    const curStep = detail?.steps[stepIdx]
    const initials = getInitials(participant.full_name_lat || participant.pinfl)
    const colorCls = AVATAR_COLORS[(parseInt(participant.pinfl.slice(-1)) || 0) % AVATAR_COLORS.length]

    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent className="w-full sm:max-w-2xl overflow-y-auto flex flex-col gap-0 p-0">
                {/* Header */}
                <SheetHeader className="px-6 py-5 border-b shrink-0">
                    <div className="flex items-center gap-3">
                        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold text-sm", colorCls)}>
                            {initials}
                        </div>
                        <div className="min-w-0 flex-1">
                            <SheetTitle className="text-base truncate">{participant.full_name_lat}</SheetTitle>
                            <SheetDescription className="text-[11px] font-mono">
                                {participant.pinfl} · {participant.document}
                            </SheetDescription>
                        </div>
                        {participant.total_score !== null && (
                            <div className="shrink-0 text-right">
                                <p className="text-2xl font-bold">{participant.total_score}</p>
                                <p className="text-[10px] text-muted-foreground">jami ball</p>
                            </div>
                        )}
                    </div>

                    {/* Meta */}
                    {participant.completed_at && (
                        <div className="flex items-center gap-4 text-xs text-muted-foreground mt-2">
                            <span className="flex items-center gap-1">
                                <Clock className="h-3 w-3" />
                                Boshlandi: {fmtDT(participant.started_at!)}
                            </span>
                            <span className="flex items-center gap-1">
                                <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                                Yakunlandi: {fmtDT(participant.completed_at)}
                            </span>
                        </div>
                    )}
                </SheetHeader>

                {participant.status === "topshirilmagan" ? (
                    <div className="flex flex-col items-center justify-center flex-1 gap-3 text-center p-8">
                        <Minus className="h-10 w-10 text-muted-foreground" />
                        <p className="font-semibold">Test topshirilmagan</p>
                        <p className="text-sm text-muted-foreground">Bu ishtirokchi testni hali boshlamagan</p>
                    </div>
                ) : loading ? (
                    <div className="flex flex-col gap-4 p-6">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="rounded-xl border p-4 flex flex-col gap-2">
                                <Skeleton className="h-4 w-full" />
                                <Skeleton className="h-4 w-3/4" />
                                <Skeleton className="h-8 w-full" />
                            </div>
                        ))}
                    </div>
                ) : detail ? (
                    <div className="flex flex-col flex-1 overflow-hidden">
                        {/* Step tabs */}
                        {detail.steps.length > 1 && (
                            <div className="flex gap-1 px-6 py-3 border-b bg-muted/30 shrink-0 overflow-x-auto">
                                {detail.steps.map((s, i) => {
                                    const cfg = TYPE_CFG[s.test_type]
                                    const Icon = cfg.icon
                                    return (
                                        <button
                                            key={i}
                                            onClick={() => setStepIdx(i)}
                                            className={cn(
                                                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-all",
                                                stepIdx === i
                                                    ? "bg-background shadow-sm text-foreground border"
                                                    : "text-muted-foreground hover:text-foreground"
                                            )}
                                        >
                                            <Icon className={cn("h-3.5 w-3.5", cfg.color)} />
                                            {s.test_name || s.test_type}
                                            <span className="ml-1 font-bold text-foreground">{s.total_score}</span>
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        {/* Step summary strip */}
                        {curStep && (
                            <div className="flex items-center gap-4 px-6 py-3 border-b bg-card shrink-0 text-xs text-muted-foreground">
                                <span className="flex items-center gap-1">
                                    <BarChart3 className="h-3.5 w-3.5" />
                                    Ball: <span className="font-bold text-foreground ml-0.5">{curStep.total_score}</span>
                                </span>
                                <span className="flex items-center gap-1">
                                    <Clock className="h-3.5 w-3.5" />
                                    Vaqt: <span className="font-bold text-foreground ml-0.5">{fmtTime(curStep.time_spent_seconds)}</span>
                                </span>
                                <span>
                                    Javoblangan: <span className="font-bold text-foreground">{curStep.items.filter((it: any) => {
                                        if ('answered' in it) return it.answered
                                        if ('sub_questions' in it) return it.sub_questions.some((q: any) => q.answered)
                                        return false
                                    }).length}</span>
                                </span>
                                {!curStep.is_completed && (
                                    <Badge variant="outline" className="text-[10px] text-amber-600 border-amber-500/30 ml-auto">
                                        To'liq topshirilmagan
                                    </Badge>
                                )}
                            </div>
                        )}

                        {/* Detail content */}
                        <div className="flex-1 overflow-y-auto px-6 py-4">
                            {curStep?.test_type === "oddiy" && <OddiyStepDetail step={curStep} />}
                            {curStep?.test_type === "keysli" && <KeysliStepDetail step={curStep} />}
                            {curStep?.test_type === "keysli-vaziyat" && <VaziyatStepDetail step={curStep} />}
                        </div>
                    </div>
                ) : null}
            </SheetContent>
        </Sheet>
    )
}

// ── Skeleton ──────────────────────────────────────────────────────────────────

function RowSkeleton() {
    return (
        <TableRow>
            <TableCell className="pl-6">
                <div className="flex items-center gap-2.5">
                    <Skeleton className="h-8 w-8 rounded-full shrink-0" />
                    <div className="flex flex-col gap-1"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-24" /></div>
                </div>
            </TableCell>
            <TableCell className="hidden sm:table-cell"><Skeleton className="h-3 w-28 font-mono" /></TableCell>
            <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
            <TableCell className="hidden md:table-cell"><Skeleton className="h-5 w-14 rounded-md" /></TableCell>
            <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-16" /></TableCell>
            <TableCell className="pr-6"><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
        </TableRow>
    )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function AssignmentResultsPage() {
    const params = useParams()
    const router = useRouter()
    const assignmentId = params.id as string

    const [assignment, setAssignment] = useState<AssignmentInfo | null>(null)
    const [stats, setStats] = useState<Stats | null>(null)
    const [results, setResults] = useState<ParticipantResult[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState(false)

    const [selectedP, setSelectedP] = useState<ParticipantResult | null>(null)
    const [sheetOpen, setSheetOpen] = useState(false)

    const fetchResults = useCallback(async () => {
        setLoading(true); setError(false)
        try {
            const res = await axiosClient.get(`/api/test-assignments/${assignmentId}/results`)
            setAssignment(res.data.assignment)
            setStats(res.data.stats)
            setResults(res.data.data)
        } catch {
            setError(true)
            toast.error("Natijalar yuklanmadi")
        } finally { setLoading(false) }
    }, [assignmentId])

    useEffect(() => { fetchResults() }, [fetchResults])

    const submitted = results.filter((r) => r.status === "topshirilgan")
    const maxScore = submitted.length > 0 ? Math.max(...submitted.map((r) => r.total_score ?? 0)) : 0

    return (
        <div className="flex flex-col gap-6">
            {/* Header */}
            <div className="flex items-start gap-3">
                <Button variant="ghost" size="icon" className="h-9 w-9 shrink-0 mt-0.5" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4" />
                </Button>
                <div className="flex-1 min-w-0">
                    {loading ? (
                        <>
                            <Skeleton className="h-7 w-64 mb-1" />
                            <Skeleton className="h-4 w-40" />
                        </>
                    ) : (
                        <>
                            <h1 className="text-2xl font-bold tracking-tight truncate">{assignment?.name}</h1>
                            <p className="text-sm text-muted-foreground mt-0.5">
                                {assignment?.group_name} · Natijalar
                            </p>
                        </>
                    )}
                </div>
                <Button variant="outline" size="sm" className="gap-2 shrink-0" onClick={fetchResults} disabled={loading}>
                    <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
                    Yangilash
                </Button>
            </div>

            {/* Stats */}
            {stats && (
                <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
                    {[
                        { label: "Jami", value: stats.total, icon: Users, bg: "bg-muted", cl: "text-muted-foreground" },
                        { label: "Topshirdi", value: stats.submitted, icon: CheckCircle2, bg: "bg-emerald-500/10", cl: "text-emerald-600" },
                        { label: "Kutilmoqda", value: stats.pending, icon: Clock, bg: "bg-amber-500/10", cl: "text-amber-600" },
                        { label: "O'rt. ball", value: stats.avg_score, icon: Trophy, bg: "bg-blue-500/10", cl: "text-blue-600" },
                    ].map(({ label, value, icon: Icon, bg, cl }) => (
                        <div key={label} className="rounded-lg border bg-card p-4 flex items-center gap-3">
                            <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg", bg)}>
                                <Icon className={cn("h-4 w-4", cl)} />
                            </div>
                            <div>
                                <p className="text-xs text-muted-foreground">{label}</p>
                                <p className="text-xl font-bold">{value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Progress bar */}
            {stats && stats.total > 0 && (
                <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground w-20 text-right">
                        {stats.submitted}/{stats.total}
                    </span>
                    <Progress value={(stats.submitted / stats.total) * 100} className="h-2 flex-1" />
                    <span className="text-xs font-semibold w-10">
                        {Math.round((stats.submitted / stats.total) * 100)}%
                    </span>
                </div>
            )}

            {/* Table */}
            <div className="rounded-lg border bg-card">
                <Table>
                    <TableHeader>
                        <TableRow className="hover:bg-transparent">
                            <TableHead className="pl-6 font-semibold">Ishtirokchi</TableHead>
                            <TableHead className="hidden sm:table-cell font-semibold">PINFL</TableHead>
                            <TableHead className="font-semibold">Holat</TableHead>
                            <TableHead className="hidden md:table-cell font-semibold">Jami ball</TableHead>
                            <TableHead className="hidden lg:table-cell font-semibold">Vaqt</TableHead>
                            <TableHead className="pr-6 font-semibold text-right w-20">Batafsil</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            Array.from({ length: 5 }).map((_, i) => <RowSkeleton key={i} />)
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center">
                                    <div className="flex flex-col items-center gap-2">
                                        <p className="text-sm text-muted-foreground">Yuklanmadi</p>
                                        <Button variant="outline" size="sm" onClick={fetchResults} className="gap-2">
                                            <RefreshCw className="h-3.5 w-3.5" /> Qayta
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ) : results.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                                    Ishtirokchilar yo'q
                                </TableCell>
                            </TableRow>
                        ) : (
                            results
                                .sort((a, b) => (b.total_score ?? -Infinity) - (a.total_score ?? -Infinity))
                                .map((r, rank) => {
                                    const ini = getInitials(r.full_name_lat || r.pinfl)
                                    const clr = AVATAR_COLORS[(parseInt(r.pinfl.slice(-1)) || 0) % AVATAR_COLORS.length]
                                    const totalTime = r.steps.reduce((s, st) => s + st.time_spent_seconds, 0)

                                    return (
                                        <TableRow key={r.participant_id} className="hover:bg-muted/40">
                                            {/* Name */}
                                            <TableCell className="pl-6">
                                                <div className="flex items-center gap-2.5">
                                                    {/* Rank */}
                                                    {r.status === "topshirilgan" && (
                                                        <span className={cn(
                                                            "text-xs font-bold tabular-nums w-5 shrink-0 text-center",
                                                            rank === 0 ? "text-amber-500"
                                                                : rank === 1 ? "text-slate-500"
                                                                    : rank === 2 ? "text-orange-600"
                                                                        : "text-muted-foreground"
                                                        )}>
                                                            {rank === 0 ? "🥇" : rank === 1 ? "🥈" : rank === 2 ? "🥉" : `${rank + 1}.`}
                                                        </span>
                                                    )}
                                                    <div className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold", clr)}>
                                                        {ini}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-medium truncate leading-tight">{r.full_name_lat || "—"}</p>
                                                        <p className="text-[11px] text-muted-foreground truncate">{r.full_name_cyr}</p>
                                                    </div>
                                                </div>
                                            </TableCell>

                                            {/* PINFL */}
                                            <TableCell className="hidden sm:table-cell">
                                                <span className="font-mono text-xs text-muted-foreground tabular-nums">{r.pinfl}</span>
                                            </TableCell>

                                            {/* Status */}
                                            <TableCell>
                                                <Badge
                                                    variant={
                                                        r.status === "topshirilgan" ? "default"
                                                            : r.status === "davom_etmoqda" ? "outline"
                                                                : "secondary"
                                                    }
                                                    className={cn(
                                                        "gap-1.5 text-[11px]",
                                                        r.status === "topshirilmagan" && "text-muted-foreground"
                                                    )}
                                                >
                                                    <span className={cn(
                                                        "inline-block w-1.5 h-1.5 rounded-full shrink-0",
                                                        r.status === "topshirilgan" ? "bg-emerald-400"
                                                            : r.status === "davom_etmoqda" ? "bg-blue-400"
                                                                : "bg-slate-400"
                                                    )} />
                                                    {r.status === "topshirilgan" ? "Topshirilgan"
                                                        : r.status === "davom_etmoqda" ? "Davom etmoqda"
                                                            : "Topshirilmagan"}
                                                </Badge>
                                            </TableCell>

                                            {/* Score */}
                                            <TableCell className="hidden md:table-cell">
                                                {r.total_score !== null ? (
                                                    <div className="flex items-center gap-2">
                                                        <span className={cn(
                                                            "text-sm font-bold tabular-nums",
                                                            r.total_score === maxScore && maxScore > 0 ? "text-amber-600" : ""
                                                        )}>
                                                            {r.total_score}
                                                        </span>
                                                        {r.status === "topshirilgan" && maxScore > 0 && (
                                                            <div className="flex items-center gap-1 flex-1 max-w-[80px]">
                                                                <Progress
                                                                    value={(r.total_score / maxScore) * 100}
                                                                    className="h-1.5 flex-1"
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground text-sm">—</span>
                                                )}
                                            </TableCell>

                                            {/* Time */}
                                            <TableCell className="hidden lg:table-cell text-xs text-muted-foreground tabular-nums">
                                                {totalTime > 0 ? fmtTime(totalTime) : "—"}
                                            </TableCell>

                                            {/* Detail */}
                                            <TableCell className="pr-6">
                                                <Button
                                                    variant="outline" size="sm"
                                                    className="ml-auto gap-1.5 h-7 text-xs"
                                                    onClick={() => { setSelectedP(r); setSheetOpen(true) }}
                                                >
                                                    <Eye className="h-3.5 w-3.5" />
                                                    Ko'rish
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Participant detail sheet */}
            <ParticipantSheet
                participant={selectedP}
                assignmentId={assignmentId}
                open={sheetOpen}
                onOpenChange={setSheetOpen}
            />
        </div>
    )
}