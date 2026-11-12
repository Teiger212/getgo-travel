import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components"

/** One label/value pair rendered in the detail table. */
export interface ContactEnquiryDetail {
  label: string
  value: string
}

interface Props {
  name: string
  email?: string
  phone?: string
  message: string
  preheader: string
  details: ContactEnquiryDetail[]
}

const bodyStyle = {
  fontFamily: "Arial, Helvetica, sans-serif",
  backgroundColor: "#f5f0e8",
  margin: 0,
  padding: 0,
}

const containerStyle = {
  maxWidth: 600,
  margin: "0 auto",
  padding: 24,
  backgroundColor: "#ffffff",
}

const headingStyle = {
  fontSize: 20,
  color: "#134E4A",
  margin: "0 0 4px",
}

const subHeadingStyle = {
  color: "#737373",
  fontSize: 13,
  margin: "0 0 20px",
}

const sectionLabelStyle = {
  color: "#737373",
  fontSize: 12,
  textTransform: "uppercase" as const,
  letterSpacing: "0.04em",
  margin: "0 0 8px",
}

const messageStyle = {
  color: "#262626",
  fontSize: 15,
  lineHeight: "22px",
  margin: "0 0 8px",
  whiteSpace: "pre-wrap" as const,
}

const detailLabelStyle = {
  color: "#737373",
  fontSize: 13,
  margin: "0 0 4px",
  width: "38%",
  verticalAlign: "top" as const,
  paddingRight: 12,
}

const detailValueStyle = {
  color: "#262626",
  fontSize: 13,
  margin: "0 0 4px",
  verticalAlign: "top" as const,
}

const linkStyle = {
  color: "#0F766E",
}

const hrStyle = {
  borderColor: "#e5e5e5",
  margin: "20px 0",
}

/**
 * Internal lead notification. Written for the team inbox, not the traveler —
 * plain, scannable, no marketing chrome. `replyTo` on the send is the
 * traveler's address, so hitting Reply in Gmail answers them directly.
 */
export function ContactEnquiryEmail({ name, email, phone, message, preheader, details }: Props) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preheader}</Preview>
      <Body style={bodyStyle}>
        <Container style={containerStyle}>
          <Heading style={headingStyle}>New enquiry from {name}</Heading>
          <Text style={subHeadingStyle}>
            {email ? (
              <Link href={`mailto:${email}`} style={linkStyle}>
                {email}
              </Link>
            ) : null}
            {email && phone ? " · " : null}
            {phone ? (
              <Link href={`tel:${phone}`} style={linkStyle}>
                {phone}
              </Link>
            ) : null}
          </Text>

          <Text style={sectionLabelStyle}>Message</Text>
          <Text style={messageStyle}>{message}</Text>

          {details.length > 0 ? (
            <>
              <Hr style={hrStyle} />
              <Text style={sectionLabelStyle}>Trip details</Text>
              <Section>
                {details.map((detail) => (
                  <Row key={detail.label}>
                    <td style={detailLabelStyle}>{detail.label}</td>
                    <td style={detailValueStyle}>{detail.value}</td>
                  </Row>
                ))}
              </Section>
            </>
          ) : null}
        </Container>
      </Body>
    </Html>
  )
}

export default ContactEnquiryEmail
