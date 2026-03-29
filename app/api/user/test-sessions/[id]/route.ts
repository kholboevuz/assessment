// app/api/user/test-sessions/[id]/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import { getSessionFromRequest } from "@/lib/session"
import TestSessionModel from "@/models/testsession"
import QuestionModel from "@/models/question-models"
import CaseQuestionModel from "@/models/question-case"
import SituationQuestionModel from "@/models/question-situation"

type Params = { params: Promise<{ id: string }> }

// ── GET /api/user/test-sessions/[id]?step=0 ──────────────────────────────────
// Berilgan step uchun savollarni qaytaradi (score ko'rsatilmaydi)

export async function GET(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const auth = await getSessionFromRequest(req)
        if (!auth) return NextResponse.json({ success: false, message: "Sessiya yo'q" }, { status: 401 })

        const { id } = await params
        const stepIdx = Number(req.nextUrl.searchParams.get("step") ?? "0")

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const session = await TestSessionModel.findOne({
            _id: id,
            participant_id: auth._id,
        }).lean()

        if (!session) return NextResponse.json({ success: false, message: "Sessiya topilmadi" }, { status: 404 })

        const step = session.steps[stepIdx]
        if (!step) return NextResponse.json({ success: false, message: "Bosqich topilmadi" }, { status: 404 })

        // Shuffle map helper
        const getShuffled = (refId: string) => {
            const sm = step.shuffle_maps.find((m) => m.ref_id === refId)
            return sm?.shuffled ?? []
        }

        // Javoblangan ref_id larni set ga sol (keysli uchun lock)
        const answeredSet = new Set(step.answers.map((a) => `${a.ref_id}:${a.q_index}`))
        const getAnswered = (refId: string, qi: number) => answeredSet.has(`${refId}:${qi}`)

        // ── Oddiy ─────────────────────────────────────────────────────────────
        if (step.test_type === "oddiy") {
            const questions = await QuestionModel.find({
                _id: { $in: step.item_ids.map((id) => new mongoose.Types.ObjectId(id)) },
            }).lean()

            const qMap = new Map(questions.map((q) => [String(q._id), q]))

            const data = step.item_ids.map((qid) => {
                const q = qMap.get(qid)
                if (!q) return null
                const shuffled = getShuffled(qid)  // original labels in display order
                const answers = shuffled.length > 0
                    ? shuffled.map((lbl) => {
                        const orig = q.answers.find((a: { label: string }) => a.label === lbl)
                        return { text: orig?.text ?? "", value: lbl }
                    })
                    : q.answers.map((a: { label: string; text: string }) => ({ text: a.text, value: a.label }))

                const prevAnswer = step.answers.find((a) => a.ref_id === qid && a.q_index === 0)
                return {
                    q_id: qid,
                    text: q.question_text,
                    answers,
                    selected_value: prevAnswer?.answer_value ?? null,
                }
            }).filter(Boolean)

            return NextResponse.json({
                success: true,
                step_index: stepIdx,
                test_type: "oddiy",
                test_name: step.test_name,
                duration_seconds: step.duration_seconds,
                is_completed: step.is_completed,
                questions: data,
            })
        }

        // ── Keysli ────────────────────────────────────────────────────────────
        if (step.test_type === "keysli") {
            const cases = await CaseQuestionModel.find({
                _id: { $in: step.item_ids.map((id) => new mongoose.Types.ObjectId(id)) },
            }).lean()

            const cMap = new Map(cases.map((c) => [String(c._id), c]))

            const data = step.item_ids.map((cid) => {
                const c = cMap.get(cid)
                if (!c) return null

                const questions = c.questions.map((q: { question_text: string }, qi: number) => {
                    const shuffled = getShuffled(`${cid}:${qi}`)
                    const answers = shuffled.length > 0
                        ? shuffled.map((lbl) => {
                            const opt = c.questions[qi]?.answers?.find?.((a: { label: string; text: string }) => a.label === lbl)
                            return { text: opt?.text ?? "", value: lbl }
                        })
                        : (c.questions[qi]?.answers ?? []).map((a: { label: string; text: string }) => ({ text: a.text, value: a.label }))

                    const prevAns = step.answers.find((a) => a.ref_id === cid && a.q_index === qi)
                    return {
                        q_index: qi,
                        text: q.question_text,
                        answers,
                        is_answered: getAnswered(cid, qi),
                        selected_value: prevAns?.answer_value ?? null,
                    }
                })

                return {
                    case_id: cid,
                    case_type: c.case_type,
                    keys_text: c.keys_text,
                    questions,
                }
            }).filter(Boolean)

            return NextResponse.json({
                success: true,
                step_index: stepIdx,
                test_type: "keysli",
                test_name: step.test_name,
                duration_seconds: step.duration_seconds,
                is_completed: step.is_completed,
                cases: data,
            })
        }

        // ── Keysli-vaziyat ────────────────────────────────────────────────────
        if (step.test_type === "keysli-vaziyat") {
            const situations = await SituationQuestionModel.find({
                _id: { $in: step.item_ids.map((id) => new mongoose.Types.ObjectId(id)) },
            }).lean()

            const sMap = new Map(situations.map((s) => [String(s._id), s]))

            const data = step.item_ids.map((sid) => {
                const sit = sMap.get(sid)
                if (!sit) return null

                const sub_questions = sit.sub_questions.map(
                    (sq: { sub_vaziyat_text: string; question_text: string; answers: { label: string; text: string }[] }, qi: number) => {
                        const shuffled = getShuffled(`${sid}:${qi}`)
                        const answers = shuffled.length > 0
                            ? shuffled.map((lbl) => {
                                const opt = sq.answers.find((a) => a.label === lbl)
                                return { text: opt?.text ?? "", value: lbl }
                            })
                            : sq.answers.map((a) => ({ text: a.text, value: a.label }))

                        const prevAns = step.answers.find((a) => a.ref_id === sid && a.q_index === qi)
                        return {
                            q_index: qi,
                            sub_vaziyat_text: sq.sub_vaziyat_text,
                            question_text: sq.question_text,
                            answers,
                            is_answered: getAnswered(sid, qi),
                            selected_value: prevAns?.answer_value ?? null,
                        }
                    }
                )

                return {
                    situation_id: sid,
                    situation_type: sit.situation_type,
                    vaziyat_text: sit.vaziyat_text,
                    sub_questions,
                }
            }).filter(Boolean)

            return NextResponse.json({
                success: true,
                step_index: stepIdx,
                test_type: "keysli-vaziyat",
                test_name: step.test_name,
                duration_seconds: step.duration_seconds,
                is_completed: step.is_completed,
                situations: data,
            })
        }

        return NextResponse.json({ success: false, message: "Noto'g'ri test turi" }, { status: 400 })

    } catch (error) {
        console.error("[GET test-session step]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── PATCH /api/user/test-sessions/[id] ───────────────────────────────────────
// action: "answer" | "complete_step" | "complete_all"

export async function PATCH(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const auth = await getSessionFromRequest(req)
        if (!auth) return NextResponse.json({ success: false, message: "Sessiya yo'q" }, { status: 401 })

        const { id } = await params
        const body = await req.json()
        const { action } = body

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const session = await TestSessionModel.findOne({ _id: id, participant_id: auth._id })
        if (!session) return NextResponse.json({ success: false, message: "Sessiya topilmadi" }, { status: 404 })
        if (session.is_completed) {
            return NextResponse.json({ success: false, message: "Test allaqachon yakunlangan" }, { status: 409 })
        }

        // ── Javob saqlash ─────────────────────────────────────────────────────
        if (action === "answer") {
            const { step_index, ref_id, q_index = 0, answer_value } = body

            const step = session.steps[step_index]
            if (!step || step.is_completed) {
                return NextResponse.json({ success: false, message: "Bosqich topilmadi yoki yakunlangan" }, { status: 400 })
            }

            // Keysli/vaziyat da qayta javob berish mumkin emas
            const alreadyAnswered = step.answers.some(
                (a) => a.ref_id === ref_id && a.q_index === q_index
            )
            if (alreadyAnswered && step.test_type !== "oddiy") {
                return NextResponse.json({ success: false, message: "Bu savolga allaqachon javob berilgan" }, { status: 409 })
            }

            // Ball hisoblash
            let score = 0
            if (step.test_type === "oddiy") {
                const q = await QuestionModel.findById(ref_id).lean()
                const ans = q?.answers?.find((a: { label: string; score: number }) => a.label === answer_value)
                score = ans?.score ?? 0
            } else if (step.test_type === "keysli") {
                const c = await CaseQuestionModel.findById(ref_id).lean()
                const scoreEntry = c?.answer_scores?.find((s: { label: string; score: number }) => s.label === answer_value)
                score = scoreEntry?.score ?? 0
            } else if (step.test_type === "keysli-vaziyat") {
                const sit = await SituationQuestionModel.findById(ref_id).lean()
                const scoreEntry = sit?.answer_scores?.find((s: { label: string; score: number }) => s.label === answer_value)
                score = scoreEntry?.score ?? 0
            }

            // Oddiy da eski javobni yangilaymiz, boshqalarda yangi qo'shamiz
            if (step.test_type === "oddiy") {
                const existIdx = step.answers.findIndex(
                    (a) => a.ref_id === ref_id && a.q_index === q_index
                )
                if (existIdx >= 0) {
                    step.answers[existIdx].answer_value = answer_value
                    step.answers[existIdx].score = score
                    step.answers[existIdx].answered_at = new Date()
                } else {
                    step.answers.push({ ref_id, q_index, answer_value, score, answered_at: new Date() })
                }
            } else {
                step.answers.push({ ref_id, q_index, answer_value, score, answered_at: new Date() })
            }

            await session.save()
            return NextResponse.json({ success: true })
        }

        // ── Bosqichni yakunlash ───────────────────────────────────────────────
        if (action === "complete_step") {
            const { step_index, time_spent_seconds } = body
            const step = session.steps[step_index]
            if (!step) return NextResponse.json({ success: false, message: "Bosqich topilmadi" }, { status: 400 })

            step.is_completed = true
            step.completed_at = new Date()
            step.time_spent_seconds = time_spent_seconds ?? 0
            step.total_score = step.answers.reduce((s, a) => s + a.score, 0)

            // Keyingi bosqichga o'tish
            const nextStep = step_index + 1
            if (nextStep < session.steps.length) {
                session.current_step = nextStep
                session.steps[nextStep].started_at = new Date()
            }

            await session.save()
            return NextResponse.json({
                success: true,
                has_next: nextStep < session.steps.length,
                next_step: nextStep < session.steps.length ? nextStep : null,
            })
        }

        // ── Hammasini yakunlash ───────────────────────────────────────────────
        if (action === "complete_all") {
            const { time_spent_seconds, step_index } = body

            // Joriy bosqichni ham yakunlaymiz (agar hali yakunlanmagan bo'lsa)
            const step = session.steps[step_index ?? session.current_step]
            if (step && !step.is_completed) {
                step.is_completed = true
                step.completed_at = new Date()
                step.time_spent_seconds = time_spent_seconds ?? 0
                step.total_score = step.answers.reduce((s, a) => s + a.score, 0)
            }

            session.is_completed = true
            session.completed_at = new Date()
            await session.save()

            return NextResponse.json({ success: true, message: "Test muvaffaqiyatli topshirildi" })
        }

        return NextResponse.json({ success: false, message: "Noto'g'ri action" }, { status: 400 })

    } catch (error) {
        console.error("[PATCH test-session]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}