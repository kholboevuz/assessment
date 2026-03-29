"use client"

import {
    useState, useEffect, useCallback,
    useRef, useMemo,
} from "react"
import { useParams, useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription,
    AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    CheckCircle2, Clock, ChevronLeft, ChevronRight,
    AlertTriangle, Loader2, ListChecks, BookOpenCheck,
    BrainCircuit, Trophy,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import axiosClient from "@/http/axios"


// ── Types ─────────────────────────────────────────────────────────────────────

type TestType = "oddiy" | "keysli" | "keysli-vaziyat"

interface Answer { text: string; value: string }
interface StepInfo { step_index: number; test_type: TestType; test_name: string; duration_seconds: number; is_completed: boolean }

// Oddiy
interface OddiyQuestion { q_id: string; text: string; answers: Answer[]; selected_value: string | null }
interface OddiyData { test_type: "oddiy"; questions: OddiyQuestion[]; duration_seconds: number; test_name: string }

// Keysli
interface KeysliQ { q_index: number; text: string; answers: Answer[]; is_answered: boolean; selected_value: string | null }
interface KeysliCase { case_id: string; case_type: string; keys_text: string; questions: KeysliQ[] }
interface KeysliData { test_type: "keysli"; cases: KeysliCase[]; duration_seconds: number; test_name: string }

// Keysli-vaziyat
interface VaziyatQ { q_index: number; sub_vaziyat_text: string; question_text: string; answers: Answer[]; is_answered: boolean; selected_value: string | null }
interface Situation { situation_id: string; situation_type: string; vaziyat_text: string; sub_questions: VaziyatQ[] }
interface VaziyatData { test_type: "keysli-vaziyat"; situations: Situation[]; duration_seconds: number; test_name: string }

type StepData = OddiyData | KeysliData | VaziyatData

// ── Constants ─────────────────────────────────────────────────────────────────

const TYPE_ICON: Record<TestType, React.ElementType> = {
    "oddiy": ListChecks,
    "keysli": BookOpenCheck,
    "keysli-vaziyat": BrainCircuit,
}

const TYPE_COLOR: Record<TestType, string> = {
    "oddiy": "text-blue-600",
    "keysli": "text-amber-600",
    "keysli-vaziyat": "text-violet-600",
}

const LABELS = ["A", "B", "C", "D", "E"]

function fmtTime(s: number) {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
}

// ── Timer ─────────────────────────────────────────────────────────────────────

function useTimer(initialSeconds: number, active: boolean, onExpire: () => void) {
    const [seconds, setSeconds] = useState(initialSeconds)
    const expiredRef = useRef(false)

    useEffect(() => {
        setSeconds(initialSeconds)
        expiredRef.current = false
    }, [initialSeconds])

    useEffect(() => {
        if (!active || seconds <= 0 || expiredRef.current) return
        if (seconds === 0) { expiredRef.current = true; onExpire(); return }
        const t = setInterval(() => {
            setSeconds((s) => {
                if (s <= 1) { clearInterval(t); if (!expiredRef.current) { expiredRef.current = true; onExpire() } return 0 }
                return s - 1
            })
        }, 1000)
        return () => clearInterval(t)
    }, [active, onExpire, seconds])

    return seconds
}

// ── Step bar ──────────────────────────────────────────────────────────────────

function StepBar({ steps, current }: { steps: StepInfo[]; current: number }) {
    return (
        <div className="flex items-center gap-1">
            {steps.map((s, i) => {
                const Icon = TYPE_ICON[s.test_type]
                const isDone = s.is_completed
                const isNow = i === current && !isDone
                const color = TYPE_COLOR[s.test_type]
                return (
                    <div key={i} className="flex items-center gap-1">
                        <div className={cn(
                            "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all",
                            isDone ? "bg-emerald-500/15 text-emerald-600"
                                : isNow ? "bg-primary text-primary-foreground shadow-sm"
                                    : "bg-muted text-muted-foreground"
                        )}>
                            {isDone
                                ? <CheckCircle2 className="h-3.5 w-3.5" />
                                : <Icon className={cn("h-3.5 w-3.5", isNow ? "text-primary-foreground" : color)} />
                            }
                            <span className="hidden sm:inline">{s.test_name || s.test_type}</span>
                            <span className="sm:hidden">{i + 1}</span>
                        </div>
                        {i < steps.length - 1 && (
                            <div className={cn("h-px w-4 transition-colors", isDone ? "bg-emerald-400" : "bg-border")} />
                        )}
                    </div>
                )
            })}
        </div>
    )
}

// ── Answer option ─────────────────────────────────────────────────────────────

function AnswerOption({
    label, text, selected, locked, onClick,
}: {
    label: string; text: string; selected: boolean; locked: boolean; onClick: () => void
}) {
    return (
        <button
            onClick={onClick}
            disabled={locked && !selected}
            className={cn(
                "w-full flex items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all",
                "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                selected
                    ? "border-primary bg-primary/8 shadow-sm"
                    : locked
                        ? "border-border bg-muted/30 cursor-not-allowed opacity-60"
                        : "border-border hover:border-primary/40 hover:bg-muted/30"
            )}
        >
            <span className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors",
                selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
            )}>
                {label}
            </span>
            <span className="flex-1 min-w-0 text-sm leading-relaxed pt-0.5 break-words">{text}</span>
        </button>
    )
}

// ── Oddiy test section ────────────────────────────────────────────────────────

function OddiySection({
    data, sessionId, stepIndex, onComplete,
}: {
    data: OddiyData
    sessionId: string
    stepIndex: number
    onComplete: (timeSpent: number) => void
}) {
    const [qIdx, setQIdx] = useState(0)
    const [answers, setAnswers] = useState<Record<string, string>>(() => {
        const init: Record<string, string> = {}
        data.questions.forEach((q) => { if (q.selected_value) init[q.q_id] = q.selected_value })
        return init
    })
    const [saving, setSaving] = useState(false)
    const [finishDlg, setFinishDlg] = useState(false)
    const startRef = useRef(Date.now())

    const q = data.questions[qIdx]
    const answered = Object.keys(answers).length
    const total = data.questions.length
    const selectedVal = answers[q?.q_id ?? ""] ?? null

    const handleSelect = async (value: string) => {
        if (!q) return
        setAnswers((p) => ({ ...p, [q.q_id]: value }))
        setSaving(true)
        try {
            await axiosClient.patch(`/api/user/test-sessions/${sessionId}`, {
                action: "answer",
                step_index: stepIndex,
                ref_id: q.q_id,
                q_index: 0,
                answer_value: value,
            })
        } catch { toast.error("Javob saqlanmadi") }
        finally { setSaving(false) }
    }

    const handleFinish = () => {
        const spent = Math.round((Date.now() - startRef.current) / 1000)
        onComplete(spent)
    }

    const timerExpire = useCallback(() => { setFinishDlg(true) }, [])
    const seconds = useTimer(data.duration_seconds, true, timerExpire)
    const danger = seconds < 120

    return (
        <div className="flex flex-col h-full">
            {/* Top bar */}
            <div className="flex items-center justify-between px-6 py-3 border-b bg-card/50">
                <span className="text-sm text-muted-foreground">
                    Savol <span className="font-bold text-foreground">{qIdx + 1}</span> / {total}
                    <span className="ml-2 text-xs">({answered} ta javoblangan)</span>
                </span>
                <div className="flex items-center gap-3">
                    <div className={cn(
                        "flex items-center gap-1.5 font-mono text-sm font-bold px-3 py-1 rounded-lg",
                        danger ? "bg-red-500/10 text-red-600" : "bg-muted text-foreground"
                    )}>
                        <Clock className="h-3.5 w-3.5" />
                        {fmtTime(seconds)}
                    </div>
                    <Button
                        size="sm" variant="outline"
                        className="gap-1.5 text-xs border-amber-500/50 text-amber-600 hover:bg-amber-500/10"
                        onClick={() => setFinishDlg(true)}
                    >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Yakunlash
                    </Button>
                </div>
            </div>

            {/* Progress */}
            <Progress value={(answered / total) * 100} className="h-1 rounded-none" />

            {/* Question */}
            <div className="flex-1 overflow-y-auto px-6 py-6 max-w-3xl mx-auto w-full">
                {q && (
                    <div className="flex flex-col gap-5">
                        {/* Question text */}
                        <div className="rounded-xl border bg-card p-5">
                            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground mb-3">
                                {qIdx + 1}-savol
                            </p>
                            <p className="text-base leading-relaxed text-foreground">{q.text}</p>
                        </div>

                        {/* Answers */}
                        <div className="flex flex-col gap-2.5">
                            {q.answers.map((a, ai) => (
                                <AnswerOption
                                    key={a.value}
                                    label={LABELS[ai]}
                                    text={a.text}
                                    selected={selectedVal === a.value}
                                    locked={false}
                                    onClick={() => handleSelect(a.value)}
                                />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <div className="border-t bg-card/50 px-6 py-4 flex items-center justify-between">
                <Button
                    variant="outline" size="sm"
                    disabled={qIdx === 0}
                    onClick={() => setQIdx((i) => i - 1)}
                    className="gap-1.5"
                >
                    <ChevronLeft className="h-4 w-4" /> Orqaga
                </Button>

                {/* Mini map */}
                <div className="flex items-center gap-1 flex-wrap max-w-xs justify-center">
                    {data.questions.slice(Math.max(0, qIdx - 4), qIdx + 5).map((q2, i) => {
                        const realIdx = Math.max(0, qIdx - 4) + i
                        return (
                            <button
                                key={q2.q_id}
                                onClick={() => setQIdx(realIdx)}
                                className={cn(
                                    "h-6 w-6 rounded text-[10px] font-medium transition-all",
                                    realIdx === qIdx ? "bg-primary text-primary-foreground"
                                        : answers[q2.q_id] ? "bg-emerald-500/20 text-emerald-700 border border-emerald-500/30"
                                            : "bg-muted text-muted-foreground"
                                )}
                            >
                                {realIdx + 1}
                            </button>
                        )
                    })}
                </div>

                {qIdx < total - 1 ? (
                    <Button
                        size="sm"
                        onClick={() => setQIdx((i) => i + 1)}
                        className="gap-1.5"
                    >
                        Keyingi <ChevronRight className="h-4 w-4" />
                    </Button>
                ) : (
                    <Button
                        size="sm"
                        className="gap-1.5 bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => setFinishDlg(true)}
                    >
                        <CheckCircle2 className="h-4 w-4" /> Yakunlash
                    </Button>
                )}
            </div>

            {/* Finish dialog */}
            <AlertDialog open={finishDlg} onOpenChange={setFinishDlg}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Bosqichni yakunlash</AlertDialogTitle>
                        <AlertDialogDescription>
                            {answered} ta savol javoblandi, {total - answered} ta javobsiz qolgan.
                            Yakunlashni tasdiqlaysizmi?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Davom ettirish</AlertDialogCancel>
                        <AlertDialogAction onClick={handleFinish}>Yakunlash</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

// ── Keysli section ────────────────────────────────────────────────────────────

function KeysliSection({
    data, sessionId, stepIndex, onComplete,
}: {
    data: KeysliData | VaziyatData
    sessionId: string
    stepIndex: number
    onComplete: (timeSpent: number) => void
}) {
    const isVaziyat = data.test_type === "keysli-vaziyat"
    const items = isVaziyat
        ? (data as VaziyatData).situations
        : (data as KeysliData).cases

    // Flat list of all (item_index, q_index) pairs
    const flatList = useMemo(() => {
        const list: { itemIdx: number; qIdx: number }[] = []
        items.forEach((item, itemIdx) => {
            const qs = isVaziyat
                ? (item as Situation).sub_questions
                : (item as KeysliCase).questions
            qs.forEach((_: unknown, qIdx: number) => list.push({ itemIdx, qIdx }))
        })
        return list
    }, [items, isVaziyat])

    const total = flatList.length

    // Current position
    const [pos, setPos] = useState(() => {
        // Find first unanswered
        for (let i = 0; i < flatList.length; i++) {
            const { itemIdx, qIdx } = flatList[i]
            const item = items[itemIdx]
            const q = isVaziyat
                ? (item as Situation).sub_questions[qIdx]
                : (item as KeysliCase).questions[qIdx]
            if (!q.is_answered && !q.selected_value) return i
        }
        return 0
    })

    // Local answered state
    const [answered, setAnswered] = useState<Record<string, string>>(() => {
        const init: Record<string, string> = {}
        items.forEach((item, itemIdx) => {
            const qs = isVaziyat
                ? (item as Situation).sub_questions
                : (item as KeysliCase).questions
            qs.forEach((q: { is_answered: boolean; selected_value: string | null }, qIdx) => {
                if (q.selected_value || q.is_answered) {
                    init[`${itemIdx}:${qIdx}`] = q.selected_value ?? ""
                }
            })
        })
        return init
    })

    const [selectedNow, setSelectedNow] = useState<string | null>(null)
    const [locking, setLocking] = useState(false)
    const [finishDlg, setFinishDlg] = useState(false)
    const startRef = useRef(Date.now())

    const { itemIdx, qIdx } = flatList[pos] ?? { itemIdx: 0, qIdx: 0 }
    const currentItem = items[itemIdx]
    const currentQ = isVaziyat
        ? (currentItem as Situation).sub_questions[qIdx]
        : (currentItem as KeysliCase).questions[qIdx]

    const answeredCount = Object.keys(answered).length
    const isLocked = `${itemIdx}:${qIdx}` in answered

    const handleSelect = (value: string) => {
        if (isLocked || locking) return
        setSelectedNow(value)
    }

    const handleNext = async () => {
        if (!selectedNow && !isLocked) return
        if (!isLocked && selectedNow) {
            setLocking(true)
            const refId = isVaziyat
                ? (currentItem as Situation).situation_id
                : (currentItem as KeysliCase).case_id
            try {
                await axiosClient.patch(`/api/user/test-sessions/${sessionId}`, {
                    action: "answer",
                    step_index: stepIndex,
                    ref_id: refId,
                    q_index: qIdx,
                    answer_value: selectedNow,
                })
                setAnswered((p) => ({ ...p, [`${itemIdx}:${qIdx}`]: selectedNow }))
                setSelectedNow(null)
            } catch { toast.error("Javob saqlanmadi") }
            finally { setLocking(false) }
        }
        // Move to next
        if (pos < total - 1) setPos((p) => p + 1)
        else setFinishDlg(true)
    }

    const timerExpire = useCallback(() => { setFinishDlg(true) }, [])
    const seconds = useTimer(data.duration_seconds, true, timerExpire)
    const danger = seconds < 120

    const handleFinish = () => {
        const spent = Math.round((Date.now() - startRef.current) / 1000)
        onComplete(spent)
    }

    // Left panel content
    const keysText = isVaziyat
        ? (currentItem as Situation).vaziyat_text
        : (currentItem as KeysliCase).keys_text

    const subVaziyatText = isVaziyat
        ? (currentQ as VaziyatQ).sub_vaziyat_text
        : null

    const qText = isVaziyat
        ? (currentQ as VaziyatQ).question_text
        : (currentQ as KeysliQ).text

    const qAnswers = currentQ?.answers ?? []

    const displaySelected = isLocked
        ? answered[`${itemIdx}:${qIdx}`]
        : selectedNow

    const canGoNext = isLocked || selectedNow !== null

    return (
        <div className="flex flex-col h-full overflow-hidden">
            {/* Top bar */}
            <div className="flex items-center justify-between px-6 py-3 border-b bg-card/50 shrink-0">
                <span className="text-sm text-muted-foreground">
                    <span className="font-bold text-foreground">{answeredCount}</span> / {total} javoblandi
                </span>
                <div className="flex items-center gap-3">
                    <div className={cn(
                        "flex items-center gap-1.5 font-mono text-sm font-bold px-3 py-1 rounded-lg",
                        danger ? "bg-red-500/10 text-red-600" : "bg-muted text-foreground"
                    )}>
                        <Clock className="h-3.5 w-3.5" />
                        {fmtTime(seconds)}
                    </div>
                    <Button
                        size="sm" variant="outline"
                        className="gap-1.5 text-xs border-amber-500/50 text-amber-600 hover:bg-amber-500/10"
                        onClick={() => setFinishDlg(true)}
                    >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Yakunlash
                    </Button>
                </div>
            </div>
            <Progress value={(answeredCount / total) * 100} className="h-1 rounded-none shrink-0" />

            {/* Split screen */}
            <div className="flex flex-1 overflow-hidden">
                {/* Left: Keys */}
                <div className="w-2/5 border-r overflow-y-auto p-5 bg-muted/20 shrink-0">
                    <div className="mb-3">
                        <Badge variant="outline" className="text-[10px] font-semibold mb-2">
                            {isVaziyat ? "Asosiy vaziyat" : "Keys"}
                        </Badge>
                        <p className="text-sm leading-relaxed text-foreground">{keysText}</p>
                    </div>
                </div>

                {/* Right: Question */}
                <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
                    {/* Sub-vaziyat (for vaziyat type) */}
                    {subVaziyatText && (
                        <div className="rounded-lg border border-violet-500/20 bg-violet-500/5 p-4">
                            <p className="text-[10px] font-semibold uppercase tracking-widest text-violet-600 mb-2">
                                Sub-vaziyat
                            </p>
                            <p className="text-sm leading-relaxed">{subVaziyatText}</p>
                        </div>
                    )}

                    {/* Question text */}
                    <div className="rounded-xl border bg-card p-4">
                        <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                            {pos + 1}-savol ({itemIdx + 1}-keys, {qIdx + 1}-sub-savol)
                        </p>
                        <p className="text-sm leading-relaxed font-medium">{qText}</p>
                    </div>

                    {/* Answers */}
                    <div className="flex flex-col gap-2">
                        {qAnswers.map((a: Answer, ai: number) => (
                            <AnswerOption
                                key={a.value}
                                label={LABELS[ai]}
                                text={a.text}
                                selected={displaySelected === a.value}
                                locked={isLocked}
                                onClick={() => handleSelect(a.value)}
                            />
                        ))}
                    </div>

                    {/* Next button */}
                    <div className="flex justify-end mt-2">
                        <Button
                            onClick={handleNext}
                            disabled={!canGoNext || locking}
                            className="gap-2"
                        >
                            {locking && <Loader2 className="h-4 w-4 animate-spin" />}
                            {pos < total - 1 ? (
                                <><ChevronRight className="h-4 w-4" />Keyingi savol</>
                            ) : (
                                <><CheckCircle2 className="h-4 w-4" />Yakunlash</>
                            )}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Finish dialog */}
            <AlertDialog open={finishDlg} onOpenChange={setFinishDlg}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Bosqichni yakunlash</AlertDialogTitle>
                        <AlertDialogDescription>
                            {answeredCount} ta savol javoblandi, {total - answeredCount} ta javobsiz.
                            Javoblanmagan savollar o'tkazib yuboriladi.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Davom ettirish</AlertDialogCancel>
                        <AlertDialogAction onClick={handleFinish}>Yakunlash</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}

// ── Between steps screen ──────────────────────────────────────────────────────

function BetweenSteps({
    completedStep, nextStep, onStart,
}: {
    completedStep: StepInfo
    nextStep: StepInfo
    onStart: () => void
}) {
    const NextIcon = TYPE_ICON[nextStep.test_type]
    const nextColor = TYPE_COLOR[nextStep.test_type]

    return (
        <div className="flex flex-col items-center justify-center h-full gap-8 px-6">
            <div className="flex flex-col items-center gap-4 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15">
                    <CheckCircle2 className="h-10 w-10 text-emerald-600" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold">
                        {completedStep.test_name || completedStep.test_type} yakunlandi!
                    </h2>
                    <p className="text-muted-foreground mt-1">Keyingi bosqichga o'tishga tayyor bo'ling</p>
                </div>
            </div>

            <div className="rounded-xl border bg-card p-6 w-full max-w-sm flex flex-col items-center gap-4">
                <div className={cn(
                    "flex h-14 w-14 items-center justify-center rounded-xl",
                    nextStep.test_type === "oddiy" ? "bg-blue-500/10"
                        : nextStep.test_type === "keysli" ? "bg-amber-500/10"
                            : "bg-violet-500/10"
                )}>
                    <NextIcon className={cn("h-7 w-7", nextColor)} />
                </div>
                <div className="text-center">
                    <p className="font-semibold">{nextStep.test_name}</p>
                    <p className="text-sm text-muted-foreground mt-0.5 flex items-center gap-1 justify-center">
                        <Clock className="h-3.5 w-3.5" />
                        {nextStep.duration_seconds / 60} daqiqa
                    </p>
                </div>
                <Button className="w-full gap-2" onClick={onStart}>
                    <ChevronRight className="h-4 w-4" />
                    Bosqichni boshlash
                </Button>
            </div>
        </div>
    )
}

// ── Completed screen ──────────────────────────────────────────────────────────

function CompletedScreen() {
    const router = useRouter()
    return (
        <div className="flex flex-col items-center justify-center h-full gap-6 px-6">
            <div className="flex h-24 w-24 items-center justify-center rounded-full bg-emerald-500/15">
                <Trophy className="h-12 w-12 text-emerald-600" />
            </div>
            <div className="text-center">
                <h2 className="text-3xl font-bold">Test yakunlandi!</h2>
                <p className="text-muted-foreground mt-2 max-w-sm">
                    Barcha testlarni muvaffaqiyatli topshirdingiz. Natijalar administratorga yuborildi.
                </p>
            </div>
            <Button onClick={() => router.push("/dashboard/user")} className="gap-2">
                Bosh sahifaga qaytish
            </Button>
        </div>
    )
}

// ── Page ──────────────────────────────────────────────────────────────────────

type Phase =
    | { type: "loading" }
    | { type: "active"; stepData: StepData }
    | { type: "between"; completedIdx: number; nextIdx: number }
    | { type: "done" }

export default function TestPage() {
    const params = useParams()
    const searchParams = useSearchParams()
    const assignmentId = params.id as string
    const sessionId = searchParams.get("session") ?? ""

    const [steps, setSteps] = useState<StepInfo[]>([])
    const [currentStep, setCurrentStep] = useState(0)
    const [phase, setPhase] = useState<Phase>({ type: "loading" })
    const [completing, setCompleting] = useState(false)

    // Load step questions
    const loadStep = useCallback(async (stepIdx: number) => {
        setPhase({ type: "loading" })
        try {
            const res = await axiosClient.get(
                `/api/user/test-sessions/${sessionId}?step=${stepIdx}`
            )
            setPhase({ type: "active", stepData: res.data as StepData })
        } catch {
            toast.error("Savollar yuklanmadi")
        }
    }, [sessionId])

    // Init: load session info + first step
    useEffect(() => {
        if (!sessionId) return
        axiosClient.get(`/api/user/test-sessions?assignment_id=${assignmentId}`)
            .then((res) => {
                const s = res.data.data
                setSteps(s.steps)
                setCurrentStep(s.current_step ?? 0)

                // Check if already completed
                if (s.is_completed) {
                    setPhase({ type: "done" })
                    return
                }

                // Find current active step
                const activeIdx = (s.steps as StepInfo[]).findIndex((st) => !st.is_completed)
                const idx = activeIdx >= 0 ? activeIdx : 0
                setCurrentStep(idx)
                loadStep(idx)
            })
            .catch(() => toast.error("Sessiya yuklanmadi"))
    }, [sessionId, assignmentId, loadStep])

    // Complete a step
    const handleStepComplete = async (timeSpent: number) => {
        if (completing) return
        setCompleting(true)
        try {
            const res = await axiosClient.patch(`/api/user/test-sessions/${sessionId}`, {
                action: "complete_step",
                step_index: currentStep,
                time_spent_seconds: timeSpent,
            })

            // Update local steps
            setSteps((prev) => prev.map((s, i) =>
                i === currentStep ? { ...s, is_completed: true } : s
            ))

            if (res.data.has_next) {
                setPhase({ type: "between", completedIdx: currentStep, nextIdx: res.data.next_step })
            } else {
                // Complete all
                await axiosClient.patch(`/api/user/test-sessions/${sessionId}`, {
                    action: "complete_all",
                    step_index: currentStep,
                    time_spent_seconds: timeSpent,
                })
                setPhase({ type: "done" })
            }
        } catch {
            toast.error("Yakunlashda xato")
        } finally {
            setCompleting(false)
        }
    }

    // Start next step
    const handleStartNext = (nextIdx: number) => {
        setCurrentStep(nextIdx)
        loadStep(nextIdx)
    }

    const curStepInfo = steps[currentStep]

    return (
        <div className="fixed inset-0 z-50 bg-background flex flex-col">
            {/* Global header */}
            {phase.type !== "done" && (
                <div className="flex h-14 shrink-0 items-center justify-between gap-4 border-b bg-card px-6">
                    <div className="flex items-center gap-3">
                        {curStepInfo && (
                            <>
                                {(() => { const Icon = TYPE_ICON[curStepInfo.test_type]; return <Icon className={cn("h-4 w-4", TYPE_COLOR[curStepInfo.test_type])} /> })()}
                                <span className="font-semibold text-sm hidden sm:block">{curStepInfo.test_name}</span>
                            </>
                        )}
                    </div>

                    {steps.length > 0 && (
                        <StepBar steps={steps} current={currentStep} />
                    )}

                    <div className="flex items-center gap-2">
                        {completing && (
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Saqlanmoqda...
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Content */}
            <div className="flex-1 overflow-hidden">
                {phase.type === "loading" && (
                    <div className="flex items-center justify-center h-full gap-3">
                        <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        <span className="text-muted-foreground">Savollar yuklanmoqda...</span>
                    </div>
                )}

                {phase.type === "active" && (() => {
                    const d = phase.stepData
                    if (d.test_type === "oddiy") {
                        return (
                            <OddiySection
                                key={`oddiy-${currentStep}`}
                                data={d}
                                sessionId={sessionId}
                                stepIndex={currentStep}
                                onComplete={handleStepComplete}
                            />
                        )
                    }
                    if (d.test_type === "keysli" || d.test_type === "keysli-vaziyat") {
                        return (
                            <KeysliSection
                                key={`keysli-${currentStep}`}
                                data={d}
                                sessionId={sessionId}
                                stepIndex={currentStep}
                                onComplete={handleStepComplete}
                            />
                        )
                    }
                    return null
                })()}

                {phase.type === "between" && (
                    <BetweenSteps
                        completedStep={steps[phase.completedIdx]}
                        nextStep={steps[phase.nextIdx]}
                        onStart={() => handleStartNext(phase.nextIdx)}
                    />
                )}

                {phase.type === "done" && <CompletedScreen />}
            </div>
        </div>
    )
}