# Lovla book shop

`/shop` turns a couple's photos into a printed coloring book or magazine. `/shop/order/<key>` is the customer's private order page. `/shop/orders` is the owner's list, opened from the link in the order emails.

## How it fits together

- The website draws pages and holds no keys. `lib/shop/render.ts` is the only code that says how a page looks, so the editor, the flip-through and the print PDFs always match.
- Orders, payment, drawing, follow-ups and printing live in the `print-shop` function, next to the Lovla app's own database. Its address is in `lib/shop/config.ts`.
- Two jobs come back to the website because it has the page renderer and the mail key: `/api/shop/print` makes the two print PDFs, and `/api/shop/send` sends one email. Each arrives as an id and a signature, and the route asks the function what to do.
- `lib/shop/pricing.ts` is the price list. The browser shows it and the function charges from its own copy, so change both together by redeploying the function.
- `lib/shop/server/letters.ts` holds every email.

An order moves through `awaiting_payment`, `drawing`, `review`, `approved`, `printing`, `shipped`, `delivered`.

Run `npm run check:shop` after changing templates, page order or prices.
