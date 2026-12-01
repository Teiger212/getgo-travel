import { defineField } from "sanity"
import { BRAND_NAME } from "../../../lib/constants"

export const seoFields = defineField({
  name: "seo",
  title: "SEO",
  type: "object",
  group: "seo",
  description:
    "Tự động sinh từ name + description nếu để trống. · Auto-generated from name + description if left empty.",
  fields: [
    defineField({
      name: "metaTitle",
      title: "Meta Title",
      type: "string",
      description: `Tiêu đề hiển thị trên Google (~60 ký tự). Để trống sẽ dùng name. Không ghi tên thương hiệu: website tự thêm " | ${BRAND_NAME}". · Title shown on Google (~60 chars). Leave empty to use name. Don't add the brand: the site appends " | ${BRAND_NAME}".`,
      validation: (rule) =>
        rule
          .custom((value?: string) =>
            value?.includes(BRAND_NAME)
              ? `Remove "${BRAND_NAME}": the site adds it to every title. · Xoá "${BRAND_NAME}": website tự thêm vào mọi tiêu đề.`
              : true,
          )
          .warning(),
    }),
    defineField({
      name: "metaDescription",
      title: "Meta Description",
      type: "text",
      description:
        "Mô tả ngắn trên Google (~155 ký tự). Để trống sẽ dùng description. · Short description on Google (~155 chars). Leave empty to use description.",
    }),
  ],
})
