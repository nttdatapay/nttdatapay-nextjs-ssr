import { randomUUID } from "node:crypto";
import { decrypt, encrypt } from "./atomCrypto";
import { getAccessToken } from "./oauthClient";

const TIMEOUT_MS = 30000;

/** Builds the ORDER_API payInstrument payload. */
export function buildOrderPayload(config, now = new Date()) {
  const { merchId, product, amount } = config;
  return {
    payInstrument: {
      headDetails: { version: "OTSv1.1", api: "ORDER_API", platform: "FLASH" },
      merchDetails: {
        merchId,
        merchTxnId: randomUUID().replaceAll("-", "").slice(0, 12),
        merchTxnDate: now.toISOString().slice(0, 19).replace("T", " "),
      },
      payDetails: {
        amount,
        product,
        custAccNo: config.customerAccountNo,
        txnCurrency: "INR",
        prodDetails: [{ prodName: product, prodAmount: amount }],
      },
      custDetails: { custEmail: config.customerEmail, custMobile: config.customerMobile },
      extras: { udf1: "", udf2: "", udf3: "", udf4: "", udf5: "" },
    },
  };
}

function parseOrderResponse(text, responseKey) {
  if (text.includes("merchId=") && text.includes("encData=")) {
    const encData = new URLSearchParams(text).get("encData");
    return JSON.parse(decrypt(encData, responseKey));
  }
  return JSON.parse(text);
}

/** Runs OAuth then the Order API; resolves to the order id and the plain payload sent. */
export async function createOrder(config) {
  const accessToken = await getAccessToken(config);
  const payload = buildOrderPayload(config);
  const encData = encrypt(JSON.stringify(payload), config.requestKey);

  const response = await fetch(config.orderUrl, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: `encData=${encodeURIComponent(encData)}&merchId=${encodeURIComponent(config.merchId)}`,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (response.status !== 200) {
    throw new Error(`Order API HTTP Error: ${response.status}`);
  }

  const data = parseOrderResponse(await response.text(), config.responseKey);

  let orderId = data.orderId;
  if (!orderId && data.responseDetails?.txnStatusCode === "OTS0000") {
    orderId = data.atomTokenId;
  }
  if (!orderId) {
    throw new Error(data.responseDetails?.message ?? "Transaction failed");
  }
  return { orderId: String(orderId), payload };
}
