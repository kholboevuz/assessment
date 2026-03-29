import mongoose, { Schema, Document, Model } from "mongoose"

export type AssignedTestType = "oddiy" | "keysli" | "keysli-vaziyat"
export type AssignmentStatus = "Kutilmoqda" | "Faol" | "Yakunlandi" | "Bekor qilingan"

// Har bir tanlangan test uchun
export interface IAssignedTest {
    question_blank_id: mongoose.Types.ObjectId
    test_type: AssignedTestType
    test_name: string           // snapshot — o'zgarmaslik uchun
    duration_minutes: number           // ushbu test uchun ajratilgan vaqt (daqiqa)
}

export interface ITestAssignment extends Document {
    name: string              // test sessiyasiga nom
    group_id: mongoose.Types.ObjectId
    start_datetime: Date
    end_datetime: Date
    tests: IAssignedTest[]
    status: AssignmentStatus
    is_active: boolean
    created_by?: mongoose.Types.ObjectId
    createdAt: Date
    updatedAt: Date
}

// ── Sub-schema ────────────────────────────────────────────────────────────────

const AssignedTestSchema = new Schema<IAssignedTest>(
    {
        question_blank_id: {
            type: Schema.Types.ObjectId,
            ref: "QuestionBlanks",
            required: true,
        },
        test_type: {
            type: String,
            enum: ["oddiy", "keysli", "keysli-vaziyat"],
            required: true,
        },
        test_name: {
            type: String,
            default: "",
            trim: true,
        },
        duration_minutes: {
            type: Number,
            required: [true, "Vaqt majburiy"],
            min: [1, "Kamida 1 daqiqa"],
            max: [480, "Ko'pi bilan 8 soat (480 daqiqa)"],
        },
    },
    { _id: false }
)

// ── Main schema ───────────────────────────────────────────────────────────────

const TestAssignmentSchema = new Schema<ITestAssignment>(
    {
        name: {
            type: String,
            required: [true, "Test sessiyasi nomi majburiy"],
            trim: true,
        },
        group_id: {
            type: Schema.Types.ObjectId,
            ref: "Group",
            required: [true, "Guruh majburiy"],
            index: true,
        },
        start_datetime: {
            type: Date,
            required: [true, "Boshlanish vaqti majburiy"],
        },
        end_datetime: {
            type: Date,
            required: [true, "Tugash vaqti majburiy"],
        },
        tests: {
            type: [AssignedTestSchema],
            validate: {
                validator: (arr: IAssignedTest[]) => arr.length >= 1,
                message: "Kamida 1 ta test tanlanishi kerak",
            },
        },
        status: {
            type: String,
            enum: ["Kutilmoqda", "Faol", "Yakunlandi", "Bekor qilingan"],
            default: "Kutilmoqda",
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
    { timestamps: true, versionKey: false }
)

// Status ni avtomatik hisoblash (createdAt paytida emas, query paytida)
TestAssignmentSchema.index({ group_id: 1, status: 1 })
TestAssignmentSchema.index({ start_datetime: 1, end_datetime: 1 })

const TestAssignmentModel: Model<ITestAssignment> =
    mongoose.models.TestAssignment ||
    mongoose.model<ITestAssignment>("TestAssignment", TestAssignmentSchema)

export default TestAssignmentModel