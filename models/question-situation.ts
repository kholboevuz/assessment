import mongoose, { Schema, Document, Model } from "mongoose"

export type SituationType = "kompetensiya_1" | "kompetensiya_2"

export interface ISituationAnswerOption {
    label: "A" | "B" | "C" | "D" | "E"
    text: string
}

// Key darajasidagi ball — barcha sub-savollarga bir xil
export interface ISituationScore {
    label: "A" | "B" | "C" | "D" | "E"
    score: number
}

// Har bir sub-savol o'z mini-vaziyatiga ega
export interface ISituationSubQuestion {
    sub_vaziyat_text: string          // mini vaziyat (kontekst)
    question_text: string          // savol matni
    answers: ISituationAnswerOption[]
}

export interface ISituationQuestion extends Document {
    question_blank_id: mongoose.Types.ObjectId
    situation_type: SituationType
    vaziyat_text: string           // asosiy vaziyat
    sub_questions: ISituationSubQuestion[]
    answer_scores: ISituationScore[] // A=4, B=3 ... barcha savollarga bir xil
    order_index: number
    is_active: boolean
    createdAt: Date
    updatedAt: Date
}

// ── Sub-schemas ───────────────────────────────────────────────────────────────

const SituationAnswerOptionSchema = new Schema<ISituationAnswerOption>(
    {
        label: { type: String, enum: ["A", "B", "C", "D", "E"], required: true },
        text: { type: String, required: true, trim: true },
    },
    { _id: false }
)

const SituationSubQuestionSchema = new Schema<ISituationSubQuestion>(
    {
        sub_vaziyat_text: { type: String, required: true, trim: true },
        question_text: { type: String, required: true, trim: true },
        answers: {
            type: [SituationAnswerOptionSchema],
            validate: {
                validator: (arr: ISituationAnswerOption[]) => arr.length >= 2 && arr.length <= 5,
                message: "Kamida 2, ko'pi bilan 5 ta javob",
            },
        },
    },
    { _id: false }
)

const SituationScoreSchema = new Schema<ISituationScore>(
    {
        label: { type: String, enum: ["A", "B", "C", "D", "E"], required: true },
        score: { type: Number, required: true, default: 0 },
    },
    { _id: false }
)

// ── Main schema ───────────────────────────────────────────────────────────────

const SituationQuestionSchema = new Schema<ISituationQuestion>(
    {
        question_blank_id: {
            type: Schema.Types.ObjectId,
            ref: "QuestionBlanks",
            required: true,
            index: true,
        },
        situation_type: {
            type: String,
            enum: {
                values: ["kompetensiya_1", "kompetensiya_2"],
                message: "Noto'g'ri tur: {VALUE}",
            },
            required: [true, "Tur majburiy"],
        },
        vaziyat_text: {
            type: String,
            required: [true, "Asosiy vaziyat matni majburiy"],
            trim: true,
        },
        sub_questions: {
            type: [SituationSubQuestionSchema],
            validate: {
                validator: (arr: ISituationSubQuestion[]) => arr.length >= 1,
                message: "Kamida 1 ta sub-savol bo'lishi kerak",
            },
        },
        answer_scores: {
            type: [SituationScoreSchema],
            validate: {
                validator: (arr: ISituationScore[]) => arr.length >= 1,
                message: "Kamida 1 ta ball belgilanishi kerak",
            },
        },
        order_index: { type: Number, default: 0 },
        is_active: { type: Boolean, default: true },
    },
    { timestamps: true, versionKey: false }
)

SituationQuestionSchema.index({ question_blank_id: 1, situation_type: 1, order_index: 1 })

const SituationQuestionModel: Model<ISituationQuestion> =
    mongoose.models.SituationQuestion ||
    mongoose.model<ISituationQuestion>("SituationQuestion", SituationQuestionSchema)

export default SituationQuestionModel