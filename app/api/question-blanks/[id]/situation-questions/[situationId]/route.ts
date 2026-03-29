import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"
import SituationQuestionModel from "@/models/question-situation"
import QuestionBlanksModel from "@/models/questions-blanks"

type Params = { params: Promise<{ id: string; situationId: string }> }

function isValidId(id: string) {
    return mongoose.Types.ObjectId.isValid(id)
}

export async function GET(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id, situationId } = await params

        if (!isValidId(id) || !isValidId(situationId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const doc = await SituationQuestionModel.findOne({
            _id: situationId,
            question_blank_id: id,
        }).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Vaziyat topilmadi" }, { status: 404 })
        }

        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[GET situation-question]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── PUT /api/question-blanks/[id]/situation-questions/[situationId] ───────────

export async function PUT(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id, situationId } = await params

        if (!isValidId(id) || !isValidId(situationId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const body = await req.json()
        const update: Record<string, unknown> = {}

        if (body.vaziyat_text !== undefined) {
            const val = String(body.vaziyat_text).trim()
            if (!val) {
                return NextResponse.json(
                    { success: false, message: "Vaziyat matni bo'sh bo'lishi mumkin emas" },
                    { status: 400 }
                )
            }
            update.vaziyat_text = val
        }

        if (body.sub_questions !== undefined) {
            if (!Array.isArray(body.sub_questions) || body.sub_questions.length === 0) {
                return NextResponse.json(
                    { success: false, message: "Kamida 1 ta sub-savol kerak" },
                    { status: 400 }
                )
            }
            update.sub_questions = body.sub_questions
        }

        if (body.answer_scores !== undefined) {
            if (!Array.isArray(body.answer_scores) || body.answer_scores.length === 0) {
                return NextResponse.json(
                    { success: false, message: "Kamida 1 ta ball kerak" },
                    { status: 400 }
                )
            }
            update.answer_scores = body.answer_scores
        }

        if (Object.keys(update).length === 0) {
            return NextResponse.json(
                { success: false, message: "O'zgartiriladigan maydon yo'q" },
                { status: 400 }
            )
        }

        const doc = await SituationQuestionModel.findOneAndUpdate(
            { _id: situationId, question_blank_id: id },
            { $set: update },
            { new: true, runValidators: true }
        ).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Vaziyat topilmadi" }, { status: 404 })
        }

        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[PUT situation-question]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── DELETE /api/question-blanks/[id]/situation-questions/[situationId] ────────

export async function DELETE(_req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id, situationId } = await params

        if (!isValidId(id) || !isValidId(situationId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const doc = await SituationQuestionModel.findOneAndDelete({
            _id: situationId,
            question_blank_id: id,
        }).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Vaziyat topilmadi" }, { status: 404 })
        }

        // question_count kamaytir
        await QuestionBlanksModel.findByIdAndUpdate(id, {
            $inc: { question_count: -doc.sub_questions.length },
        })

        return NextResponse.json({
            success: true,
            message: `Vaziyat va ${doc.sub_questions.length} ta sub-savol o'chirildi`,
        })
    } catch (error) {
        console.error("[DELETE situation-question]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}