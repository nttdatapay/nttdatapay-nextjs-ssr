import Script from "next/script";
import { useEffect, useState } from "react";
import styles from "@/styles/CheckoutCard.module.css";

const LOGO_URL = "https://in.nttdatapay.com/docs/adaptis-light-theme.webp";

export default function CheckoutCard({ orderId, merchId, amount, checkout, checkoutJsUrl, requestJson }) {
  const [loading, setLoading] = useState(false);
  const [showJson, setShowJson] = useState(false);

  useEffect(() => {
    function onMessage(event) {
      if (event.data === "cancelTransaction") {
        alert("Payment cancelled");
        setLoading(false);
      }
      if (event.data === "sessionTimeout") {
        alert("Session expired. Please try again.");
        setLoading(false);
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  function payNow() {
    if (!window.AtomPaynetz) {
      alert("Checkout is still loading. Please try again.");
      return;
    }
    setLoading(true);
    new window.AtomPaynetz({ atomTokenId: orderId, merchId, ...checkout }, "uat");
  }

  return (
    <div className={styles.card}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.brand} src={LOGO_URL} alt="NTT DATA Payment Services" />
      <h1 className={styles.title}>NTTDATA Payment Gateway</h1>
      <p className={styles.subtitle}>Review your order and proceed to secure checkout</p>

      <div className={styles.summary}>
        <div className={styles.summaryRow}>
          <span className={styles.label}>Order Id</span>
          <span className={styles.value}>{orderId}</span>
        </div>
        <div className={styles.summaryRow}>
          <span className={styles.label}>Merchant Id</span>
          <span className={styles.value}>{merchId}</span>
        </div>
        <div className={`${styles.summaryRow} ${styles.amount}`}>
          <span className={styles.label}>Amount</span>
          <span className={styles.value}>&#8377;{amount}</span>
        </div>
      </div>

      <button type="button" className={styles.payButton} onClick={payNow} disabled={loading}>
        {loading && <span className={styles.spinner} />}
        <span>{loading ? "Processing..." : "Pay Now"}</span>
      </button>

      <p className={styles.secureNote}>&#128274; You will be redirected to a secure payment page</p>

      <button type="button" className={styles.toggleJson} onClick={() => setShowJson(!showJson)}>
        {showJson ? "Hide JSON Request" : "Show JSON Request"}
      </button>
      {showJson && <pre className={styles.requestJson}>{requestJson}</pre>}

      <Script src={checkoutJsUrl} />
    </div>
  );
}
