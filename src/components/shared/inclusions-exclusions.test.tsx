// @vitest-environment jsdom
import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"
import { InclusionsExclusions } from "./inclusions-exclusions"

const labels = {
  includesLabel: "Included",
  excludesLabel: "Not included",
  importantInfoLabel: "Important information",
}

describe("InclusionsExclusions", () => {
  it("lists Important information after Not included", () => {
    render(
      <InclusionsExclusions
        {...labels}
        includes={["Meals"]}
        excludes={["Flights"]}
        importantInfo={["Bring your passport", "Night 2 is in a hotel"]}
      />,
    )
    const headings = screen.getAllByRole("heading").map((h) => h.textContent)
    expect(headings).toEqual(["Included", "Not included", "Important information"])
    expect(screen.getByText("Night 2 is in a hotel")).toBeInTheDocument()
  })

  it("shows Important information on a product with no inclusions", () => {
    render(<InclusionsExclusions {...labels} importantInfo={["Bring your passport"]} />)
    expect(screen.getByText("Bring your passport")).toBeInTheDocument()
  })

  it("hides the Important information heading when the list is empty", () => {
    render(<InclusionsExclusions {...labels} includes={["Meals"]} importantInfo={[" "]} />)
    expect(screen.queryByText("Important information")).not.toBeInTheDocument()
  })

  it("renders nothing when every list is empty", () => {
    const { container } = render(<InclusionsExclusions {...labels} />)
    expect(container).toBeEmptyDOMElement()
  })
})
