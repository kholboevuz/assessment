// app/api/user/test-sessions/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import { getSessionFromRequest } from "@/lib/session"
import GroupParticipantModel from "@/models/articipant"
import TestAssignmentModel from "@/models/testassignment"
import TestSessionModel from "@/models/testsession"
import QuestionModel from "@/models/question-models"
import CaseQuestionModel from "@/models/question-case"
import SituationQuestionModel from "@/models/question-situation"
import "@/models/group"

// ── Fisher-Yates shuffle ──────────────────────────────────────────────────────

function shuffle<T>(arr: T[]): T[] {
    const a = [...arr]
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]]
    }
    return a
}

// ── POST /api/user/test-sessions ──────────────────────────────────────────────
// Body: { assignment_id }
// Sessiya yaratadi + savollarni randomize qiladi

export async function POST(req: NextRequest) {
    try {
        await connectDB()

        const auth = await getSessionFromRequest(req)
        if (!auth) return NextResponse.json({ success: false, message: "Sessiya yo'q" }, { status: 401 })

        const body = await req.json()
        const assignmentId = body.assignment_id

        if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri assignment ID" }, { status: 400 })
        }

        // Participant
        const participant = await GroupParticipantModel.findById(auth._id).lean()
        if (!participant) return NextResponse.json({ success: false, message: "Ishtirokchi topilmadi" }, { status: 404 })

        // Allaqachon sessiya bormi?
        const existingSession = await TestSessionModel.findOne({
            participant_id: auth._id,
            assignment_id: assignmentId,
        }).lean()

        if (existingSession) {
            if (existingSession.is_completed) {
                return NextResponse.json({ success: false, message: "Bu test allaqachon topshirilgan" }, { status: 409 })
            }
            // Davom etmoqda — mavjud session qaytaramiz
            return NextResponse.json({ success: true, session_id: existingSession._id, is_new: false })
        }

        // Assignment
        const assignment = await TestAssignmentModel.findById(assignmentId).lean()
        if (!assignment) return NextResponse.json({ success: false, message: "Test topilmadi" }, { status: 404 })

        const now = new Date()
        if (now < assignment.start_datetime) {
            return NextResponse.json({ success: false, message: "Test hali boshlanmagan" }, { status: 403 })
        }
        if (now > assignment.end_datetime) {
            return NextResponse.json({ success: false, message: "Test muddati tugagan" }, { status: 403 })
        }

        // ── Har bir test uchun savollarni randomize qil ────────────────────────
        const steps = []

        for (let idx = 0; idx < assignment.tests.length; idx++) {
            const t = assignment.tests[idx]
            const blankId = String(t.question_blank_id)
            let item_ids: string[] = []
            const shuffle_maps: { ref_id: string; shuffled: string[] }[] = []

            if (t.test_type === "oddiy") {
                // Barcha savollarni randomize qil
                const questions = await QuestionModel.find({
                    question_blank_id: blankId,
                    is_active: true,
                }).select("_id answers").lean()

                item_ids = shuffle(questions.map((q) => String(q._id)))

                // Har savol uchun javoblarni randomize qil
                questions.forEach((q) => {
                    const labels = q.answers.map((a: { label: string }) => a.label)
                    shuffle_maps.push({ ref_id: String(q._id), shuffled: shuffle(labels) })
                })

            } else if (t.test_type === "keysli") {
                // 5 ta kompetensiya + 5 ta vaziyat case tanla
                const [kompCases, vazCases] = await Promise.all([
                    CaseQuestionModel.find({ question_blank_id: blankId, case_type: "kompetensiya", is_active: true }).select("_id questions answer_scores").lean(),
                    CaseQuestionModel.find({ question_blank_id: blankId, case_type: "vaziyat", is_active: true }).select("_id questions answer_scores").lean(),
                ])

                const selected = [
                    ...shuffle(kompCases).slice(0, 5),
                    ...shuffle(vazCases).slice(0, 5),
                ]
                item_ids = selected.map((c) => String(c._id))

                // Har case → har sub-savol uchun javob shuffle
                selected.forEach((c) => {
                    const labels = c.answer_scores.map((s: { label: string }) => s.label)
                    const shuffled = shuffle(labels)
                    c.questions.forEach((_: unknown, qi: number) => {
                        shuffle_maps.push({ ref_id: `${c._id}:${qi}`, shuffled })
                    })
                })

            } else if (t.test_type === "keysli-vaziyat") {
                // 5 ta kompetensiya_1 + 5 ta kompetensiya_2
                const [k1, k2] = await Promise.all([
                    SituationQuestionModel.find({ question_blank_id: blankId, situation_type: "kompetensiya_1", is_active: true }).select("_id sub_questions answer_scores").lean(),
                    SituationQuestionModel.find({ question_blank_id: blankId, situation_type: "kompetensiya_2", is_active: true }).select("_id sub_questions answer_scores").lean(),
                ])

                const selected = [
                    ...shuffle(k1).slice(0, 5),
                    ...shuffle(k2).slice(0, 5),
                ]
                item_ids = selected.map((s) => String(s._id))

                selected.forEach((sit) => {
                    const labels = sit.answer_scores.map((s: { label: string }) => s.label)
                    const shuffled = shuffle(labels)
                    sit.sub_questions.forEach((_: unknown, qi: number) => {
                        shuffle_maps.push({ ref_id: `${sit._id}:${qi}`, shuffled })
                    })
                })
            }

            steps.push({
                step_index: idx,
                question_blank_id: t.question_blank_id,
                test_type: t.test_type,
                test_name: t.test_name,
                duration_seconds: t.duration_minutes * 60,
                item_ids,
                shuffle_maps,
                answers: [],
                total_score: 0,
                time_spent_seconds: 0,
                is_completed: false,
            })
        }

        const session = await TestSessionModel.create({
            participant_id: auth._id,
            assignment_id: assignmentId,
            group_id: participant.group_id,
            steps,
            current_step: 0,
            is_completed: false,
            started_at: now,
        })

        return NextResponse.json({ success: true, session_id: session._id, is_new: true }, { status: 201 })

    } catch (error) {
        console.error("[POST /api/user/test-sessions]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── GET /api/user/test-sessions?assignment_id= ────────────────────────────────

export async function GET(req: NextRequest) {
    try {
        await connectDB()
        const auth = await getSessionFromRequest(req)
        if (!auth) return NextResponse.json({ success: false, message: "Sessiya yo'q" }, { status: 401 })

        const assignmentId = req.nextUrl.searchParams.get("assignment_id")
        if (!assignmentId) return NextResponse.json({ success: false, message: "assignment_id kerak" }, { status: 400 })

        const session = await TestSessionModel.findOne({
            participant_id: auth._id,
            assignment_id: assignmentId,
        }).select("_id current_step is_completed steps.step_index steps.test_type steps.test_name steps.duration_seconds steps.is_completed").lean()

        if (!session) return NextResponse.json({ success: false, message: "Sessiya topilmadi" }, { status: 404 })

        return NextResponse.json({ success: true, data: session })
    } catch (error) {
        console.error("[GET /api/user/test-sessions]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}