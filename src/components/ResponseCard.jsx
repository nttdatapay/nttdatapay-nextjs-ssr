import { useState } from "react";
import styles from "@/styles/ResponseCard.module.css";

const BADGES = {
  success: { title: "Successful", className: styles.success },
  pending: { title: "Pending", className: styles.pending },
  failed: { title: "Failed", className: styles.failed },
};

export default function ResponseCard({ outcome, merchTxnId, atomTxnId, statusCode, description, fullJson }) {
  const [showJson, setShowJson] = useState(false);
  const badge = BADGES[outcome];
  const rows = [
    ["Merchant Txn ID", merchTxnId],
    ["Atom Txn ID", atomTxnId],
    ["Status Code", statusCode],
    ["Description", description],
  ];

  return (
    <div className={styles.card}>
      <h1 className={styles.title}>Payment Result</h1>
      <div className={styles.badgeRow}>
        <span className={`${styles.badge} ${badge.className}`}>{badge.title}</span>
      </div>

      <div className={styles.details}>
        {rows.map(([label, value]) => (
          <div className={styles.row} key={label}>
            <span className={styles.label}>{label}</span>
            <span className={styles.value}>{value}</span>
          </div>
        ))}
      </div>

      <button type="button" className={styles.toggleButton} onClick={() => setShowJson(!showJson)}>
        {showJson ? "Hide Full Response" : "Show Full Response"}
      </button>
      {showJson && <pre className={styles.fullJson}>{fullJson}</pre>}

      {/* Full reload so the landing page creates a new order. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={styles.backLink} href="/">New Payment</a>
    </div>
  );
}
