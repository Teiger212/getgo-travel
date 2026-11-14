import { defineArrayMember, defineField } from "sanity"
import { DEPARTURE_POINTS } from "../../../lib/product-content"

// Parent Document field (language-agnostic). The list is closed, like cruise
// area; display strings resolve via the `common.departurePoint_*` i18n keys.
export const departurePointsField = defineField({
  name: "departurePoints",
  title: "Departure Point",
  type: "array",
  group: "details",
  description:
    "Thành phố nơi chuyến đi bắt đầu (ví dụ: Hà Nội cho cruise Ha Long có xe đưa đón). Chọn từ danh sách có sẵn; trang chi tiết chỉ hiển thị thành phố đầu tiên. Bỏ trống → ẩn. · City where the trip begins (e.g. Hanoi for a Ha Long Bay cruise reached by transfer). Pick from the known list; the detail page shows the first city only. Leave empty → hidden.",
  of: [
    defineArrayMember({
      type: "string",
      options: { list: DEPARTURE_POINTS.map(({ title, value }) => ({ title, value })) },
    }),
  ],
  validation: (rule) => rule.unique(),
})

// Per-Translation fields shared by cruises and tours.
export const productContentFields = [
  defineField({
    name: "pickupDropoff",
    title: "Pickup and Drop-off",
    type: "text",
    group: "content",
    rows: 4,
    description:
      "Điểm đón, giờ đón và điểm trả khách. Hiển thị trong tab Details, phía trên lịch trình. Bỏ trống → ẩn. · Where and when guests are picked up and dropped off. Shown in the Details tab, above the itinerary. Leave empty → hidden.",
  }),
  defineField({
    name: "importantInfo",
    title: "Important Information",
    type: "array",
    group: "content",
    description:
      'Các lưu ý ngắn, mỗi dòng một ý (giấy tờ, hành lý, số đêm đã bao gồm, đổi hướng dẫn viên hoặc xe với tour ghép nhiều ngày...). Hiển thị trong tab Included, sau "Not included". Bỏ trống → ẩn. · Short practical lines, one point each (documents, luggage, nights included, guide or vehicle changes on multi-day join tours...). Shown in the Included tab, after "Not included". Leave empty → hidden.',
    of: [defineArrayMember({ type: "string" })],
  }),
  defineField({
    name: "childPolicy",
    title: "Child Policy",
    type: "text",
    group: "content",
    rows: 3,
    description:
      "Chính sách trẻ em riêng của sản phẩm (độ tuổi, giá, giường phụ). Hiển thị trong khung đặt chỗ. Bỏ trống → dùng câu chung của site (trẻ em là dưới 12 tuổi). · This product's own child policy (ages, pricing, extra beds). Shown in the booking box. Leave empty → the generic site wording is used (a child is under 12).",
  }),
  defineField({
    name: "cancellationTerms",
    title: "Cancellation Terms",
    type: "text",
    group: "content",
    rows: 4,
    description:
      "Điều khoản hủy riêng của sản phẩm. Hiển thị trong khung đặt chỗ. Bỏ trống → dùng điều khoản chung của site. · This product's own cancellation terms. Shown in the booking box. Leave empty → the generic site terms are used.",
  }),
]
