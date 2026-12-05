import { RunSchema, ToolCallSchema, SuggestionSchema, VendorSchema, PromptSchema, TrafficSourceSchema, TrafficPointSchema } from '../lib/data/types'
import fs from 'fs'
import path from 'path'

const dir = path.join(process.cwd(), 'data', 'sample')
const runs = JSON.parse(fs.readFileSync(path.join(dir, 'runs.json'), 'utf-8'))
const tcs = JSON.parse(fs.readFileSync(path.join(dir, 'tool-calls.json'), 'utf-8'))
const sugs = JSON.parse(fs.readFileSync(path.join(dir, 'suggestions.json'), 'utf-8'))
const vendors = JSON.parse(fs.readFileSync(path.join(dir, 'vendors.json'), 'utf-8'))
const prompts = JSON.parse(fs.readFileSync(path.join(dir, 'prompts.json'), 'utf-8'))
const trafficSources = JSON.parse(fs.readFileSync(path.join(dir, 'traffic-sources.json'), 'utf-8'))
const traffic = JSON.parse(fs.readFileSync(path.join(dir, 'traffic.json'), 'utf-8'))

let errors = 0
for (const [i, r] of runs.entries()) {
  const res = RunSchema.safeParse(r)
  if (!res.success) { console.error('Run', i, JSON.stringify(res.error.issues)); errors++ }
}
for (const [i, t] of tcs.entries()) {
  const res = ToolCallSchema.safeParse(t)
  if (!res.success) { console.error('TC', i, JSON.stringify(res.error.issues)); errors++ }
}
for (const [i, s] of sugs.entries()) {
  const res = SuggestionSchema.safeParse(s)
  if (!res.success) { console.error('Sug', i, JSON.stringify(res.error.issues)); errors++ }
}
for (const [i, v] of vendors.entries()) {
  const res = VendorSchema.safeParse(v)
  if (!res.success) { console.error('Vendor', i, JSON.stringify(res.error.issues)); errors++ }
}
for (const [i, p] of prompts.entries()) {
  const res = PromptSchema.safeParse(p)
  if (!res.success) { console.error('Prompt', i, JSON.stringify(res.error.issues)); errors++ }
}
for (const [i, t] of trafficSources.entries()) {
  const res = TrafficSourceSchema.safeParse(t)
  if (!res.success) { console.error('TrafficSource', i, JSON.stringify(res.error.issues)); errors++ }
}
for (const [i, t] of traffic.entries()) {
  const res = TrafficPointSchema.safeParse(t)
  if (!res.success) { console.error('Traffic', i, JSON.stringify(res.error.issues)); errors++ }
}
console.log(`Validated: ${runs.length} runs, ${tcs.length} tool calls, ${sugs.length} suggestions, ${vendors.length} vendors, ${prompts.length} prompts, ${trafficSources.length} traffic sources, ${traffic.length} traffic rows`)
console.log(errors === 0 ? 'ALL ROWS VALID' : errors + ' errors')
