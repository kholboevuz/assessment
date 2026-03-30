// app/api/test-assignments/[id]/results/[participantId]/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import TestSessionModel from "@/models/testsession"
import QuestionModel from "@/models/question-models"
import CaseQuestionModel from "@/models/question-case"
import SituationQuestionModel from "@/models/question-situation"

type Params = { params: Promise<{ id: string; participantId: string }> }

function isValidId(id: string) { return mongoose.Types.ObjectId.isValid(id) }

export async function GET(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id, participantId } = await params

        if (!isValidId(id) || !isValidId(participantId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const session = await TestSessionModel.findOne({
            assignment_id: id,
            participant_id: participantId,
        }).lean()

        if (!session) {
            return NextResponse.json({ success: false, message: "Sessiya topilmadi (test topshirilmagan)" }, { status: 404 })
        }

        const detailedSteps = []

        for (const step of session.steps) {
            const answerMap = new Map<string, typeof step.answers[0]>()
            step.answers.forEach((a) => {
                answerMap.set(`${a.ref_id}:${a.q_index}`, a)
            })

            // ── Oddiy ──────────────────────────────────────────────────────────
            if (step.test_type === "oddiy") {
                const questions = await QuestionModel.find({
                    _id: { $in: step.item_ids.map((id) => new mongoose.Types.ObjectId(id)) },
                }).lean()

                const qMap = new Map(questions.map((q) => [String(q._id), q]))

                const items = step.item_ids.map((qid) => {
                    const q = qMap.get(qid)
                    if (!q) return null
                    const ans = answerMap.get(`${qid}:0`)

                    return {
                        q_id: qid,
                        question_text: q.question_text,
                        answers: q.answers.map((a: { label: string; text: string; score: number }) => ({
                            label: a.label,
                            text: a.text,
                            score: a.score,
                        })),
                        selected_label: ans?.answer_value ?? null,
                        score: ans?.score ?? 0,
                        answered: !!ans,
                    }
                }).filter(Boolean)

                detailedSteps.push({
                    step_index: step.step_index,
                    test_type: "oddiy",
                    test_name: step.test_name,
                    duration_seconds: step.duration_seconds,
                    time_spent_seconds: step.time_spent_seconds,
                    total_score: step.total_score,
                    is_completed: step.is_completed,
                    items,
                })

                // ── Keysli ─────────────────────────────────────────────────────────
            } else if (step.test_type === "keysli") {
                const cases = await CaseQuestionModel.find({
                    _id: { $in: step.item_ids.map((id) => new mongoose.Types.ObjectId(id)) },
                }).lean()

                const cMap = new Map(cases.map((c) => [String(c._id), c]))

                const items = step.item_ids.map((cid) => {
                    const c = cMap.get(cid)
                    if (!c) return null

                    const sub_questions = c.questions.map(
                        (q: { question_text: string; answers: { label: string; text: string }[] }, qi: number) => {
                            const ans = answerMap.get(`${cid}:${qi}`)
                            return {
                                q_index: qi,
                                question_text: q.question_text,
                                answers: q.answers.map((a) => ({ label: a.label, text: a.text })),
                                scores: c.answer_scores.map((s: { label: string; score: number }) => ({ label: s.label, score: s.score })),
                                selected_label: ans?.answer_value ?? null,
                                score: ans?.score ?? 0,
                                answered: !!ans,
                            }
                        }
                    )

                    return {
                        case_id: cid,
                        case_type: c.case_type,
                        keys_text: c.keys_text,
                        sub_questions,
                        case_score: sub_questions.reduce((s: number, q: { score: number }) => s + q.score, 0),
                    }
                }).filter(Boolean)

                detailedSteps.push({
                    step_index: step.step_index,
                    test_type: "keysli",
                    test_name: step.test_name,
                    duration_seconds: step.duration_seconds,
                    time_spent_seconds: step.time_spent_seconds,
                    total_score: step.total_score,
                    is_completed: step.is_completed,
                    items,
                })

                // ── Keysli-vaziyat ─────────────────────────────────────────────────
            } else if (step.test_type === "keysli-vaziyat") {
                const situations = await SituationQuestionModel.find({
                    _id: { $in: step.item_ids.map((id) => new mongoose.Types.ObjectId(id)) },
                }).lean()

                const sMap = new Map(situations.map((s) => [String(s._id), s]))

                const items = step.item_ids.map((sid) => {
                    const sit = sMap.get(sid)
                    if (!sit) return null

                    const sub_questions = sit.sub_questions.map(
                        (sq: { sub_vaziyat_text: string; question_text: string; answers: { label: string; text: string }[] }, qi: number) => {
                            const ans = answerMap.get(`${sid}:${qi}`)
                            return {
                                q_index: qi,
                                sub_vaziyat_text: sq.sub_vaziyat_text,
                                question_text: sq.question_text,
                                answers: sq.answers.map((a) => ({ label: a.label, text: a.text })),
                                scores: sit.answer_scores.map((s: { label: string; score: number }) => ({ label: s.label, score: s.score })),
                                selected_label: ans?.answer_value ?? null,
                                score: ans?.score ?? 0,
                                answered: !!ans,
                            }
                        }
                    )

                    return {
                        situation_id: sid,
                        situation_type: sit.situation_type,
                        vaziyat_text: sit.vaziyat_text,
                        sub_questions,
                        case_score: sub_questions.reduce((s: number, q: { score: number }) => s + q.score, 0),
                    }
                }).filter(Boolean)

                detailedSteps.push({
                    step_index: step.step_index,
                    test_type: "keysli-vaziyat",
                    test_name: step.test_name,
                    duration_seconds: step.duration_seconds,
                    time_spent_seconds: step.time_spent_seconds,
                    total_score: step.total_score,
                    is_completed: step.is_completed,
                    items,
                })
            }
        }

        const totalScore = session.steps.reduce((s, st) => s + (st.total_score ?? 0), 0)

        return NextResponse.json({
            success: true,
            data: {
                session_id: session._id,
                is_completed: session.is_completed,
                started_at: session.started_at,
                completed_at: session.completed_at,
                total_score: totalScore,
                steps: detailedSteps,
            },
        })
    } catch (error) {
        console.error("[GET participant results]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}