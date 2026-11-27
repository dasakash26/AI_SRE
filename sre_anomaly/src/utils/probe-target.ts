const approvedOrigins = new Set(
  (process.env.MONITORING_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
);

export function probeTarget(value: string): string | null {
  const url = URL.parse(value);
  if (
    !url ||
    !["http:", "https:"].includes(url.protocol) ||
    url.username || url.password || url.search || url.hash
  ) {
    return null;
  }

  if ((process.env.NODE_ENV === "production" || approvedOrigins.size > 0) &&
      !approvedOrigins.has(url.origin)) {
    return null;
  }

  url.pathname = `${url.pathname.replace(/\/+$/, "")}/health`;
  return url.href;
}
