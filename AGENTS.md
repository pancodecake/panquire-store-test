# Panquire theme instructions

Use [assets/panquire-ui.css](assets/panquire-ui.css) for storefront UI colors. Map every new or changed background, text color, border, gradient, and interaction state to its semantic tokens. Use the gold gradient for display headings and primary actions, surface-colored secondary actions, and a gold border for selected cards or outline actions. Keep secondary copy on the muted text token.

Reuse the existing button classes and Horizon token aliases. Keep the palette in one file. Ask for a design decision before expanding it. Product photos, logos, payment marks, and platform-managed content retain their own source colors.

Use the comparison secondary token for competitor highlights on the comparison page.

Keep core storefront content in Liquid, assets scoped to where they are used, and links crawlable. Preserve merchant content, locale handling, accessibility, and canonical URLs. Run Shopify Theme Check and verify affected surfaces at mobile and desktop widths before handoff.

## Shopify sync

Use GitHub main as the delivery branch for the connected panquire-store-test/main theme. Fetch main before starting changes to pick up Shopify editor commits. After verification, integrate and push to main so Shopify can sync the connected theme. The gh-pages branch is the static demo.
