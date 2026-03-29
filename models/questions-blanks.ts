import mongoose, { Schema, Document, Model } from "mongoose";

// ── Types ─────────────────────────────────────────────────────────────────────

export type QuestionType = "oddiy" | "keysli" | "keysli-vaziyat";

export interface IQuestionBlanks extends Document {
    question_name: string;
    question_description: string;
    question_count: number;
    question_type: QuestionType;
    is_active: boolean;
    created_by?: mongoose.Types.ObjectId;
    createdAt: Date;
    updatedAt: Date;
}

const QuestionBlanksSchema = new Schema<IQuestionBlanks>(
    {
        question_name: {
            type: String,
            required: [true, "Test nomi majburiy"],
            trim: true,
            maxlength: [255, "Test nomi 255 ta belgidan oshmasligi kerak"],
        },
        question_description: {
            type: String,
            trim: true,
            default: "",
        },
        question_count: {
            type: Number,
            default: 0,
            min: [0, "Savollar soni manfiy bo'lishi mumkin emas"],
        },
        question_type: {
            type: String,
            enum: {
                values: ["oddiy", "keysli", "keysli-vaziyat"],
                message: "Noto'g'ri test turi: {VALUE}",
            },
            required: [true, "Test turi majburiy"],
        },
        is_active: {
            type: Boolean,
            default: true,
        },
        created_by: {
            type: Schema.Types.ObjectId,
            ref: "User",
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);


QuestionBlanksSchema.index({ question_type: 1 });
QuestionBlanksSchema.index({ is_active: 1 });
QuestionBlanksSchema.index({ createdAt: -1 });

const QuestionBlanksModel: Model<IQuestionBlanks> =
    mongoose.models.QuestionBlanks ||
    mongoose.model<IQuestionBlanks>("QuestionBlanks", QuestionBlanksSchema);

export default QuestionBlanksModel;