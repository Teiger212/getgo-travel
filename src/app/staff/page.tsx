import { redirect } from "next/navigation"
import { isWalkInAvailable } from "@/lib/walk-in-availability"

// /staff has no tools of its own: it forwards to walk-in entry, or explains
// why there's nothing here while the CRM backend is down.
export default function StaffIndex() {
  if (isWalkInAvailable()) {
    redirect("/staff/walk-in")
  }

  return (
    <main className="min-h-[calc(100vh-49px)] bg-neutral-50 px-4 py-16">
      <div className="mx-auto max-w-sm rounded-lg border border-neutral-200 bg-white p-8 shadow-sm">
        <h1 className="text-xl font-semibold text-neutral-900">Walk-in entry is offline</h1>
        <p className="mt-2 text-sm text-neutral-600">
          The CRM it records to isn&apos;t running yet. It will be back here once it is.
        </p>
      </div>
    </main>
  )
}
