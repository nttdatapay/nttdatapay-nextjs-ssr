// Server-side only. Next.js loads .env; there are no hardcoded fallbacks for required values.
const REQUIRED = {
  requestKey: "REQUEST_ENCRYPTION_KEY",
  responseKey: "RESPONSE_ENCRYPTION_KEY",
  merchId: "MERCH_ID",
  clientSecret: "CLIENT_SECRET",
  product: "PRODUCT",
  customerAccountNo: "CUSTOMER_ACCOUNT_NO",
  customerEmail: "CUSTOMER_EMAIL",
  customerMobile: "CUSTOMER_MOBILE",
  oauthUrl: "OAUTH_URL",
  orderUrl: "ORDER_URL",
  returnUrl: "RETURN_URL",
  checkoutJsUrl: "NDPSI_JS_CDN_LINK",
};

/** Reads the kit settings, throwing on the first missing required value. */
export function getConfig(env = process.env) {
  const config = {};
  for (const [name, key] of Object.entries(REQUIRED)) {
    const value = (env[key] ?? "").trim();
    if (!value) {
      throw new Error(`Missing required value '${key}' in .env. Copy env.sample to .env and fill it in.`);
    }
    config[name] = value;
  }
  config.amount = (env.AMOUNT ?? "").trim() || "100.00";
  return config;
}
