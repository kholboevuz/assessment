import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import CaseQuestionModel from "@/models/question-case"

type Params = { params: Promise<{ id: string }> }

function isValidId(id: string) {
    return mongoose.Types.ObjectId.isValid(id)
}

export async function GET(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!isValidId(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const { searchParams } = req.nextUrl
        const type = searchParams.get("type")
        const search = searchParams.get("search") ?? ""
        const page = Math.max(1, Number(searchParams.get("page")) || 1)
        const limit = Math.min(50, Number(searchParams.get("limit")) || 10)
        const skip = (page - 1) * limit

        const filter: Record<string, unknown> = {
            question_blank_id: new mongoose.Types.ObjectId(id),
            is_active: true,
        }

        if (type && ["kompetensiya", "vaziyat"].includes(type)) {
            filter.case_type = type
        }

        if (search) {
            filter.$or = [
                { keys_text: { $regex: search, $options: "i" } },
                { "questions.question_text": { $regex: search, $options: "i" } },
            ]
        }

        const [data, total, kompetensiyaCount, vaziyatCount] = await Promise.all([
            CaseQuestionModel
                .find(filter)
                .sort({ order_index: 1, createdAt: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            CaseQuestionModel.countDocuments(filter),
            CaseQuestionModel.countDocuments({
                question_blank_id: id,
                is_active: true,
                case_type: "kompetensiya",
            }),
            CaseQuestionModel.countDocuments({
                question_blank_id: id,
                is_active: true,
                case_type: "vaziyat",
            }),
        ])

        return NextResponse.json({
            success: true,
            data,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
            counts: { kompetensiya: kompetensiyaCount, vaziyat: vaziyatCount },
        })
    } catch (error) {
        console.error("[GET case-questions]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}