// The test measures the whole HTTP transfer, including connection latency.
const endpoint = "https://speed.cloudflare.com/";

async function sample(url, init, read, timeout) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, {
      ...init, cache: "no-store", signal: controller.signal,
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return await read(response);
  } finally {
    clearTimeout(timer);
  }
}

export async function measureLatency() {
  const times = [];
  // Establish a connection before collecting up to four successful samples.
  for (let i = 0; i <= 4; i++) {
    const started = performance.now();
    try {
      await sample(endpoint + "__down?bytes=0&t=" + Date.now() + "_" + i,
        {}, response => response.arrayBuffer(), 3000);
      if (i) times.push(performance.now() - started);
    } catch {
      // A failed request says nothing about the latency of a successful one.
      if (times.length + 4 - i < 2) break;
    }
  }
  if (times.length < 2) throw new Error("Insufficient latency samples");
  times.sort((a, b) => a - b);
  const middle = Math.floor(times.length / 2);
  return Math.round((times[middle] + times[Math.floor((times.length - 1) / 2)]) / 2);
}

export async function measureTransfer(direction, onProgress = () => {}) {
  const upload = direction === "upload";
  const sizes = upload ? [50000, 150000, 400000] : [150000, 500000, 1500000, 3000000, 6000000];
  const started = performance.now();
  let transferred = 0;
  let rate = 0;
  for (const planned of sizes) {
    // Aim for at most 1.4 s per subsequent request on slower connections.
    const bytes = transferred
      ? Math.min(planned, Math.max(16000, Math.round(rate * 1e6 * 1.4 / 8)))
      : planned;
    const path = upload ? "__up?" : "__down?bytes=" + bytes + "&";
    const init = upload
      ? { method: "POST", headers: { "Content-Type": "text/plain" }, body: new Uint8Array(bytes) }
      : {};
    await sample(endpoint + path + "t=" + Date.now(), init, async response => {
      const reply = await response.arrayBuffer();
      if (!upload && reply.byteLength !== bytes) throw new Error("Incomplete download");
    }, 10000);
    transferred += bytes;
    const elapsed = performance.now() - started;
    if (elapsed <= 0) throw new Error("Insufficient clock precision");
    rate = transferred * 8 / (elapsed * 1000);
    onProgress(rate);
    if (elapsed >= 4000) break;
  }
  return rate;
}
