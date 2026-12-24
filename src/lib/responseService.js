import { decrypt } from "./atomCrypto";

function pick(source, ...keys) {
  const value = keys.reduce((current, key) => current?.[key], source);
  return value === undefined || value === null || value === "" ? "N/A" : String(value);
}

function outcomeFor(statusCode) {
  if (statusCode === "OTS0000") return "success";
  if (statusCode === "OTS0551") return "pending";
  return "failed";
}

/** Decrypts the gateway callback and returns the fields shown on the result page. */
export function parseGatewayResponse(encData, responseKey) {
  const decoded = JSON.parse(decrypt(encData, responseKey));
  const instrument = decoded.payInstrument ?? {};
  const statusCode = pick(instrument, "responseDetails", "statusCode");

  return {
    outcome: outcomeFor(statusCode),
    merchTxnId: pick(instrument, "merchDetails", "merchTxnId"),
    atomTxnId: pick(instrument, "payDetails", "atomTxnId"),
    statusCode,
    description: pick(instrument, "responseDetails", "description"),
    fullJson: JSON.stringify(decoded, null, 2),
  };
}
