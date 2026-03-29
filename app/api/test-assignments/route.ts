// app/api/test-assignments/route.ts
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import TestAssignmentModel from "@/models/testassignment"
import GroupModel from "@/models/group"
import QuestionBlanksModel from "@/models/questions-blanks"

// ── Status ni vaqtga qarab hisoblash ─────────────────────────────────────────
function computeStatus(start: Date, end: Date): "Kutilmoqda" | "Faol" | "Yakunlandi" {
    const now = new Date()
    if (now < start) return "Kutilmoqda"
    if (now > end) return "Yakunlandi"
    return "Faol"
}

// ── GET /api/test-assignments ─────────────────────────────────────────────────
// ?search=  &group_id=  &status=  &page=1  &limit=15

export async function GET(req: NextRequest) {
    try {
        await connectDB()

        const { searchParams } = req.nextUrl
        const search = searchParams.get("search") ?? ""
        const group_id = searchParams.get("group_id") ?? ""
        const status = searchParams.get("status") ?? ""
        const page = Math.max(1, Number(searchParams.get("page")) || 1)
        const limit = Math.min(50, Number(searchParams.get("limit")) || 15)
        const skip = (page - 1) * limit

        const filter: Record<string, unknown> = { is_active: true }

        if (group_id && mongoose.Types.ObjectId.isValid(group_id)) {
            filter.group_id = new mongoose.Types.ObjectId(group_id)
        }
        if (status && ["Kutilmoqda", "Faol", "Yakunlandi", "Bekor qilingan"].includes(status)) {
            filter.status = status
        }
        if (search) {
            filter.name = { $regex: search, $options: "i" }
        }

        const [data, total, groups, kutilmoqdaCount, faolCount, yakunlandiCount] = await Promise.all([
            TestAssignmentModel
                .find(filter)
                .populate("group_id", "name subject")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            TestAssignmentModel.countDocuments(filter),
            GroupModel.find({ is_active: true }).select("_id name").sort({ name: 1 }).lean(),
            TestAssignmentModel.countDocuments({ is_active: true, status: "Kutilmoqda" }),
            TestAssignmentModel.countDocuments({ is_active: true, status: "Faol" }),
            TestAssignmentModel.countDocuments({ is_active: true, status: "Yakunlandi" }),
        ])

        return NextResponse.json({
            success: true,
            data,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
            stats: { total: kutilmoqdaCount + faolCount + yakunlandiCount, kutilmoqda: kutilmoqdaCount, faol: faolCount, yakunlandi: yakunlandiCount },
            groups,
        })
    } catch (error) {
        console.error("[GET test-assignments]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── POST /api/test-assignments ────────────────────────────────────────────────

export async function POST(req: NextRequest) {
    try {
        await connectDB()

        const body = await req.json()
        const { name, group_id, start_datetime, end_datetime, tests } = body

        // ── Validatsiya ───────────────────────────────────────────────────────
        if (!name?.trim()) {
            return NextResponse.json({ success: false, message: "Test sessiyasi nomi majburiy" }, { status: 400 })
        }
        if (!group_id || !mongoose.Types.ObjectId.isValid(group_id)) {
            return NextResponse.json({ success: false, message: "Guruh majburiy" }, { status: 400 })
        }
        if (!start_datetime || !end_datetime) {
            return NextResponse.json({ success: false, message: "Boshlanish va tugash vaqti majburiy" }, { status: 400 })
        }

        const start = new Date(start_datetime)
        const end = new Date(end_datetime)

        if (isNaN(start.getTime()) || isNaN(end.getTime())) {
            return NextResponse.json({ success: false, message: "Sana formati noto'g'ri" }, { status: 400 })
        }
        if (end <= start) {
            return NextResponse.json({ success: false, message: "Tugash vaqti boshlanishdan keyin bo'lishi kerak" }, { status: 400 })
        }
        if (!Array.isArray(tests) || tests.length === 0) {
            return NextResponse.json({ success: false, message: "Kamida 1 ta test tanlanishi kerak" }, { status: 400 })
        }

        // Guruh mavjudmi
        const group = await GroupModel.findById(group_id)
        if (!group) {
            return NextResponse.json({ success: false, message: "Guruh topilmadi" }, { status: 404 })
        }

        // Har bir test blank ID larini validatsiya qil va nomini olib qo'y
        const validTypes = ["oddiy", "keysli", "keysli-vaziyat"]
        const resolvedTests = []
        for (const t of tests) {
            if (!t.question_blank_id || !mongoose.Types.ObjectId.isValid(t.question_blank_id)) {
                return NextResponse.json({ success: false, message: `Noto'g'ri test ID: ${t.question_blank_id}` }, { status: 400 })
            }
            if (!validTypes.includes(t.test_type)) {
                return NextResponse.json({ success: false, message: `Noto'g'ri test turi: ${t.test_type}` }, { status: 400 })
            }
            if (!t.duration_minutes || Number(t.duration_minutes) < 1) {
                return NextResponse.json({ success: false, message: "Har bir test uchun vaqt (daqiqa) kiriting" }, { status: 400 })
            }

            // Test blank nomini snapshot qil
            const blank = await QuestionBlanksModel.findById(t.question_blank_id).select("question_name").lean()
            resolvedTests.push({
                question_blank_id: t.question_blank_id,
                test_type: t.test_type,
                test_name: blank?.question_name ?? t.test_name ?? "",
                duration_minutes: Number(t.duration_minutes),
            })
        }

        const doc = await TestAssignmentModel.create({
            name: name.trim(),
            group_id,
            start_datetime: start,
            end_datetime: end,
            tests: resolvedTests,
            status: computeStatus(start, end),
        })

        const populated = await doc.populate("group_id", "name subject")

        return NextResponse.json({ success: true, data: populated }, { status: 201 })
    } catch (error) {
        console.error("[POST test-assignments]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}