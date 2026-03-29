import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { connectDB } from "@/config/dbconn"

import QuestionBlanksModel from "@/models/questions-blanks"
import CaseQuestionModel from "@/models/question-case"

type Params = { params: Promise<{ id: string; caseId: string }> }

function isValidId(id: string) {
    return mongoose.Types.ObjectId.isValid(id)
}

// ── GET /api/question-blanks/[id]/case-questions/[caseId] ────────────────────

export async function GET(
    _req: NextRequest,
    { params }: Params
) {
    try {
        await connectDB()
        const { id, caseId } = await params

        if (!isValidId(id) || !isValidId(caseId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const doc = await CaseQuestionModel.findOne({
            _id: caseId,
            question_blank_id: id,
        }).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Keys topilmadi" }, { status: 404 })
        }

        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[GET case-question]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── PUT /api/question-blanks/[id]/case-questions/[caseId] ────────────────────
// Body: { keys_text?, questions?, answer_scores? }

export async function PUT(req: NextRequest, { params }: Params) {
    try {
        await connectDB()
        const { id, caseId } = await params

        if (!isValidId(id) || !isValidId(caseId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const body = await req.json()
        const update: Record<string, unknown> = {}

        if (body.keys_text !== undefined) {
            const val = String(body.keys_text).trim()
            if (!val) {
                return NextResponse.json(
                    { success: false, message: "Keys matni bo'sh bo'lishi mumkin emas" },
                    { status: 400 }
                )
            }
            update.keys_text = val
        }

        if (body.questions !== undefined) {
            if (!Array.isArray(body.questions) || body.questions.length === 0) {
                return NextResponse.json(
                    { success: false, message: "Kamida 1 ta savol kerak" },
                    { status: 400 }
                )
            }
            update.questions = body.questions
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

        const doc = await CaseQuestionModel.findOneAndUpdate(
            { _id: caseId, question_blank_id: id },
            { $set: update },
            { new: true, runValidators: true }
        ).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Keys topilmadi" }, { status: 404 })
        }

        return NextResponse.json({ success: true, data: doc })
    } catch (error) {
        console.error("[PUT case-question]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}

// ── DELETE /api/question-blanks/[id]/case-questions/[caseId] ─────────────────

export async function DELETE(
    _req: NextRequest,
    { params }: Params
) {
    try {
        await connectDB()
        const { id, caseId } = await params

        if (!isValidId(id) || !isValidId(caseId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 })
        }

        const doc = await CaseQuestionModel.findOneAndDelete({
            _id: caseId,
            question_blank_id: id,
        }).lean()

        if (!doc) {
            return NextResponse.json({ success: false, message: "Keys topilmadi" }, { status: 404 })
        }

        // question_count dan shu keys ichidagi savollar sonini olib tashla
        await QuestionBlanksModel.findByIdAndUpdate(id, {
            $inc: { question_count: -doc.questions.length },
        })

        return NextResponse.json({
            success: true,
            message: `Keys va ${doc.questions.length} ta savol o'chirildi`,
        })
    } catch (error) {
        console.error("[DELETE case-question]", error)
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 })
    }
}