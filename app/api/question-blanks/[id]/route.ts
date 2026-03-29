import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/dbconn";
import QuestionBlanksModel from "@/models/questions-blanks";

function isValidId(id: string) {
    return mongoose.Types.ObjectId.isValid(id);
}


export async function GET(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();
        const { id } = await params;

        if (!isValidId(id)) {
            return NextResponse.json(
                { success: false, message: "Noto'g'ri ID" },
                { status: 400 }
            );
        }

        const doc = await QuestionBlanksModel.findById(id).lean();

        if (!doc) {
            return NextResponse.json(
                { success: false, message: "Topilmadi" },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, data: doc });
    } catch (error) {
        console.error("[GET /api/question-blanks/[id]]", error);
        return NextResponse.json(
            { success: false, message: "Server xatosi" },
            { status: 500 }
        );
    }
}

export async function PUT(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();
        const { id } = await params;

        if (!isValidId(id)) {
            return NextResponse.json(
                { success: false, message: "Noto'g'ri ID" },
                { status: 400 }
            );
        }

        const body = await req.json();
        const { question_name, question_description, question_type, is_active } = body;

        const update: Record<string, unknown> = {};

        if (question_name !== undefined) {
            if (!question_name.trim()) {
                return NextResponse.json(
                    { success: false, message: "Test nomi bo'sh bo'lishi mumkin emas" },
                    { status: 400 }
                );
            }
            update.question_name = question_name.trim();
        }

        if (question_description !== undefined) {
            update.question_description = question_description.trim();
        }

        if (question_type !== undefined) {
            const validTypes = ["oddiy", "keysli", "keysli-vaziyat"];
            if (!validTypes.includes(question_type)) {
                return NextResponse.json(
                    { success: false, message: "Noto'g'ri test turi" },
                    { status: 400 }
                );
            }
            update.question_type = question_type;
        }

        if (is_active !== undefined) {
            update.is_active = Boolean(is_active);
        }

        const doc = await QuestionBlanksModel.findByIdAndUpdate(
            id,
            { $set: update },
            { new: true, runValidators: true }
        ).lean();

        if (!doc) {
            return NextResponse.json(
                { success: false, message: "Topilmadi" },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, data: doc });
    } catch (error) {
        console.error("[PUT /api/question-blanks/[id]]", error);
        return NextResponse.json(
            { success: false, message: "Server xatosi" },
            { status: 500 }
        );
    }
}

export async function DELETE(
    _req: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        await connectDB();
        const { id } = await params;

        if (!isValidId(id)) {
            return NextResponse.json(
                { success: false, message: "Noto'g'ri ID" },
                { status: 400 }
            );
        }

        const doc = await QuestionBlanksModel.findByIdAndDelete(id).lean();

        if (!doc) {
            return NextResponse.json(
                { success: false, message: "Topilmadi" },
                { status: 404 }
            );
        }

        return NextResponse.json({ success: true, message: "Muvaffaqiyatli o'chirildi" });
    } catch (error) {
        console.error("[DELETE /api/question-blanks/[id]]", error);
        return NextResponse.json(
            { success: false, message: "Server xatosi" },
            { status: 500 }
        );
    }
}