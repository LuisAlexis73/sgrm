"use server";

import { revalidatePath } from "next/cache";
import { supabaseAdmin } from "./supabase/client";
import { createClient } from "./supabase/server";

export async function createDoctor(formData: FormData) {
  const supabase = await createClient();

  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const full_name = formData.get("fullName") as string;
  const phone = formData.get("phone") as string;
  const specialization = formData.get("specialization") as string;
  const license_number = formData.get("licenseNumber") as string;
  const years_of_experience =
    parseInt(formData.get("yearsOfExperience") as string) || 0;
  const consultationFee =
    parseInt(formData.get("consultationFee") as string) || 0;

  if (!email || !password || !full_name || !specialization) {
    throw new Error("Missing required fields");
  }

  try {
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email,
        password,
      });

    if (authError) throw authError;

    const userId = authData.user.id;

    const { error: profileError } = await supabase.from("profiles").insert({
      id: userId,
      email,
      fullName: full_name,
      phone,
      role: "doctor",
    });

    if (profileError) throw profileError;

    const { error: doctorError } = await supabase.from("doctors").insert({
      id: userId,
      specialization,
      licenseNumber: license_number,
      yearsOfExperience: years_of_experience,
      consultationFee,
      is_active: true,
    });

    if (doctorError) throw doctorError;

    revalidatePath("/admin/doctors");

    return { success: true, message: "Doctor created successfully" };
  } catch (error) {
    throw new Error("Failed to create doctor", { cause: error });
  }
}

export async function deleteDoctor(doctorId: string) {
  try {
    await supabaseAdmin().from("doctors").delete().eq("id", doctorId);

    await supabaseAdmin().from("profiles").delete().eq("id", doctorId);

    await supabaseAdmin().auth.admin.deleteUser(doctorId);

    revalidatePath("/admin/doctors");
  } catch (error) {
    throw new Error("Failed to delete doctor", { cause: error });
  }
}
