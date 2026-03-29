import mongoose, { Schema, Document, Model } from "mongoose";

export type CaseType = "kompetensiya" | "vaziyat";

// Javob varianti — faqat matn (ball key darajasida answer_scores da)
export interface ICaseAnswerOption {
    label: "A" | "B" | "C" | "D" | "E";
    text: string;
}

// Key darajasidagi ball — barcha savollarga bir xil
export interface ICaseScore {
    label: "A" | "B" | "C" | "D" | "E";
    score: number;
}

// Bitta savol ichidagi structure
export interface ICaseSubQuestion {
    question_text: string;
    answers: ICaseAnswerOption[];
}

export interface ICaseQuestion extends Document {
    question_blank_id: mongoose.Types.ObjectId;
    case_type: CaseType;
    keys_text: string;
    questions: ICaseSubQuestion[];
    answer_scores: ICaseScore[];  // A=4, B=3, C=2, D=0 — barcha savol uchun bir xil
    order_index: number;
    is_active: boolean;
    createdAt: Date;
    updatedAt: Date;
}

// ── Sub schemas ───────────────────────────────────────────────────────────────

const CaseAnswerOptionSchema = new Schema<ICaseAnswerOption>(
    {
        label: { type: String, enum: ["A", "B", "C", "D", "E"], required: true },
        text: { type: String, required: true, trim: true },
    },
    { _id: false }
)

const CaseSubQuestionSchema = new Schema<ICaseSubQuestion>(
    {
        question_text: { type: String, required: true, trim: true },
        answers: {
            type: [CaseAnswerOptionSchema],
            validate: {
                validator: (arr: ICaseAnswerOption[]) => arr.length >= 2 && arr.length <= 5,
                message: "Kamida 2, ko'pi bilan 5 ta javob",
            },
        },
    },
    { _id: false }
)

const CaseScoreSchema = new Schema<ICaseScore>(
    {
        label: { type: String, enum: ["A", "B", "C", "D", "E"], required: true },
        score: { type: Number, required: true, default: 0 },
    },
    { _id: false }
)

// ── Main schema ───────────────────────────────────────────────────────────────

const CaseQuestionSchema = new Schema<ICaseQuestion>(
    {
        question_blank_id: {
            type: Schema.Types.ObjectId,
            ref: "QuestionBlanks",
            required: true,
            index: true,
        },
        case_type: {
            type: String,
            enum: ["kompetensiya", "vaziyat"],
            required: [true, "Keys turi majburiy"],
        },
        keys_text: {
            type: String,
            required: [true, "Keys matni majburiy"],
            trim: true,
        },
        questions: {
            type: [CaseSubQuestionSchema],
            validate: {
                validator: (arr: ICaseSubQuestion[]) => arr.length >= 1,
                message: "Kamida 1 ta savol bo'lishi kerak",
            },
        },
        answer_scores: {
            type: [CaseScoreSchema],
            validate: {
                validator: (arr: ICaseScore[]) => arr.length >= 1,
                message: "Kamida 1 ta ball belgilanishi kerak",
            },
        },
        order_index: { type: Number, default: 0 },
        is_active: { type: Boolean, default: true },
    },
    { timestamps: true, versionKey: false }
)

CaseQuestionSchema.index({ question_blank_id: 1, case_type: 1, order_index: 1 })

const CaseQuestionModel: Model<ICaseQuestion> =
    mongoose.models.CaseQuestion ||
    mongoose.model<ICaseQuestion>("CaseQuestion", CaseQuestionSchema)

export default CaseQuestionModel