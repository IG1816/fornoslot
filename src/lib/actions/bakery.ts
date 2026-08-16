"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  availabilityRuleSchema,
  bakeryOnboardingSchema,
  bookingStatusSchema,
} from "@/lib/validations";
import type { ActionResult } from "@/lib/actions/auth";

export async function createBakeryAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const locale = String(formData.get("locale") || "pt");
  const parsed = bakeryOnboardingSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    timezone: formData.get("timezone") || "America/Sao_Paulo",
    locale_default: formData.get("locale_default") || "pt",
  });
  if (!parsed.success) return { error: "invalid_bakery" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "not_authenticated" };

  const { error } = await supabase.rpc("create_bakery_with_owner", {
    p_name: parsed.data.name,
    p_slug: parsed.data.slug,
    p_timezone: parsed.data.timezone,
    p_locale_default: parsed.data.locale_default,
  });

  if (error) {
    if (error.message?.includes("duplicate") || error.code === "23505") {
      return { error: "slug_taken" };
    }
    return { error: "create_failed" };
  }

  redirect(`/${locale}/painel`);
}

export async function saveAvailabilityAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const locale = String(formData.get("locale") || "pt");
  const bakeryId = String(formData.get("bakeryId") || "");
  if (!bakeryId) return { error: "missing_bakery" };

  const parsed = availabilityRuleSchema.safeParse({
    weekday: formData.get("weekday"),
    start_time: formData.get("start_time"),
    end_time: formData.get("end_time"),
    slot_minutes: formData.get("slot_minutes"),
    capacity: formData.get("capacity"),
  });
  if (!parsed.success) return { error: "invalid_rule" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "not_authenticated" };

  const start = `${parsed.data.start_time}:00`;
  const end = `${parsed.data.end_time}:00`;

  const { error } = await supabase.from("availability_rules").insert({
    bakery_id: bakeryId,
    weekday: parsed.data.weekday,
    start_time: start,
    end_time: end,
    slot_minutes: parsed.data.slot_minutes,
    capacity: parsed.data.capacity,
  });

  if (error) return { error: "save_failed" };

  revalidatePath(`/${locale}/painel`);
  return { success: true };
}

export async function deleteAvailabilityAction(
  ruleId: string,
  locale: string,
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("availability_rules")
    .delete()
    .eq("id", ruleId);

  if (error) return { error: "delete_failed" };
  revalidatePath(`/${locale}/painel`);
  return { success: true };
}

export async function updateBookingStatusAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const locale = String(formData.get("locale") || "pt");
  const parsed = bookingStatusSchema.safeParse({
    bookingId: formData.get("bookingId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return { error: "invalid_status" };

  const supabase = await createClient();
  const { error } = await supabase
    .from("bookings")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.bookingId);

  if (error) return { error: "update_failed" };

  revalidatePath(`/${locale}/painel`);
  return { success: true };
}
