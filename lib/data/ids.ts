export const specialVendorIds = ["built_own", "other"] as const

export function isFictional(vendorId: string): boolean {
  return vendorId.startsWith("fic_")
}

export function isAllowedSampleVendor(id: string): boolean {
  return isFictional(id) || (specialVendorIds as readonly string[]).includes(id)
}
