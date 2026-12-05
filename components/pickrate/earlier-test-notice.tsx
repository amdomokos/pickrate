import Link from "next/link"
import { HistoryIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

/** Shown in the page header when an earlier test is on screen. */
export function EarlierTestNotice({ latestHref }: { latestHref: string }) {
  return (
    <div className="flex items-center gap-2">
      <Badge variant="outline">
        <HistoryIcon data-icon="inline-start" />
        Earlier test
      </Badge>
      <Button
        variant="outline"
        size="sm"
        render={<Link href={latestHref} />}
        nativeButton={false}
      >
        Go to latest test
      </Button>
    </div>
  )
}
