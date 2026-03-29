
import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import SituationQuestionModel from "@/models/question-situation"

type Params = { params: Promise<{ id: string }> }

export async function GET(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id } = await params

        if (!mongoose.Types.ObjectId.isValid(id)) {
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

        if (type && ["kompetensiya_1", "kompetensiya_2"].includes(type)) {
            filter.situation_type = type
        }

        if (search) {
            filter.$or = [
                { vaziyat_text: { $regex: search, $options: "i" } },
                { "sub_questions.sub_vaziyat_text": { $regex: search, $options: "i" } },
                { "sub_questions.question_text": { $regex: search, $options: "i" } },
            ]
        }

        const [data, total, k1Count, k2Count] = await Promise.all([
            SituationQuestionModel
                .find(filter)
                .sort({ order_index: 1, createdAt: 1 })
                .skip(skip)
                .limit(limit)
                .lean(),
            SituationQuestionModel.countDocuments(filter),
            SituationQuestionModel.countDocuments({
                question_blank_id: id, is_active: true, situation_type: "kompetensiya_1",
            }),
            SituationQuestionModel.countDocuments({
                question_blank_id: id, is_active: true, situation_type: "kompetensiya_2",
            }),
        ])

        return NextResponse.json({
            success: true,
            data,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
            counts: { kompetensiya_1: k1Count, kompetensiya_2: k2Count },
        })
    } catch (error) {
        console.error("[GET situation-questions]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}