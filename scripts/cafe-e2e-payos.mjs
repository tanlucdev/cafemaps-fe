import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join } from "node:path";

const api = new URL(process.env.CAFE_E2E_PAYOS_API);
const port = Number(process.env.CAFE_E2E_PAYOS_PORT);
if (api.protocol !== "http:" || api.hostname !== "localhost" || !api.port || !port) {
  throw new Error("Use the local Cafe Maps test runner for the PayOS fixture.");
}
const { PayOS } = createRequire(join(process.env.CAFE_E2E_BACKEND_DIR, "package.json"))("@payos/node");
const checksumKey = process.env.PAYOS_CHECKSUM_KEY;
const signer = new PayOS({ clientId: "fixture", apiKey: "fixture", checksumKey });
const sign = (data) => signer.crypto.createSignatureFromObj(data, checksumKey);
const orders = new Map();

function json(response, status, data) {
  response.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(data));
}

createServer(async (request, response) => {
  try {
    const path = new URL(request.url, "http://localhost").pathname;
    if (path === "/ready") return json(response, 200, { ok: true });
    if (request.method === "POST" && path === "/v2/payment-requests") {
      const chunks = [];
      for await (const chunk of request) chunks.push(chunk);
      const checkout = JSON.parse(Buffer.concat(chunks).toString());
      if (await signer.crypto.createSignatureOfPaymentRequest(checkout, checksumKey) !== checkout.signature) {
        return json(response, 400, { code: "invalid-signature" });
      }
      const event = {
        orderCode: checkout.orderCode, amount: checkout.amount, currency: "VND", description: checkout.description,
        paymentLinkId: randomUUID(), accountNumber: "0000000000", reference: `LOCAL${checkout.orderCode}`,
        transactionDateTime: "2026-11-26 09:00:00", code: "00", desc: "success",
      };
      orders.set(event.orderCode, event);
      const data = {
        ...event, accountName: "Local fixture", bin: "000000", status: "PENDING",
        checkoutUrl: "https://pay.payos.vn/web/local-fixture-only", qrCode: "Cafe Maps local webhook fixture. No transfer.",
      };
      return json(response, 200, { code: "00", desc: "success", data, signature: await sign(data) });
    }
    const order = orders.get(Number(/^\/deliver\/(\d+)$/.exec(path)?.[1]));
    if (request.method !== "POST" || !order) return json(response, 404, { error: "Unknown fixture order" });
    const signature = request.headers["x-fixture-invalid-signature"] ? "invalid" : await sign(order);
    const webhook = await fetch(`${api.href}/payments/payos/webhook`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "00", desc: "success", success: true, data: order, signature }),
    });
    return json(response, webhook.status, await webhook.json());
  } catch (error) {
    return json(response, 500, { error: error.message });
  }
}).listen(port, "127.0.0.1");
