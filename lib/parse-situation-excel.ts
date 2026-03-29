// lib/parse-situation-excel.ts
import * as XLSX from "xlsx"
import { ISituationAnswerOption, ISituationSubQuestion, ISituationScore } from "@/models/question-situation"

const LABELS = ["A", "B", "C", "D", "E"] as const
type Label = typeof LABELS[number]

export interface ParsedSituation {
    vaziyat_text: string
    sub_questions: ISituationSubQuestion[]
    answer_scores: ISituationScore[]
}

export interface SituationParseResult {
    success: boolean
    situations: ParsedSituation[]
    errors: string[]
    totalRows: number
    validCount: number
}

export function parseSituationExcel(buffer: Buffer): SituationParseResult {
    const errors: string[] = []

    let workbook: XLSX.WorkBook
    try {
        workbook = XLSX.read(buffer, { type: "buffer" })
    } catch {
        return { success: false, situations: [], errors: ["Excel fayl o'qib bo'lmadi"], totalRows: 0, validCount: 0 }
    }

    const sheet = workbook.Sheets[workbook.SheetNames[0]]
    const rows: Record<string, unknown>[] = XLSX.utils.sheet_to_json(sheet, { defval: "" })

    if (!rows.length) {
        return { success: false, situations: [], errors: ["Excel bo'sh"], totalRows: 0, validCount: 0 }
    }

    const situations: ParsedSituation[] = []

    rows.forEach((row, i) => {
        const rowNum = i + 2

        // ── 1. Asosiy vaziyat ─────────────────────────────────────────────────
        const vaziyat_text = String(row["vaziyat"] ?? "").trim()
        if (!vaziyat_text) {
            errors.push(`${rowNum}-qator: vaziyat matni bo'sh`)
            return
        }

        // ── 2. Sub-savollarni topish ──────────────────────────────────────────
        const sub_questions: ISituationSubQuestion[] = []
        let qi = 1

        while (true) {
            const subVaziyatKey = `sub_vaziyat_${qi}`
            const savolKey = `savol_${qi}`

            const subVaziyatText = String(row[subVaziyatKey] ?? "").trim()
            const questionText = String(row[savolKey] ?? "").trim()

            // Ikkalasi ham bo'sh = bu blok yo'q, to'xtat
            if (!subVaziyatText && !questionText) break

            if (!subVaziyatText) {
                errors.push(`${rowNum}-qator sub_vaziyat_${qi}: sub-vaziyat matni bo'sh`)
                qi++
                continue
            }
            if (!questionText) {
                errors.push(`${rowNum}-qator savol_${qi}: savol matni bo'sh`)
                qi++
                continue
            }

            // Javob variantlari
            const answers: ISituationAnswerOption[] = []
            for (const label of LABELS) {
                const aKey = `${qi}_${label}`
                const aText = String(row[aKey] ?? "").trim()
                if (!aText) continue
                answers.push({ label, text: aText })
            }

            if (answers.length < 2) {
                errors.push(`${rowNum}-qator savol_${qi}: kamida 2 ta javob kerak`)
                qi++
                continue
            }

            sub_questions.push({
                sub_vaziyat_text: subVaziyatText,
                question_text: questionText,
                answers,
            })

            qi++
        }

        if (!sub_questions.length) {
            errors.push(`${rowNum}-qator: hech qanday to'liq sub-savol topilmadi`)
            return
        }

        // ── 3. Ballar — barcha sub-savollarga bir xil ─────────────────────────
        const answer_scores: ISituationScore[] = []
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

        situations.push({ vaziyat_text, sub_questions, answer_scores })
    })

    return {
        success: situations.length > 0,
        situations,
        errors,
        totalRows: rows.length,
        validCount: situations.length,
    }
}