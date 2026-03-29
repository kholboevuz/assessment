
import * as XLSX from "xlsx"
import { ICaseAnswerOption, ICaseSubQuestion, ICaseScore } from "@/models/question-case"

const LABELS = ["A", "B", "C", "D", "E"] as const
type Label = typeof LABELS[number]

export interface ParsedCase {
    keys_text: string
    questions: ICaseSubQuestion[]
    answer_scores: ICaseScore[]
}

export interface CaseParseResult {
    success: boolean
    cases: ParsedCase[]
    errors: string[]
    totalRows: number
    validCount: number
}

export function parseCaseExcel(buffer: Buffer): CaseParseResult {
    const errors: string[] = []

    let workbook: XLSX.WorkBook
    try {
        workbook = XLSX.read(buffer, { type: "buffer" })
    } catch {
        return { success: false, cases: [], errors: ["Excel fayl o'qib bo'lmadi"], totalRows: 0, validCount: 0 }
    }

    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" })

    if (!rows.length) {
        return { success: false, cases: [], errors: ["Excel bo'sh"], totalRows: 0, validCount: 0 }
    }

    const cases: ParsedCase[] = []

    rows.forEach((row, i) => {
        const rowNum = i + 2

        // ── 1. Keys matni ──────────────────────────────────────────────────
        const keys_text = String(row["keys"] ?? "").trim()
        if (!keys_text) {
            errors.push(`${rowNum}-qator: keys matni bo'sh`)
            return
        }

        // ── 2. Savollarni topish (savol_1, savol_2, ...) ──────────────────
        const questions: ICaseSubQuestion[] = []

        let qi = 1
        while (true) {
            const qKey = `savol_${qi}`
            const qText = String(row[qKey] ?? "").trim()

            if (!qText) break  // Savol yo'q — to'xtat

            // Javob variantlarini yig'ish
            const answers: ICaseAnswerOption[] = []
            for (const label of LABELS) {
                const aKey = `${qi}_${label}`
                const aText = String(row[aKey] ?? "").trim()
                if (!aText) continue
                answers.push({ label, text: aText })
            }

            if (answers.length < 2) {
                errors.push(`${rowNum}-qator savol_${qi}: kamida 2 ta javob kerak`)
            } else {
                questions.push({ question_text: qText, answers })
            }

            qi++
        }

        if (!questions.length) {
            errors.push(`${rowNum}-qator: hech qanday to'liq savol topilmadi`)
            return
        }

        // ── 3. Ballarni o'qish (A-SCORE, B-SCORE, ... — barcha savol uchun bir xil) ──
        const answer_scores: ICaseScore[] = []
        let hasScore = false

        for (const label of LABELS) {
            const sKey = `${label}-SCORE`
            const raw = row[sKey]
            if (raw === "" || raw === null || raw === undefined) continue

            const score = Number(raw)
            if (isNaN(score)) {
                errors.push(`${rowNum}-qator: ${sKey} son emas — "${raw}"`)
                continue
            }

            answer_scores.push({ label, score })
            hasScore = true
        }

        if (!hasScore) {
            errors.push(`${rowNum}-qator: kamida 1 ta SCORE ustuni to'ldirilishi kerak`)
            return
        }

        cases.push({ keys_text, questions, answer_scores })
    })

    return {
        success: cases.length > 0,
        cases,
        errors,
        totalRows: rows.length,
        validCount: cases.length,
    }
}