import { FlaskConicalIcon } from "lucide-react"

import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

export function NoRunsYet() {
  return (
    <Empty className="border">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <FlaskConicalIcon />
        </EmptyMedia>
        <EmptyTitle>No test runs yet</EmptyTitle>
        <EmptyDescription>
          Numbers show here after the first test round.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
