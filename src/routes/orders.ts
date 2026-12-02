import { writesAllowed } from "../http";
import { apiError, createPurchase, validatePurchaseInput } from "../services/purchase";

type OrderEnv = {
  DB: D1Database;
  WRITES_ENABLED?: string;
};

export async function handleOrder(request: Request, env: OrderEnv): Promise<Response> {
  // 1. Check the write guard.
  if (!writesAllowed(env.WRITES_ENABLED)) {
    return apiError(403, "WRITES_DISABLED", "Purchases and other writes are disabled.");
  }

  // 2. Parse the JSON request body.
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return apiError(400, "INVALID_INPUT", "Invalid JSON body.");
  }

  // 3. Validate purchase payload.
  const input = validatePurchaseInput(rawBody);
  if (!input) {
    return apiError(400, "INVALID_INPUT", "Invalid purchase input.");
  }

  // 4. Execute atomic purchase service.
  try {
    return await createPurchase(env.DB, input);
  } catch (err) {
    console.error("Order service failed", err);
    return apiError(500, "INTERNAL_ERROR", "Purchase could not be completed.");
  }
}
