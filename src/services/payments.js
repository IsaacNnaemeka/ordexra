export const PAYMENT_OUTCOMES = [
  { id:"success", label:"Successful payment" }, { id:"failed", label:"Failed payment" },
  { id:"pending", label:"Pending payment" }, { id:"later", label:"Pay later" },
];
export async function runTestPayment({ outcome="success", businessSlug, items, method }={}) {
  if (outcome === "later") return {status:"unpaid",reference:null,message:"Payment deferred"};
  if ((import.meta.env.VITE_PAYMENTS_MODE || "mock") !== "mock") throw new Error("Only mock payments are available in this local test build.");
  // Replace this call with the real Paystack/Flutterwave adapter in production.
  return api.mockPayment({ outcome, businessSlug, items, method });
}
import { api } from "./api";
