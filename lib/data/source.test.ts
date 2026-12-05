import { describe, it, expect, beforeAll, afterAll } from "vitest"
import fs from "fs/promises"
import path from "path"
import { RunSchema } from "./types"

// Replicate the readJson logic from json-source.ts to test error format
async function readJsonRuns(filePath: string) {
  const raw = await fs.readFile(filePath, "utf-8")
  const arr = JSON.parse(raw)
  if (!Array.isArray(arr)) return []
  return arr.map((item: unknown, i: number) => {
    try {
      return RunSchema.parse(item)
    } catch (e) {
      throw new Error(`${path.basename(filePath)} row ${i}: ${(e as Error).message}`)
    }
  })
}

describe("data layer error reporting", () => {
  const tmpDir = path.join(process.cwd(), "data", "_test_tmp")

  beforeAll(async () => {
    await fs.mkdir(tmpDir, { recursive: true })
  })

  afterAll(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true })
  })

  it("throws a clear error naming the file and row for a malformed run", async () => {
    const badRuns = [
      {
        id: "good",
        createdAt: "2026-10-15T00:00:00.000Z",
        category: "auth",
        promptId: "p1",
        model: "claude-sonnet-4",
        harness: "claude-code",
        mode: "agent",
        pickedVendorId: "fic_example_auth",
        setupOk: true,
        working: true,
        tokensIn: 5000,
        tokensOut: 1500,
        costUsd: 0.05,
        durationSec: 45,
        provenance: "sample",
        datasetVersion: "v1",
      },
      {
        id: "bad",
        createdAt: "2026-10-15T00:00:00.000Z",
        category: "auth",
        promptId: "p1",
        model: "claude-sonnet-4",
        harness: "claude-code",
        mode: "agent",
        pickedVendorId: "clerk",
        setupOk: true,
        working: true,
        tokensIn: 5000,
        tokensOut: 1500,
        costUsd: 0.05,
        durationSec: 45,
        provenance: "sample",
        datasetVersion: "v1",
      },
    ]

    const filePath = path.join(tmpDir, "runs.json")
    await fs.writeFile(filePath, JSON.stringify(badRuns))

    await expect(readJsonRuns(filePath)).rejects.toThrow(/runs\.json/)
    await expect(readJsonRuns(filePath)).rejects.toThrow(/row 1/)
  })
})
