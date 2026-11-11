import { redirect } from "next/navigation"

// /staff has no index of its own. Without this, a signed-in visit (including
// the post-sign-in return to callbackUrl=/staff) rendered the static root
// not-found page, which crashed reading headers at runtime.
export default function StaffIndex() {
  redirect("/staff/walk-in")
}
