"use client"

import { PlugIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"

export function ConnectSourceButton({ sourceLabel }: { sourceLabel: string }) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() =>
        toast("Connecting data sources is coming soon", {
          description: `${sourceLabel} can't be connected in this demo yet.`,
        })
      }
    >
      <PlugIcon data-icon="inline-start" />
      Connect
    </Button>
  )
}
