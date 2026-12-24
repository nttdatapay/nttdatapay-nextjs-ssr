# NTTDATA Payment Services India - Next.js SSR Integration Kit (OTSv2)

A server-rendered Next.js sample merchant application that shows how to accept
payments through the NTTDATA Payment Gateway. Use it to see the complete flow
working, then copy the parts you need into your own application.

It gets an OAuth 2.0 access token, creates an order with the Order API, opens
the hosted checkout and displays the payment result. Requests and responses are
encrypted with AES-256-GCM.

## Features

- OAuth 2.0 client-credentials authentication
- Order creation through the Order API
- AES-256-GCM encryption and decryption using the Node.js built-in `crypto`
- Server-side rendering, so keys and the client secret never reach the browser
- Checkout page with order summary and **Pay Now** button
- Result page for successful, pending and failed payments
- Configuration through a `.env` file

## Contents

```
.gitignore
env.sample                     settings template, copy to .env
eslint.config.mjs              lint rules
jsconfig.json                  "@/" import alias for src/
LICENSE
next.config.mjs                Next.js settings
package.json                   scripts and dependencies
package-lock.json              locked dependency versions
README.md
src/
  pages/
    index.jsx                  checkout page (/)
    response.jsx               payment result page (/response)
    _app.jsx                   loads global styles
    _document.jsx              HTML document
  components/
    CheckoutCard.jsx           order summary, Pay Now, checkout launch
    ResponseCard.jsx           payment result details
  lib/                         server-side gateway logic
    config.js                  loads and validates settings
    atomCrypto.js              AES-256-GCM encrypt and decrypt
    oauthClient.js             OAuth 2.0 access token
    orderService.js            Order API request and response
    responseService.js         decodes the payment result
    readFormBody.js            reads the gateway POST (100 KB limit)
  styles/
    globals.css
    CheckoutCard.module.css
    ResponseCard.module.css
```

## Requirements

- Node.js 22.13 or later
- npm
- From the Merchant Console: merchant ID, OAuth client secret and AES-GCM request and response keys

## Getting started

### 1. Install

```bash
npm install
```

### 2. Configure

```bash
cp env.sample .env
```

Fill in `.env`:

| Variable | Required | Description |
|---|---|---|
| `REQUEST_ENCRYPTION_KEY` | Yes | Base64 256-bit key used to encrypt requests |
| `RESPONSE_ENCRYPTION_KEY` | Yes | Base64 256-bit key used to decrypt responses |
| `MERCH_ID` | Yes | Merchant ID |
| `CLIENT_SECRET` | Yes | OAuth client secret |
| `PRODUCT` | Yes | Product code |
| `CUSTOMER_ACCOUNT_NO` | Yes | Customer account number |
| `CUSTOMER_EMAIL` | Yes | Customer email |
| `CUSTOMER_MOBILE` | Yes | Customer mobile number |
| `OAUTH_URL` | Yes | OAuth token endpoint |
| `ORDER_URL` | Yes | Order API endpoint |
| `RETURN_URL` | Yes | URL the gateway posts the result to, for example `http://127.0.0.1:3000/response` |
| `NDPSI_JS_CDN_LINK` | Yes | Checkout script URL |
| `AMOUNT` | No | Amount to charge (default `100.00`) |

`env.sample` contains the UAT endpoint URLs. Next.js expands `$` in `.env`
values, so write a literal `$` as `\$`.

### 3. Run

```bash
npm run dev                      # development
npm run build && npm start       # production build
```

Open http://127.0.0.1:3000. Both commands accept connections from this machine
only; change the `-H` option in `package.json` to serve other hosts.

## How it works

```
Browser              Your Next.js server                NTTDATA gateway
   |  GET /                 |                                  |
   |----------------------->|  1. OAuth token request -------->|
   |                        |  2. Order API (encrypted) ------>|
   |                        |<------------------------- orderId|
   |<------- checkout page  |                                  |
   |  3. Pay Now: hosted checkout ---------------------------->|
   |  4. POST /response (encrypted result) <-------------------|
   |----------------------->|  decrypt                         |
   |<--------- result page  |                                  |
```

A new order is created each time `/` is loaded.

## Integration guide

### Step 1: Copy the gateway logic

Copy `src/lib/` into your application and add the variables above to your
environment. These files run on the server only; do not import them into
browser code.

### Step 2: Create an order

Call `createOrder` on the server, with the amount and customer details of your
own order:

```js
import { getConfig } from "@/lib/config";
import { createOrder } from "@/lib/orderService";

const config = {
  ...getConfig(),
  amount: "250.00",
  customerEmail: order.email,
  customerMobile: order.mobile,
};
const { orderId, payload } = await createOrder(config);
const { merchTxnId } = payload.payInstrument.merchDetails; // store this with your order
```

`createOrder` performs both gateway calls:

| Call | Request |
|---|---|
| OAuth | `POST {OAUTH_URL}?merchId={MERCH_ID}` with `Authorization: Basic base64(merchId:clientSecret)`; returns `access_token` |
| Order API | `POST {ORDER_URL}` with `Authorization: Bearer {access_token}`, form fields `encData` and `merchId`; returns `orderId` |

`encData` is the encrypted form of this JSON:

```json
{
  "payInstrument": {
    "headDetails": { "version": "OTSv1.1", "api": "ORDER_API", "platform": "FLASH" },
    "merchDetails": { "merchId": "...", "merchTxnId": "...", "merchTxnDate": "YYYY-MM-DD HH:MM:SS" },
    "payDetails": {
      "amount": "250.00",
      "product": "...",
      "custAccNo": "...",
      "txnCurrency": "INR",
      "prodDetails": [{ "prodName": "...", "prodAmount": "250.00" }]
    },
    "custDetails": { "custEmail": "...", "custMobile": "..." },
    "extras": { "udf1": "", "udf2": "", "udf3": "", "udf4": "", "udf5": "" }
  }
}
```

`merchTxnDate` is in UTC. Use `udf1` to `udf5` for your own reference values.

### Step 3: Open the checkout

Load the checkout script in the browser, then pass it the `orderId`:

```js
new window.AtomPaynetz(
  {
    atomTokenId: orderId,
    merchId,
    custEmail,
    custMobile,
    returnUrl,
  },
  "uat",
);
```

The script sends `cancelTransaction` and `sessionTimeout` messages to the page.
See `src/components/CheckoutCard.jsx` for handling them.

### Step 4: Handle the result

The gateway posts `encData` to your `RETURN_URL`. Decrypt it on the server:

```js
import { readFormBody } from "@/lib/readFormBody";
import { parseGatewayResponse } from "@/lib/responseService";

const form = await readFormBody(req);
const result = parseGatewayResponse(form.get("encData"), getConfig().responseKey);
// { outcome, merchTxnId, atomTxnId, statusCode, description, fullJson }
```

| Status code | `outcome` |
|---|---|
| `OTS0000` | `success` |
| `OTS0551` | `pending` |
| Any other | `failed` |

Before fulfilling an order, match `merchTxnId` with the order you stored, and
check its amount and status.

### Encryption format

AES-256-GCM, using the base64-decoded 32-byte key directly. The encrypted value
is the base64 form of:

```
IV (12 bytes) || ciphertext || authentication tag (16 bytes)
```

Requests use the request key and responses use the response key.

## Troubleshooting

| Problem | What to check |
|---|---|
| `Missing required value '...' in .env` | The named variable is empty or `.env` is missing |
| `Failed to obtain access token` | `OAUTH_URL`, `MERCH_ID` and `CLIENT_SECRET` |
| `Invalid key length` | Each key must be the base64 form of 32 bytes |
| `Order API HTTP Error` | `ORDER_URL` and the merchant account setup |
| Result page does not appear after payment | `RETURN_URL` must point to `/response` on your application |
| `Checkout is still loading` | `NDPSI_JS_CDN_LINK` is reachable from the browser |

## Security

- Never commit `.env` or put keys or secrets in source code. Use a secrets manager in production.
- Use only test data in UAT.
- Do not log keys, tokens, or decrypted request and response data.

Best practices:
https://in.nttdatapay.com/docs/integration-guide/Integration-Kits/best-practices

## Before going live

- Replace `OAUTH_URL`, `ORDER_URL`, `NDPSI_JS_CDN_LINK` and `RETURN_URL` with production values, using HTTPS.
- Change the `"uat"` checkout mode in `src/components/CheckoutCard.jsx` to the production value given in the integration guide.
- Store each order on your server and verify the result against it.
- Take the amount and customer details from your own order data instead of `.env`.
- Remove the **Show JSON Request** and **Show Full Response** panels, which display customer and transaction data.
- Add rate limiting to `/`, because every request creates an order.
