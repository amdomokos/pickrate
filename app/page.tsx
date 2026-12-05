import { redirect } from "next/navigation"

import { DEMO_VENDOR_ID } from "@/lib/demo-config"
import { productPath } from "@/lib/nav"

export default function Home() {
  redirect(productPath(DEMO_VENDOR_ID))
}
