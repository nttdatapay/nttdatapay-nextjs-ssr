import Head from "next/head";
import CheckoutCard from "@/components/CheckoutCard";
import { getConfig } from "@/lib/config";
import { createOrder } from "@/lib/orderService";

export async function getServerSideProps({ res }) {
  res.setHeader("Cache-Control", "no-store");
  try {
    const config = getConfig();
    const { orderId, payload } = await createOrder(config);
    return {
      props: {
        orderId,
        merchId: config.merchId,
        amount: config.amount,
        checkout: {
          custEmail: config.customerEmail,
          custMobile: config.customerMobile,
          returnUrl: config.returnUrl,
        },
        checkoutJsUrl: config.checkoutJsUrl,
        requestJson: JSON.stringify(payload, null, 2),
      },
    };
  } catch (error) {
    res.statusCode = 502;
    return { props: { error: error.message } };
  }
}

export default function LandingPage({ error, ...order }) {
  return (
    <>
      <Head>
        <title>NTTDATA Payment Gateway</title>
      </Head>
      {error ? (
        <div>
          <h2>Error:</h2>
          <pre>{error}</pre>
        </div>
      ) : (
        <CheckoutCard {...order} />
      )}
    </>
  );
}
