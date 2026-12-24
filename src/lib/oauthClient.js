const TIMEOUT_MS = 30000;

/** OAuth 2.0 client-credentials call; resolves to the access token. */
export async function getAccessToken({ oauthUrl, merchId, clientSecret }) {
  const credentials = Buffer.from(`${merchId}:${clientSecret}`).toString("base64");

  let response;
  try {
    response = await fetch(`${oauthUrl}?merchId=${encodeURIComponent(merchId)}`, {
      method: "POST",
      headers: { Authorization: `Basic ${credentials}` },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(`Failed to obtain access token: Request Error: ${error.message}`);
  }

  if (response.status !== 200) {
    throw new Error(`Failed to obtain access token: HTTP Error: ${response.status}`);
  }

  const data = await response.json().catch(() => {
    throw new Error("Failed to obtain access token: Failed to parse JSON response");
  });

  if (!data?.access_token) {
    throw new Error("Failed to obtain access token: Access token not found in response");
  }
  return data.access_token;
}
