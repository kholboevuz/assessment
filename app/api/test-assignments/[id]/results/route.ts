// app/api/test-assignments/[id]/results/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import TestSessionModel from "@/models/testsession"
import GroupParticipantModel from "@/models/articipant"
import TestAssignmentModel from "@/models/testassignment"
import QuestionModel from "@/models/question-models"
import CaseQuestionModel from "@/models/question-case"
import SituationQuestionModel from "@/models/question-situation"
import "@/models/group"

type Params = { params: Promise<{ id: string }> }

// ── GET /api/test-assignments/[id]/results ────────────────────────────────────
// Barcha ishtirokchilar natijalari ro'yxati

export async function GET(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const assignment = await TestAssignmentModel.findById(id)
            .populate("group_id", "name subject")
            .lean()

        if (!assignment) {
            return NextResponse.json({ success: false, message: "Test topilmadi" }, { status: 404 })
        }

        // Bu guruhga tegishli barcha ishtirokchilar
        const allParticipants = await GroupParticipantModel.find({
            group_id: assignment.group_id,
            is_active: true,
        })
            .select("-photo_base64")
            .lean()

        // Topshirgan sessionlar
        const sessions = await TestSessionModel.find({
            assignment_id: id,
        }).lean()

        const sessionMap = new Map(sessions.map((s) => [String(s.participant_id), s]))

        // Har ishtirokchi uchun natija
        const results = allParticipants.map((p) => {
            const session = sessionMap.get(String(p._id))

            if (!session) {
                return {
                    participant_id: p._id,
                    full_name_lat: p.full_name_lat,
                    full_name_cyr: p.full_name_cyr,
                    pinfl: p.pinfl,
                    document: p.document,
                    status: "topshirilmagan",
                    total_score: null,
                    steps: [],
                    started_at: null,
                    completed_at: null,
                }
            }

            const stepSummaries = session.steps.map((step) => ({
                step_index: step.step_index,
                test_type: step.test_type,
                test_name: step.test_name,
                duration_seconds: step.duration_seconds,
                time_spent_seconds: step.time_spent_seconds,
                total_score: step.total_score,
                answered_count: step.answers.length,
                is_completed: step.is_completed,
            }))

            const totalScore = session.steps.reduce((s, st) => s + (st.total_score ?? 0), 0)

            return {
                participant_id: p._id,
                full_name_lat: p.full_name_lat,
                full_name_cyr: p.full_name_cyr,
                pinfl: p.pinfl,
                document: p.document,
                status: session.is_completed ? "topshirilgan" : "davom_etmoqda",
                total_score: totalScore,
                steps: stepSummaries,
                started_at: session.started_at,
                completed_at: session.completed_at ?? null,
            }
        })

        // Statistika
        const submitted = results.filter((r) => r.status === "topshirilgan")
        const avgScore = submitted.length > 0
            ? Math.round(submitted.reduce((s, r) => s + (r.total_score ?? 0), 0) / submitted.length)
            : 0

        return NextResponse.json({
            success: true,
            assignment: {
                _id: assignment._id,
                name: assignment.name,
                group_name: typeof assignment.group_id === "object" && assignment.group_id !== null
                    ? (assignment.group_id as { name?: string }).name ?? ""
                    : "",
                start_datetime: assignment.start_datetime,
                end_datetime: assignment.end_datetime,
                tests: assignment.tests,
            },
            stats: {
                total: allParticipants.length,
                submitted: submitted.length,
                pending: allParticipants.length - submitted.length,
                avg_score: avgScore,
            },
            data: results,
        })
    } catch (error) {
        console.error("[GET assignment results]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}