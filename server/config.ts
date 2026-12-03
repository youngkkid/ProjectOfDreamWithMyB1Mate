export function serverEnabled() {
  return process.env.UKLAD_SERVER === "1";
}

export function appOrigin() {
  const value = process.env.UKLAD_APP_ORIGIN;
  if (!value) throw new Error("UKLAD_APP_ORIGIN is required");
  const url = new URL(value);
  if (url.protocol !== "https:" || url.origin !== value) {
    throw new Error(
      "UKLAD_APP_ORIGIN must be an HTTPS origin without a trailing slash",
    );
  }
  return url.origin;
}

export function consent() {
  const terms = process.env.UKLAD_TERMS_VERSION;
  const privacy = process.env.UKLAD_PRIVACY_VERSION;
  const termsUrl = process.env.UKLAD_TERMS_URL;
  const privacyUrl = process.env.UKLAD_PRIVACY_URL;
  const test = process.env.UKLAD_TEST_CONSENT === "1";
  if (test) {
    if (
      !["localhost", "127.0.0.1", "[::1]"].includes(
        new URL(appOrigin()).hostname,
      )
    ) {
      throw new Error("Test consent requires a loopback origin");
    }
    return {
      test,
      terms: "test-1",
      privacy: "test-1",
      termsUrl: "/terms",
      privacyUrl: "/privacy",
    };
  }
  if (
    !terms ||
    !privacy ||
    !termsUrl ||
    !privacyUrl ||
    new URL(termsUrl).protocol !== "https:" ||
    new URL(privacyUrl).protocol !== "https:"
  ) {
    throw new Error("Approved consent versions and HTTPS URLs are required");
  }
  return { test, terms, privacy, termsUrl, privacyUrl };
}
