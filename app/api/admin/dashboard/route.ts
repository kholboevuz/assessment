// app/api/admin/dashboard/route.ts
import { NextResponse } from "next/server"
import { connectDB } from "@/config/dbconn"
import GroupModel from "@/models/group"
import GroupParticipantModel from "@/models/articipant"
import QuestionBlanksModel from "@/models/questions-blanks"
import TestAssignmentModel from "@/models/testassignment"
import TestSessionModel from "@/models/testsession"
import AdminModel from "@/models/admin"
import "@/models/group"

export async function GET() {
    try {
        await connectDB()

        const now = new Date()
        const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate())
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

        const [
            // Guruhlar
            totalGroups,
            activeGroups,

            // Ishtirokchilar
            totalParticipants,
            newParticipantsThisMonth,

            // Savollar banki
            totalBlanks,
            oddiyCount,
            keysliCount,
            vaziyatCount,

            // Test biriktirish
            totalAssignments,
            activeAssignments,
            waitingAssignments,
            finishedAssignments,

            // Sessionlar
            totalSessions,
            completedSessions,

            // Adminlar
            totalAdmins,

            // So'nggi assignmentlar
            recentAssignments,

        ] = await Promise.all([
            GroupModel.countDocuments({ is_active: true }),
            GroupModel.countDocuments({ is_active: true, status: "Faol" }),

            GroupParticipantModel.countDocuments({ is_active: true }),
            GroupParticipantModel.countDocuments({ is_active: true, createdAt: { $gte: monthAgo } }),

            QuestionBlanksModel.countDocuments({ is_active: true }),
            QuestionBlanksModel.countDocuments({ is_active: true, question_type: "oddiy" }),
            QuestionBlanksModel.countDocuments({ is_active: true, question_type: "keysli" }),
            QuestionBlanksModel.countDocuments({ is_active: true, question_type: "keysli-vaziyat" }),

            TestAssignmentModel.countDocuments({ is_active: true }),
            TestAssignmentModel.countDocuments({ is_active: true, status: "Faol" }),
            TestAssignmentModel.countDocuments({ is_active: true, status: "Kutilmoqda" }),
            TestAssignmentModel.countDocuments({ is_active: true, status: "Yakunlandi" }),

            TestSessionModel.countDocuments({}),
            TestSessionModel.countDocuments({ is_completed: true }),

            AdminModel.countDocuments({ is_active: true }),

            TestAssignmentModel.find({ is_active: true })
                .populate("group_id", "name")
                .sort({ createdAt: -1 })
                .limit(5)
                .lean(),
        ])

        // O'rtacha ball (yakunlangan sessionlardan)
        const scoreAgg = await TestSessionModel.aggregate([
            { $match: { is_completed: true } },
            {
                $project: {
                    total_score: {
                        $sum: "$steps.total_score"
                    }
                }
            },
            {
                $group: {
                    _id: null,
                    avg_score: { $avg: "$total_score" },
                    max_score: { $max: "$total_score" },
                    min_score: { $min: "$total_score" },
                }
            }
        ])

        const avgScore = scoreAgg[0]?.avg_score
            ? Math.round(scoreAgg[0].avg_score * 10) / 10
            : 0

        // Oxirgi 7 kundagi yangi ishtirokchilar (kun bo'yicha)
        const weeklyParticipants = await GroupParticipantModel.aggregate([
            { $match: { is_active: true, createdAt: { $gte: weekAgo } } },
            {
                $group: {
                    _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
                    count: { $sum: 1 },
                }
            },
            { $sort: { _id: 1 } },
        ])

        // Topshirish foizi
        const completionRate = totalSessions > 0
            ? Math.round((completedSessions / totalSessions) * 100)
            : 0

        // Recent assignments formatted
        const recent = recentAssignments.map((a) => ({
            _id: a._id,
            name: a.name,
            group_name: typeof a.group_id === "object" && a.group_id !== null
                ? (a.group_id as { name?: string }).name ?? "—"
                : "—",
            start_datetime: a.start_datetime,
            end_datetime: a.end_datetime,
            tests_count: a.tests.length,
            status: a.status,
        }))

        return NextResponse.json({
            success: true,
            data: {
                // Asosiy raqamlar
                stats: {
                    groups: { total: totalGroups, active: activeGroups },
                    participants: { total: totalParticipants, new_this_month: newParticipantsThisMonth },
                    blanks: { total: totalBlanks, oddiy: oddiyCount, keysli: keysliCount, vaziyat: vaziyatCount },
                    assignments: { total: totalAssignments, active: activeAssignments, waiting: waitingAssignments, finished: finishedAssignments },
                    sessions: { total: totalSessions, completed: completedSessions, completion_rate: completionRate },
                    admins: { total: totalAdmins },
                    avg_score: avgScore,
                },
                // Grafik uchun
                weekly_participants: weeklyParticipants,
                // So'nggi testlar
                recent_assignments: recent,
            },
        })
    } catch (error) {
        console.error("[GET /api/admin/dashboard]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}