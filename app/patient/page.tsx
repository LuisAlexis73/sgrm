import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Calendar, Clock, User, Plus, Settings } from "lucide-react";

export default async function PatientDashboard() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    redirect("/auth/login");
  }

  // Get patient profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "patient") {
    redirect("/auth/login");
  }

  // Get patient info
  const { data: patientInfo } = await supabase
    .from("patients")
    .select("*")
    .eq("id", user.id)
    .single();

  // Get upcoming appointments with doctor info
  const { data: upcomingAppointments } = await supabase
    .from("appointments")
    .select(
      `
      *,
      doctors (
        profiles (full_name, phone),
        specialization
      )
    `
    )
    .eq("patient_id", user.id)
    .gte("appointment_date", new Date().toISOString().split("T")[0])
    .order("appointment_date", { ascending: true })
    .order("appointment_time", { ascending: true })
    .limit(5);

  // Get recent appointments
  const { data: recentAppointments } = await supabase
    .from("appointments")
    .select(
      `
      *,
      doctors (
        profiles (full_name),
        specialization
      )
    `
    )
    .eq("patient_id", user.id)
    .lt("appointment_date", new Date().toISOString().split("T")[0])
    .order("appointment_date", { ascending: false })
    .limit(3);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "confirmed":
        return "bg-green-100 text-green-800";
      case "completed":
        return "bg-gray-100 text-gray-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      case "no_show":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const formatTime = (time: string) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="border-b border-blue-200 bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-blue-900">MedCare</h1>
            <span className="text-blue-600">Patient Dashboard</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-blue-700">
              Welcome, {profile.full_name || "Patient"}
            </span>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
            >
              <Link href="/patient/profile">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Link>
            </Button>
            <form action="/auth/logout" method="post">
              <Button
                variant="outline"
                size="sm"
                className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent cursor-pointer"
              >
                Sign Out
              </Button>
            </form>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-blue-900 mb-2">
            Welcome back, {profile.full_name || "Patient"}!
          </h2>
          <p className="text-blue-700">
            Manage your appointments and health information
          </p>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Button asChild className="h-20 bg-blue-600 hover:bg-blue-700">
            <Link
              href="/patient/book-appointment"
              className="flex flex-col items-center gap-2"
            >
              <Plus className="w-6 h-6" />
              Book Appointment
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-20 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link
              href="/patient/appointments"
              className="flex flex-col items-center gap-2"
            >
              <Calendar className="w-6 h-6" />
              View All Appointments
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-20 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link
              href="/patient/profile"
              className="flex flex-col items-center gap-2"
            >
              <User className="w-6 h-6" />
              Update Profile
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-20 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link
              href="/patient/medical-history"
              className="flex flex-col items-center gap-2"
            >
              <Clock className="w-6 h-6" />
              Medical History
            </Link>
          </Button>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Upcoming Appointments */}
          <Card className="border-blue-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Upcoming Appointments
              </CardTitle>
              <CardDescription className="text-blue-600">
                Your next scheduled appointments
              </CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingAppointments && upcomingAppointments.length > 0 ? (
                <div className="space-y-4">
                  {upcomingAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-4 bg-blue-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-blue-900">
                          Dr. {appointment.doctors?.profiles?.full_name}
                        </p>
                        <p className="text-sm text-blue-600">
                          {appointment.doctors?.specialization}
                        </p>
                        <p className="text-sm text-blue-700">
                          {formatDate(appointment.appointment_date)} at{" "}
                          {formatTime(appointment.appointment_time)}
                        </p>
                      </div>
                      <Badge className={getStatusColor(appointment.status)}>
                        {appointment.status}
                      </Badge>
                    </div>
                  ))}
                  <Button
                    asChild
                    variant="outline"
                    className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                  >
                    <Link href="/patient/appointments">
                      View All Appointments
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                  <p className="text-blue-600 mb-4">No upcoming appointments</p>
                  <Button asChild className="bg-blue-600 hover:bg-blue-700">
                    <Link href="/patient/book-appointment">
                      Book Your First Appointment
                    </Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Appointments */}
          <Card className="border-blue-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Recent Appointments
              </CardTitle>
              <CardDescription className="text-blue-600">
                Your appointment history
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentAppointments && recentAppointments.length > 0 ? (
                <div className="space-y-4">
                  {recentAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-blue-900">
                          Dr. {appointment.doctors?.profiles?.full_name}
                        </p>
                        <p className="text-sm text-blue-600">
                          {appointment.doctors?.specialization}
                        </p>
                        <p className="text-sm text-blue-700">
                          {formatDate(appointment.appointment_date)}
                        </p>
                      </div>
                      <Badge className={getStatusColor(appointment.status)}>
                        {appointment.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                  <p className="text-blue-600">No appointment history yet</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Profile Summary */}
        <Card className="border-blue-200 shadow-lg mt-8">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <User className="w-5 h-5" />
              Profile Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-blue-600">Email</p>
                <p className="font-medium text-blue-900">{profile.email}</p>
              </div>
              <div>
                <p className="text-sm text-blue-600">Phone</p>
                <p className="font-medium text-blue-900">
                  {profile.phone || "Not provided"}
                </p>
              </div>
              <div>
                <p className="text-sm text-blue-600">Date of Birth</p>
                <p className="font-medium text-blue-900">
                  {patientInfo?.date_of_birth
                    ? formatDate(patientInfo.date_of_birth)
                    : "Not provided"}
                </p>
              </div>
              <div>
                <p className="text-sm text-blue-600">Gender</p>
                <p className="font-medium text-blue-900 capitalize">
                  {patientInfo?.gender || "Not provided"}
                </p>
              </div>
            </div>
            <div className="mt-4">
              <Button
                asChild
                variant="outline"
                className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
              >
                <Link href="/patient/profile">Update Profile Information</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
