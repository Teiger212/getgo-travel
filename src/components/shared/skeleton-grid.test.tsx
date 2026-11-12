// @vitest-environment jsdom
import { render } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { SkeletonGrid } from "./skeleton-grid"

describe("SkeletonGrid", () => {
  it("repeats its placeholder item count times inside the grid", () => {
    const { container } = render(
      <SkeletonGrid count={3} className="grid gap-6">
        <div data-testid="item" />
      </SkeletonGrid>,
    )

    const grid = container.firstElementChild
    expect(grid).toHaveProperty("className", "grid gap-6")
    expect(grid?.children).toHaveLength(3)
    expect(grid?.querySelectorAll("[data-testid='item']")).toHaveLength(3)
  })
})
