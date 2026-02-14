import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error(
    "STRIPE_SECRET_KEY is not defined. Please add it to your .env file.",
  );
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2024-12-18.acacia",
  typescript: true,
  appInfo: {
    name: "ShopNext",
    version: "0.1.0",
    url: "https://github.com/nicolaslumbert/shopnext-ecommerce",
  },
});

/**
 * Format a price in cents to a display string.
 * Stripe works with amounts in the smallest currency unit (cents for USD).
 */
export function formatAmountForStripe(amount: number, currency: string): number {
  const numberFormat = new Intl.NumberFormat(["en-US"], {
    style: "currency",
    currency,
    currencyDisplay: "symbol",
  });

  const parts = numberFormat.formatToParts(amount);
  let decimalDigits = 0;

  for (const part of parts) {
    if (part.type === "fraction") {
      decimalDigits = part.value.length;
    }
  }

  return Math.round(amount * Math.pow(10, decimalDigits));
}

/**
 * Format an amount from Stripe (in cents) to a human-readable string.
 */
export function formatAmountFromStripe(
  amount: number,
  currency: string,
): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount / 100);
}

export default stripe;
