// app/api/user/assignments/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import { getSessionFromRequest } from "@/lib/session"
import GroupParticipantModel from "@/models/articipant"
import TestAssignmentModel from "@/models/testassignment"
import TestSessionModel from "@/models/testsession"
import "@/models/group"

// ── GET /api/user/assignments ─────────────────────────────────────────────────
// Foydalanuvchining guruhiga biriktirilgan testlar

export async function GET(req: NextRequest) {
    try {
        await connectDB()

        const auth = await getSessionFromRequest(req)
        if (!auth) {
            return NextResponse.json({ success: false, message: "Sessiya yo'q" }, { status: 401 })
        }

        // Participant → group_id
        const participant = await GroupParticipantModel.findById(auth._id).lean()
        if (!participant) {
            return NextResponse.json({ success: false, message: "Ishtirokchi topilmadi" }, { status: 404 })
        }

        const groupId = participant.group_id
        const now = new Date()

        // Bu guruhga biriktirilgan faol yoki yakunlangan assignmentlar
        const assignments = await TestAssignmentModel.find({
            group_id: groupId,
            is_active: true,
            end_datetime: { $gte: new Date(now.getTime() - 1000 * 60 * 60 * 24) }, // 1 kun muhlat
        })
            .populate("group_id", "name")
            .sort({ start_datetime: -1 })
            .lean()

        // Har bir assignment uchun session mavjudligini tekshir
        const sessionMap = new Map<string, boolean>()
        if (assignments.length > 0) {
            const sessions = await TestSessionModel.find({
                participant_id: auth._id,
                assignment_id: { $in: assignments.map((a) => a._id) },
            }).select("assignment_id is_completed").lean()

            sessions.forEach((s) => {
                sessionMap.set(String(s.assignment_id), s.is_completed)
            })
        }

        const data = assignments.map((a) => {
            const completed = sessionMap.get(String(a._id))
            const status = (() => {
                if (completed === true) return "topshirilgan"
                if (completed === false) return "davom_etmoqda"
                if (now < a.start_datetime) return "kutilmoqda"
                if (now > a.end_datetime) return "muddat_otgan"
                return "boshlash_mumkin"
            })()

            return {
                _id: a._id,
                name: a.name,
                group_name: typeof a.group_id === "object" && a.group_id !== null
                    ? (a.group_id as { name?: string }).name ?? ""
                    : "",
                start_datetime: a.start_datetime,
                end_datetime: a.end_datetime,
                tests: a.tests.map((t) => ({
                    test_type: t.test_type,
                    test_name: t.test_name,
                    duration_minutes: t.duration_minutes,
                })),
                total_duration_minutes: a.tests.reduce((s, t) => s + t.duration_minutes, 0),
                status,
            }
        })

        return NextResponse.json({ success: true, data })
    } catch (error) {
        console.error("[GET /api/user/assignments]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}