function digits(value) {
  return value.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));
}

export function operatorCodes(mccInput, mncInput) {
  const mcc = digits(mccInput);
  const mnc = digits(mncInput);
  if (!/^\d{3}$/.test(mcc)) throw new RangeError("أدخل رمز الدولة من ثلاثة أرقام.");
  if (mnc && !/^\d{2,3}$/.test(mnc)) throw new RangeError("أدخل رمز الشبكة من رقمين أو ثلاثة، أو اتركه فارغًا.");
  return mnc ? { mcc, mnc } : { mcc };
}

export async function readList(name, filters = {}) {
  const url = new URL(name, "https://api.connecttag.app/v1/master-data/");
  url.search = new URLSearchParams(filters);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw Object.assign(new Error("Service unavailable"), { status: response.status });
    const data = await response.json();
    if (data?.success !== true || !Array.isArray(data.result)) throw new Error("Invalid list");
    return data.result;
  } finally {
    clearTimeout(timeout);
  }
}
