
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import GroupModel from "@/models/group"


export async function GET(req: NextRequest) {
    try {
        await connectDB()

        const { searchParams } = req.nextUrl
        const search = searchParams.get("search") ?? ""
        const status = searchParams.get("status")
        const page = Math.max(1, Number(searchParams.get("page")) || 1)
        const limit = Math.min(100, Number(searchParams.get("limit")) || 20)
        const skip = (page - 1) * limit

        const filter: Record<string, unknown> = { is_active: true }

        if (status && ["Faol", "Kutilmoqda", "Yakunlandi"].includes(status)) {
            filter.status = status
        }

        if (search) {
            filter.$or = [
                { name: { $regex: search, $options: "i" } },
                { subject: { $regex: search, $options: "i" } },
                { description: { $regex: search, $options: "i" } },
            ]
        }

        const [data, total, faolCount, kutilmoqdaCount, yakunlandiCount] = await Promise.all([
            GroupModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
            GroupModel.countDocuments(filter),
            GroupModel.countDocuments({ is_active: true, status: "Faol" }),
            GroupModel.countDocuments({ is_active: true, status: "Kutilmoqda" }),
            GroupModel.countDocuments({ is_active: true, status: "Yakunlandi" }),
        ])

        return NextResponse.json({
            success: true,
            data,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
            stats: {
                total: faolCount + kutilmoqdaCount + yakunlandiCount,
                faol: faolCount,
                kutilmoqda: kutilmoqdaCount,
                yakunlandi: yakunlandiCount,
            },
        })
    } catch (error) {
        console.error("[GET /api/groups]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── POST /api/groups ──────────────────────────────────────────────────────────

export async function POST(req: NextRequest) {
    try {
        await connectDB()

        const body = await req.json()
        const { name, description, subject, studentsCount, startDate, endDate, status } = body

        if (!name?.trim()) {
            return NextResponse.json({ success: false, message: "Guruh nomi majburiy" }, { status: 400 })
        }
        if (!subject?.trim()) {
            return NextResponse.json({ success: false, message: "Fan / Kurs majburiy" }, { status: 400 })
        }

        // Duplicate check
        const exists = await GroupModel.findOne({ name: name.trim(), is_active: true })
        if (exists) {
            return NextResponse.json(
                { success: false, message: `"${name}" nomli guruh allaqachon mavjud` },
                { status: 409 }
            )
        }

        const doc = await GroupModel.create({
            name: name.trim(),
            description: description?.trim() ?? "",
            subject: subject.trim(),
            studentsCount: Number(studentsCount) || 0,
            startDate: startDate ?? "",
            endDate: endDate ?? "",
            status: status ?? "Faol",
        })

        return NextResponse.json({ success: true, data: doc }, { status: 201 })
    } catch (error) {
        console.error("[POST /api/groups]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}