import LoginPage from "@/components/login-page"
import { Suspense } from "react"


export default function Page() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <LoginPage />
    </Suspense>
  )
}