import mongoose, { Schema, Document, Model } from "mongoose"

// ── Sub types ─────────────────────────────────────────────────────────────────

export interface IShuffleMap {
    ref_id: string    // question_id (oddiy) | "caseId:qIndex" (keysli)
    shuffled: string[]  // original labels in new display order: ["C","A","D","B"]
}

export interface IAnswerRecord {
    ref_id: string  // question _id | case _id
    q_index: number  // 0 for oddiy, sub-question index for keysli
    answer_value: string  // original label user selected
    score: number
    answered_at: Date
}

export interface IStepSession {
    step_index: number
    question_blank_id: mongoose.Types.ObjectId
    test_type: "oddiy" | "keysli" | "keysli-vaziyat"
    test_name: string
    duration_seconds: number
    item_ids: string[]       // randomized question/case IDs
    shuffle_maps: IShuffleMap[]  // answer shuffles per question
    answers: IAnswerRecord[]
    total_score: number
    started_at?: Date
    completed_at?: Date
    time_spent_seconds: number
    is_completed: boolean
}

export interface ITestSession extends Document {
    participant_id: mongoose.Types.ObjectId
    assignment_id: mongoose.Types.ObjectId
    group_id: mongoose.Types.ObjectId
    steps: IStepSession[]
    current_step: number
    is_completed: boolean
    started_at: Date
    completed_at?: Date
    createdAt: Date
    updatedAt: Date
}

// ── Schemas ───────────────────────────────────────────────────────────────────

const ShuffleMapSchema = new Schema<IShuffleMap>(
    { ref_id: String, shuffled: [String] },
    { _id: false }
)

const AnswerRecordSchema = new Schema<IAnswerRecord>(
    {
        ref_id: { type: String, required: true },
        q_index: { type: Number, default: 0 },
        answer_value: { type: String, required: true },
        score: { type: Number, default: 0 },
        answered_at: { type: Date, default: Date.now },
    },
    { _id: false }
)

const StepSessionSchema = new Schema<IStepSession>(
    {
        step_index: { type: Number, required: true },
        question_blank_id: { type: Schema.Types.ObjectId, ref: "QuestionBlanks", required: true },
        test_type: { type: String, enum: ["oddiy", "keysli", "keysli-vaziyat"], required: true },
        test_name: { type: String, default: "" },
        duration_seconds: { type: Number, required: true },
        item_ids: [String],
        shuffle_maps: [ShuffleMapSchema],
        answers: [AnswerRecordSchema],
        total_score: { type: Number, default: 0 },
        started_at: Date,
        completed_at: Date,
        time_spent_seconds: { type: Number, default: 0 },
        is_completed: { type: Boolean, default: false },
    },
    { _id: false }
)

const TestSessionSchema = new Schema<ITestSession>(
    {
        participant_id: { type: Schema.Types.ObjectId, ref: "GroupParticipant", required: true, index: true },
        assignment_id: { type: Schema.Types.ObjectId, ref: "TestAssignment", required: true, index: true },
        group_id: { type: Schema.Types.ObjectId, ref: "Group", required: true },
        steps: [StepSessionSchema],
        current_step: { type: Number, default: 0 },
        is_completed: { type: Boolean, default: false },
        started_at: { type: Date, default: Date.now },
        completed_at: Date,
    },
    { timestamps: true, versionKey: false }
)

// Unique: bir ishtirokchi bir assignment ni bir marta topshiradi
TestSessionSchema.index({ participant_id: 1, assignment_id: 1 }, { unique: true })

const TestSessionModel: Model<ITestSession> =
    mongoose.models.TestSession ||
    mongoose.model<ITestSession>("TestSession", TestSessionSchema)

export default TestSessionModel