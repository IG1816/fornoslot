"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeNotes } from "@/lib/sanitize";
import { bookingFormSchema } from "@/lib/validations";

export type BookingActionResult = { error?: string };

export async function createBookingAction(
  _prev: BookingActionResult,
  formData: FormData,
): Promise<BookingActionResult> {
  const locale = String(formData.get("locale") || "pt");
  const slug = String(formData.get("bakerySlug") || "");

  // Honeypot — bots fill hidden "website"
  const website = String(formData.get("website") || "");
  if (website.length > 0) {
    return { error: "rejected" };
  }

  const hdrs = await headers();
  const ip =
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("x-real-ip") ||
    "unknown";
  const limited = rateLimit(`booking:${ip}:${slug}`, 8, 60_000);
  if (!limited.ok) return { error: "rate_limited" };

  const parsed = bookingFormSchema.safeParse({
    bakerySlug: slug,
    customerName: formData.get("customerName"),
    customerPhone: formData.get("customerPhone"),
    customerEmail: formData.get("customerEmail") || "",
    locale: formData.get("locale") || "pt",
    slotStart: formData.get("slotStart"),
    slotEnd: formData.get("slotEnd"),
    notes: formData.get("notes") || "",
    website: "",
  });

  if (!parsed.success) return { error: "invalid_form" };

  const notes = sanitizeNotes(parsed.data.notes);
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("create_booking", {
    p_bakery_slug: parsed.data.bakerySlug,
    p_customer_name: parsed.data.customerName,
    p_customer_phone: parsed.data.customerPhone,
    p_customer_email: parsed.data.customerEmail || null,
    p_locale: parsed.data.locale,
    p_slot_start: parsed.data.slotStart,
    p_slot_end: parsed.data.slotEnd,
    p_notes: notes,
  });

  if (error || !data) {
    const msg = error?.message ?? "";
    if (msg.includes("slot_full")) return { error: "slot_full" };
    if (msg.includes("slot_not_available") || msg.includes("slot_misaligned")) {
      return { error: "slot_unavailable" };
    }
    if (msg.includes("slot_in_past")) return { error: "slot_past" };
    return { error: "booking_failed" };
  }

  // Do not log customer PII
  redirect(
    `/${locale}/b/${parsed.data.bakerySlug}/agendar/confirmacao?id=${data.id}`,
  );
}
