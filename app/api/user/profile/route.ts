// app/api/user/profile/route.ts
import { NextRequest, NextResponse } from "next/server"
import { connectDB } from "@/config/dbconn"
import { getSessionFromRequest } from "@/lib/session"
import GroupParticipantModel from "@/models/articipant"
import TestSessionModel from "@/models/testsession"
import TestAssignmentModel from "@/models/testassignment"
import "@/models/group"

export async function GET(req: NextRequest) {
    try {
        await connectDB()

        const auth = await getSessionFromRequest(req)
        if (!auth) return NextResponse.json({ success: false, message: "Sessiya yo'q" }, { status: 401 })

        const participant = await GroupParticipantModel
            .findById(auth._id)
            .populate("group_id", "name subject status startDate endDate studentsCount")
            .lean()

        if (!participant) {
            return NextResponse.json({ success: false, message: "Ishtirokchi topilmadi" }, { status: 404 })
        }

        const groupId = participant.group_id

        // Bu guruhga biriktirilgan barcha assignmentlar
        const assignments = await TestAssignmentModel.find({
            group_id: groupId,
            is_active: true,
        }).select("_id").lean()

        const assignmentIds = assignments.map((a) => a._id)

        // Bu ishtirokchining sessionlari
        const sessions = await TestSessionModel.find({
            participant_id: auth._id,
            assignment_id: { $in: assignmentIds },
        }).lean()

        const completedSessions = sessions.filter((s) => s.is_completed)
        const inProgress = sessions.filter((s) => !s.is_completed)

        // O'rtacha ball
        let avgScore = 0
        let bestScore = 0
        if (completedSessions.length > 0) {
            const scores = completedSessions.map((s) =>
                s.steps.reduce((sum, st) => sum + (st.total_score ?? 0), 0)
            )
            avgScore = Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10
            bestScore = Math.max(...scores)
        }

        return NextResponse.json({
            success: true,
            data: {
                _id: participant._id,
                pinfl: participant.pinfl,
                document: participant.document,
                birth_date: participant.birth_date,
                full_name_lat: participant.full_name_lat,
                full_name_cyr: participant.full_name_cyr,
                first_name: participant.first_name,
                last_name: participant.last_name,
                middle_name: participant.middle_name,
                birth_place: participant.birth_place,
                nationality: participant.nationality,
                sex: participant.sex,
                photo_base64: participant.photo_base64,
                group: groupId && typeof groupId === "object" ? groupId : null,
                stats: {
                    total_assignments: assignmentIds.length,
                    completed_assignments: completedSessions.length,
                    in_progress: inProgress.length,
                    avg_score: avgScore,
                    best_score: bestScore,
                },
            },
        })
    } catch (error) {
        console.error("[GET /api/user/profile]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}