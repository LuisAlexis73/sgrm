import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();

  // Verify user is authenticated
  const { data, error } = await supabase.auth.getUser();

  if (error || !data?.user) {
    redirect("/auth/login");
  }

  // Get user profile to determine role-based redirect
  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .single();

  if (profileError) {
    console.log("Profile error, details:", profileError);
  }

  // Redirect based on role
  if (profile?.role === "admin") {
    redirect("/admin");
  } else if (profile?.role === "doctor") {
    redirect("/doctor");
  } else {
    redirect("/patient");
  }

  // This should never be reached, but just in case
  return (
    <div className="flex min-h-svh w-full items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-blue-900 mb-4">
          Redirecting...
        </h1>
        <p className="text-blue-600">
          Please wait while we redirect you to your dashboard.
        </p>
      </div>
    </div>
  );
}
