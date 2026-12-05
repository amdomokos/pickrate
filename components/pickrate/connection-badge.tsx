import { PlugZapIcon, UnplugIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { TrafficSource } from "@/lib/data/types"

export function ConnectionBadge({ status }: { status: TrafficSource["status"] }) {
  return status === "connected" ? (
    <Badge variant="secondary">
      <PlugZapIcon data-icon="inline-start" />
      Connected
    </Badge>
  ) : (
    <Badge variant="outline">
      <UnplugIcon data-icon="inline-start" />
      Not connected
    </Badge>
  )
}
