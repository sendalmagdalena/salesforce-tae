import Portfolio from "@/components/Portfolio";
import { linkedinUrl } from "@/lib/contact";

export default function Page() {
  return <Portfolio contactUrl={linkedinUrl(process.env.CONTACT_LINKEDIN_URL)} />;
}
