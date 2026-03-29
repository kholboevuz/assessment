
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/dbconn";

import QuestionBlanksModel from "@/models/questions-blanks";
import QuestionModel from "@/models/question-models";

type Params = { params: Promise<{ id: string; questionId: string }> };

function isValidId(id: string) {
    return mongoose.Types.ObjectId.isValid(id);
}

// ── PUT /api/question-blanks/[id]/questions/[questionId] ──────────────────────

export async function PUT(req: NextRequest, { params }: Params) {
    try {
        await connectDB();
        const { id, questionId } = await params;

        if (!isValidId(id) || !isValidId(questionId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 });
        }

        const body = await req.json();
        const { question_text, answers } = body;

        const update: Record<string, unknown> = {};
        if (question_text !== undefined) {
            if (!question_text.trim()) {
                return NextResponse.json(
                    { success: false, message: "Savol matni bo'sh bo'lishi mumkin emas" },
                    { status: 400 }
                );
            }
            update.question_text = question_text.trim();
        }
        if (answers !== undefined) {
            if (!Array.isArray(answers) || answers.length === 0) {
                return NextResponse.json(
                    { success: false, message: "Kamida 1 ta javob kerak" },
                    { status: 400 }
                );
            }
            update.answers = answers;
        }

        if (Object.keys(update).length === 0) {
            return NextResponse.json(
                { success: false, message: "O'zgartiriladigan maydon yo'q" },
                { status: 400 }
            );
        }

        const doc = await QuestionModel.findOneAndUpdate(
            { _id: questionId, question_blank_id: id },
            { $set: update },
            { new: true, runValidators: true }
        ).lean();

        if (!doc) {
            return NextResponse.json({ success: false, message: "Savol topilmadi" }, { status: 404 });
        }

        return NextResponse.json({ success: true, data: doc });
    } catch (error) {
        console.error("[PUT question]", error);
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 });
    }
}

export async function DELETE(
    _req: NextRequest,
    { params }: Params
) {
    try {
        await connectDB();
        const { id, questionId } = await params;

        if (!isValidId(id) || !isValidId(questionId)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 });
        }

        const doc = await QuestionModel.findOneAndDelete({
            _id: questionId,
            question_blank_id: id,
        }).lean();

        if (!doc) {
            return NextResponse.json({ success: false, message: "Savol topilmadi" }, { status: 404 });
        }

        // question_count kamaytir
        await QuestionBlanksModel.findByIdAndUpdate(id, {
            $inc: { question_count: -1 },
        });

        return NextResponse.json({ success: true, message: "Savol o'chirildi" });
    } catch (error) {
        console.error("[DELETE question]", error);
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 });
    }
}