// Expand a decimal or scientific-notation value into whole digits without rounding.
function wholeDigits(text: string): string | undefined {
  const [mantissa, exponent = '0'] = text.toLowerCase().split('e');
  const [whole, fraction = ''] = mantissa.split('.');
  const digits = whole + fraction;
  const point = whole.length + Number(exponent);
  if (point <= 0 || /[1-9]/.test(digits.slice(point))) return;
  return digits.slice(0, point).padEnd(point, '0').replace(/^0+/, '');
}

export function parseDuration(text: string): number {
  const value = Number(text);
  if (!Number.isInteger(value) || value <= 0) return NaN;
  const decimal = text.trim().replace(/^\+/, '');
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(decimal)) return NaN;
  return wholeDigits(decimal) === wholeDigits(String(value)) ? value : NaN;
}
