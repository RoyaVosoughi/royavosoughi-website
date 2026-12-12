/** mailto: link for an address a visitor typed. Encoded so it can't carry extra fields such as bcc. */
export function mailtoHref(email: string): string {
  return `mailto:${encodeURIComponent(email).replace("%40", "@")}`;
}
