"use client"

export function ThrowButton() {
  return (
    <button
      type="button"
      onClick={() => {
        throw new Error(`Sentry test error (staff, ${new Date().toISOString()})`)
      }}
      className="min-h-11 rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-700"
    >
      Throw test error
    </button>
  )
}
