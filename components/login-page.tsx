"use client"

import { useState, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react"

// ── Types ─────────────────────────────────────────────────────────────────────

interface FormState {
    pinfl: string
    passport: string
}

interface FormErrors {
    pinfl?: string
    passport?: string
    global?: string
}

// ── Validators ────────────────────────────────────────────────────────────────

function validatePinfl(val: string): string | undefined {
    if (!val) return "PINFL kiritilishi shart"
    if (val.length !== 14) return "PINFL 14 ta raqamdan iborat bo'lishi kerak"
    return undefined
}

function validatePassport(val: string): string | undefined {
    if (!val) return "Passport seriyasi kiritilishi shart"
    if (!/^[A-Z]{2}/.test(val)) return "Passport seriyasi 2 ta harf bilan boshlanishi kerak"
    if (val.length < 9) return "To'liq kiriting (masalan: AA1234567)"
    return undefined
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function LoginPage() {
    const router = useRouter()
    const searchParams = useSearchParams()
    const from = searchParams.get("from") ?? ""

    const [values, setValues] = useState<FormState>({ pinfl: "", passport: "" })
    const [errors, setErrors] = useState<FormErrors>({})
    const [touched, setTouched] = useState<Record<string, boolean>>({})
    const [isLoading, setIsLoading] = useState(false)
    const passportRef = useRef<HTMLInputElement>(null)

    // ── PINFL ─────────────────────────────────────────────────────────────────
    const handlePinflChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value.replace(/\D/g, "").slice(0, 14)
        setValues((p) => ({ ...p, pinfl: raw }))
        setErrors((p) => ({ ...p, global: undefined }))
        if (touched.pinfl) setErrors((p) => ({ ...p, pinfl: validatePinfl(raw) }))
        if (raw.length === 14) {
            setErrors((p) => ({ ...p, pinfl: undefined }))
            passportRef.current?.focus()
        }
    }

    const handlePinflBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        const val = e.target.value.replace(/\D/g, "")
        setTouched((p) => ({ ...p, pinfl: true }))
        setErrors((p) => ({ ...p, pinfl: validatePinfl(val) }))
    }

    // ── Passport ──────────────────────────────────────────────────────────────
    const handlePassportChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const raw = e.target.value.replace(/\s/g, "").toUpperCase()
        let result = ""
        for (let i = 0; i < raw.length && result.length < 9; i++) {
            const ch = raw[i]
            if (result.length < 2) { if (/[A-Z]/.test(ch)) result += ch }
            else { if (/[0-9]/.test(ch)) result += ch }
        }
        setValues((p) => ({ ...p, passport: result }))
        setErrors((p) => ({ ...p, global: undefined }))
        if (touched.passport) setErrors((p) => ({ ...p, passport: validatePassport(result) }))
    }

    const handlePassportBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        const val = e.target.value.replace(/\s/g, "")
        setTouched((p) => ({ ...p, passport: true }))
        setErrors((p) => ({ ...p, passport: validatePassport(val) }))
    }

    // ── Submit ────────────────────────────────────────────────────────────────
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        setTouched({ pinfl: true, passport: true })

        const pinflErr = validatePinfl(values.pinfl)
        const passportErr = validatePassport(values.passport)
        setErrors({ pinfl: pinflErr, passport: passportErr })
        if (pinflErr || passportErr) return

        setIsLoading(true)
        setErrors((p) => ({ ...p, global: undefined }))

        try {
            const res = await fetch("/api/auth/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    pinfl: values.pinfl,
                    document: values.passport,
                }),
            })

            const data = await res.json()

            if (!res.ok || !data.success) {
                setErrors((p) => ({
                    ...p,
                    global: data.message ?? "Kirish muvaffaqiyatsiz bo'ldi",
                }))
                return
            }

            // Rol asosida yo'naltirish
            const redirect = from && from.startsWith(data.redirect)
                ? from
                : data.redirect

            router.push(redirect)
            router.refresh()

        } catch {
            setErrors((p) => ({
                ...p,
                global: "Server bilan ulanishda xato. Qayta urinib ko'ring.",
            }))
        } finally {
            setIsLoading(false)
        }
    }

    const formatPassportDisplay = (val: string) =>
        val.length > 2 ? `${val.slice(0, 2)} ${val.slice(2)}` : val

    const canSubmit = values.pinfl.length === 14 && values.passport.length === 9

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            {/* Card */}
            <div className="w-full max-w-sm">
                {/* Logo + header */}
                <div className="flex flex-col items-center gap-2 text-center mb-8">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 mb-1">
                        <ShieldCheck className="h-7 w-7 text-primary" />
                    </div>
                    <h1 className="text-2xl font-bold tracking-tight">Tizimga kirish</h1>
                    <p className="text-sm text-muted-foreground max-w-xs">
                        PINFL va passport seriya raqamingizni kiriting
                    </p>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                    {/* Global error */}
                    {errors.global && (
                        <div className="flex items-center gap-2.5 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3">
                            <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
                            <p className="text-sm text-destructive">{errors.global}</p>
                        </div>
                    )}

                    {/* PINFL */}
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="pinfl">
                            PINFL <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <Input
                                id="pinfl"
                                inputMode="numeric"
                                placeholder="14 ta raqam"
                                value={values.pinfl}
                                onChange={handlePinflChange}
                                onBlur={handlePinflBlur}
                                maxLength={14}
                                autoComplete="off"
                                autoFocus
                                disabled={isLoading}
                                className={cn(
                                    "font-mono tracking-widest pr-16 transition-colors",
                                    touched.pinfl && errors.pinfl
                                        ? "border-destructive focus-visible:ring-destructive/30"
                                        : touched.pinfl && !errors.pinfl && values.pinfl.length > 0
                                            ? "border-emerald-500 focus-visible:ring-emerald-500/30"
                                            : ""
                                )}
                            />
                            <span className={cn(
                                "absolute right-3 top-1/2 -translate-y-1/2 text-xs tabular-nums select-none pointer-events-none",
                                values.pinfl.length === 14 ? "text-emerald-500" : "text-muted-foreground"
                            )}>
                                {values.pinfl.length}/14
                            </span>
                        </div>
                        {touched.pinfl && errors.pinfl && (
                            <p className="flex items-center gap-1.5 text-xs text-destructive">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                {errors.pinfl}
                            </p>
                        )}
                    </div>

                    {/* Passport */}
                    <div className="flex flex-col gap-1.5">
                        <Label htmlFor="passport">
                            Passport seriyasi <span className="text-destructive">*</span>
                        </Label>
                        <div className="relative">
                            <Input
                                id="passport"
                                ref={passportRef}
                                placeholder="AA 1234567"
                                value={formatPassportDisplay(values.passport)}
                                onChange={handlePassportChange}
                                onBlur={handlePassportBlur}
                                maxLength={10}
                                autoComplete="off"
                                disabled={isLoading}
                                className={cn(
                                    "font-mono tracking-widest uppercase pr-16 transition-colors",
                                    touched.passport && errors.passport
                                        ? "border-destructive focus-visible:ring-destructive/30"
                                        : touched.passport && !errors.passport && values.passport.length > 0
                                            ? "border-emerald-500 focus-visible:ring-emerald-500/30"
                                            : ""
                                )}
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground select-none pointer-events-none tabular-nums">
                                {values.passport.length < 2 ? "harf" : `${values.passport.length}/9`}
                            </span>
                        </div>
                        {touched.passport && errors.passport ? (
                            <p className="flex items-center gap-1.5 text-xs text-destructive">
                                <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                                {errors.passport}
                            </p>
                        ) : (
                            <p className="text-xs text-muted-foreground">
                                Masalan: <span className="font-mono">AA1234567</span>
                            </p>
                        )}
                    </div>

                    {/* Submit */}
                    <Button
                        type="submit"
                        className="w-full font-semibold h-11 mt-1"
                        disabled={isLoading || !canSubmit}
                    >
                        {isLoading ? (
                            <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Tekshirilmoqda...</>
                        ) : (
                            "Kirish"
                        )}
                    </Button>
                </form>

                {/* Footer note */}
                <p className="text-center text-xs text-muted-foreground mt-6">
                    Davlat siyosati va boshqaruvi akademiyasi
                </p>
            </div>
        </div>
    )
}