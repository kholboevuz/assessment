import mongoose, { Schema, Document, Model } from "mongoose";

export interface IAnswer {
    label: "A" | "B" | "C" | "D" | "E";
    text: string;
    score: number;
}

export interface IQuestion extends Document {
    question_blank_id: mongoose.Types.ObjectId;
    question_text: string;
    answers: IAnswer[];
    order_index: number;
    is_active: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const AnswerSchema = new Schema<IAnswer>(
    {
        label: {
            type: String,
            enum: ["A", "B", "C", "D", "E"],
            required: true,
        },
        text: {
            type: String,
            required: [true, "Javob matni majburiy"],
            trim: true,
        },
        score: {
            type: Number,
            required: [true, "Ball majburiy"],
            default: 0,
        },
    },
    { _id: false }
);


const QuestionSchema = new Schema<IQuestion>(
    {
        question_blank_id: {
            type: Schema.Types.ObjectId,
            ref: "QuestionBlanks",
            required: [true, "Test blanki ID majburiy"],
            index: true,
        },
        question_text: {
            type: String,
            required: [true, "Savol matni majburiy"],
            trim: true,
        },
        answers: {
            type: [AnswerSchema],
            validate: {
                validator: (arr: IAnswer[]) => arr.length >= 1 && arr.length <= 5,
                message: "Kamida 1, ko'pi bilan 5 ta javob bo'lishi kerak",
            },
        },
        order_index: {
            type: Number,
            default: 0,
        },
        is_active: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);


QuestionSchema.index({ question_blank_id: 1, order_index: 1 });
QuestionSchema.index({ question_blank_id: 1, is_active: 1 });

const QuestionModel: Model<IQuestion> =
    mongoose.models.Question ||
    mongoose.model<IQuestion>("Question", QuestionSchema);

export default QuestionModel;