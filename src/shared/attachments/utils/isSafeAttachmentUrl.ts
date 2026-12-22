/** Hosts are responsible for issuing and revoking their own blob URLs. */
export function isSafeAttachmentUrl(
  url: string,
  trustedOrigins: readonly string[] = [],
): boolean {
  if (
    !url ||
    url.trim() !== url ||
    url.startsWith('//') ||
    /[\\\p{Cc}]/u.test(url)
  ) {
    return false;
  }

  try {
    const base = 'https://relative.invalid';
    const parsed = new URL(url, base);

    if (parsed.username || parsed.password) return false;
    if (parsed.protocol === 'blob:') {
      return /^blob:(?:https?:\/\/[^/]+|null)\/[^/?#]+$/i.test(url);
    }
    if (!/^[a-z][\w+.-]*:/i.test(url)) return parsed.origin === base;

    return /^https:\/\//i.test(url) && trustedOrigins.includes(parsed.origin);
  } catch {
    return false;
  }
}
