/**
 * Payment gateway port (Plan D5). Production: Razorpay through its SDK (lib/server/razorpay.ts).
 * Tests: an in-memory fake. Calls here are never made inside a database transaction.
 */
export interface PaymentGateway {
  readonly name: "razorpay";
  /** The gateway order fixes the amount the devotee can pay. */
  createOrder(input: { amountPaise: number; receipt: string; notes: Record<string, string> }): Promise<{ id: string }>;
  /** Partial or full refund; `notes.refund_id` = our refund row, used to find it again after a timeout. */
  refund(input: { paymentId: string; amountPaise: number; notes: Record<string, string> }): Promise<{ id: string }>;
  /** A refund we already asked for (matched by notes.refund_id), or null. */
  findRefund(input: { paymentId: string; refundId: string }): Promise<{ id: string } | null>;
}
