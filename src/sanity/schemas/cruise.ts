import { defineArrayMember, defineField, defineType } from "sanity"
import { sharedProductFields } from "./fields/product"

export default defineType({
  name: "cruise",
  title: "Cruise",
  type: "document",
  groups: [
    { name: "details", title: "Details", default: true },
    { name: "media", title: "Media" },
  ],
  fields: [
    ...sharedProductFields("cruise"),
    defineField({
      name: "cruiseArea",
      title: "Cruise Area",
      type: "string",
      group: "details",
      description:
        "Vịnh hoặc vùng sông nước mà cruise đi qua — không phải Departure Point. Chọn từ danh sách có sẵn. · The bay or waterway the cruise sails — not the Departure Point. Pick from the known list (Ha Long / Lan Ha / Bai Tu Long / Mekong Delta).",
      options: {
        list: [
          { title: "Ha Long Bay", value: "Ha Long Bay" },
          { title: "Lan Ha Bay", value: "Lan Ha Bay" },
          { title: "Bai Tu Long Bay", value: "Bai Tu Long Bay" },
          { title: "Mekong Delta", value: "Mekong Delta" },
        ],
      },
    }),
    defineField({
      name: "launchYear",
      title: "Launch Year",
      type: "number",
      group: "details",
      description: "Năm hạ thủy của tàu (ví dụ: 2020). · Year the ship was launched (e.g. 2020).",
    }),
    defineField({
      name: "cabinCount",
      title: "Number of Cabins",
      type: "number",
      group: "details",
      description:
        "Tổng số cabin trên tàu. Hiển thị trên trang chi tiết. · Total number of cabins on the ship. Shown on the detail page.",
    }),
    defineField({
      name: "durationNights",
      title: "Duration (Nights)",
      type: "number",
      group: "details",
      description:
        "Số đêm. Phải khớp với số ngày trong itinerary trên translation. 0 = đi trong ngày. · Number of nights. Must match the number of day-entries in itinerary on the translation. 0 = day trip.",
    }),
    defineField({
      name: "relatedGuides",
      title: "Related Guides",
      type: "array",
      group: "details",
      description:
        "Bài hướng dẫn liên quan để hiển thị cuối trang sản phẩm. Bỏ trống → mặc định liên kết tới hub piece. · Related guides shown at the bottom of the product page. Leave empty → defaults to the hub piece.",
      of: [defineArrayMember({ type: "reference", to: [{ type: "guide" }] })],
    }),
    defineField({
      name: "routeMap",
      title: "Route Map",
      type: "image",
      group: "media",
      description:
        "Bản đồ hải trình hiển thị trên trang cruise, dùng chung cho mọi ngôn ngữ. Bỏ trống → ẩn mục Route Map. Khuyến nghị rộng 1600px trở lên. · Route map shown on the cruise page, shared across all languages. Leave empty → the Route Map section is hidden. Recommended 1600px wide or larger.",
      fields: [
        defineField({
          name: "alt",
          title: "Alternative Text",
          type: "string",
          description:
            "Mô tả ngắn về bản đồ — giúp SEO và screen reader. Bỏ trống → dùng tên cruise. · Short description of the map — helps SEO and screen readers. Leave empty → uses the cruise name.",
        }),
      ],
    }),
  ],
  preview: {
    select: {
      title: "internalName",
      subtitle: "slug.current",
      media: "mainImage",
    },
    prepare({ title, subtitle, media }) {
      return {
        title: title || "(untitled)",
        subtitle: subtitle ? `/${subtitle}` : "",
        media,
      }
    },
  },
})
