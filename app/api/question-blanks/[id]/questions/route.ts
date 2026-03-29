
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/config/dbconn";
import QuestionBlanksModel from "@/models/questions-blanks";
import QuestionModel from "@/models/question-models";

type Params = { params: Promise<{ id: string }> };

function isValidId(id: string) {
    return mongoose.Types.ObjectId.isValid(id);
}

export async function GET(req: NextRequest, { params }: Params) {
    try {
        await connectDB();
        const { id } = await params;

        if (!isValidId(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 });
        }

        const { searchParams } = req.nextUrl;
        const search = searchParams.get("search") ?? "";
        const page = Math.max(1, Number(searchParams.get("page")) || 1);
        const limit = Math.min(100, Number(searchParams.get("limit")) || 20);
        const skip = (page - 1) * limit;

        const filter: Record<string, unknown> = {
            question_blank_id: new mongoose.Types.ObjectId(id),
            is_active: true,
        };

        if (search) {
            filter.question_text = { $regex: search, $options: "i" };
        }

        const [data, total] = await Promise.all([
            QuestionModel.find(filter).sort({ order_index: 1, createdAt: 1 }).skip(skip).limit(limit).lean(),
            QuestionModel.countDocuments(filter),
        ]);

        return NextResponse.json({
            success: true,
            data,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        });
    } catch (error) {
        console.error("[GET questions]", error);
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 });
    }
}

// ── POST /api/question-blanks/[id]/questions ──────────────────────────────────
// Bitta savol qo'shish

export async function POST(req: NextRequest, { params }: Params) {
    try {
        await connectDB();
        const { id } = await params;

        if (!isValidId(id)) {
            return NextResponse.json({ success: false, message: "Noto'g'ri ID" }, { status: 400 });
        }

        // Blank mavjudligini tekshir
        const blank = await QuestionBlanksModel.findById(id);
        if (!blank) {
            return NextResponse.json({ success: false, message: "Test blanki topilmadi" }, { status: 404 });
        }

        const body = await req.json();
        const { question_text, answers } = body;

        if (!question_text?.trim()) {
            return NextResponse.json({ success: false, message: "Savol matni majburiy" }, { status: 400 });
        }

        if (!Array.isArray(answers) || answers.length === 0) {
            return NextResponse.json({ success: false, message: "Kamida 1 ta javob kerak" }, { status: 400 });
        }

        // Navbat raqami
        const lastQuestion = await QuestionModel
            .findOne({ question_blank_id: id })
            .sort({ order_index: -1 })
            .lean();
        const order_index = ((lastQuestion?.order_index ?? -1) as number) + 1;

        const doc = await QuestionModel.create({
            question_blank_id: id,
            question_text: question_text.trim(),
            answers,
            order_index,
        });

        // question_count yangilash
        await QuestionBlanksModel.findByIdAndUpdate(id, { $inc: { question_count: 1 } });

        return NextResponse.json({ success: true, data: doc }, { status: 201 });
    } catch (error) {
        console.error("[POST question]", error);
        return NextResponse.json({ success: false, message: "Server xatosi" }, { status: 500 });
    }
}