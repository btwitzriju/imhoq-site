import { crmIconResponse } from "@/lib/crm-icon";

export const dynamic = "force-static";

export function GET() {
  return crmIconResponse(512, false);
}
