// Defaults for the demo: which product and category the app opens on.

export const DEMO_VENDOR_ID = "fic_example_auth"

// The account's own products: each gets its own dashboard at /[product].
// Competitors are never listed here; comparisons with them live in Matchups.
export const ACCOUNT_PRODUCT_IDS = [DEMO_VENDOR_ID]
export const DEMO_CATEGORY = "auth"

export const categoryLabels: Record<string, string> = {
  auth: "Authentication",
}
