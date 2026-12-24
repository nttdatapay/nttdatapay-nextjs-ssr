import Head from "next/head";
import ResponseCard from "@/components/ResponseCard";
import { getConfig } from "@/lib/config";
import { readFormBody } from "@/lib/readFormBody";
import { parseGatewayResponse } from "@/lib/responseService";

// The gateway POSTs its result here; any other method is a 404.
export async function getServerSideProps({ req, res }) {
  if (req.method !== "POST") {
    return { notFound: true };
  }
  res.setHeader("Cache-Control", "no-store");
  try {
    const { responseKey } = getConfig();
    const form = await readFormBody(req);
    return { props: { result: parseGatewayResponse(form.get("encData"), responseKey) } };
  } catch (error) {
    res.statusCode = 400;
    return { props: { error: error.message } };
  }
}

export default function ResponsePage({ result, error }) {
  return (
    <>
      <Head>
        <title>Payment Result</title>
      </Head>
      {error ? (
        <div>
          <h2>Error in Response:</h2>
          <pre>{error}</pre>
        </div>
      ) : (
        <ResponseCard {...result} />
      )}
    </>
  );
}
