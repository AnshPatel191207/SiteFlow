export function mobileError(value?: string) {
  if (!value?.trim()) return '';
  const digits = value.trim().replace(/[ ()-]/g, '');
  return /^(?:(?:\+?91)|0)?[6-9]\d{9}$/.test(digits)
    ? '' : 'Enter a 10-digit Indian mobile number, optionally starting with +91.';
}
export function validateMobile(value?: string) {
  const error = mobileError(value);
  if (error) throw new Error(error);
}

export function panError(value: string) {
  if (!value.trim()) return '';
  return /^[A-Z]{3}[ABCFGHJLPT][A-Z][0-9]{4}[A-Z]$/.test(value.trim().toUpperCase())
    ? '' : 'Enter a valid PAN, for example ABCPD1234E.';
}
