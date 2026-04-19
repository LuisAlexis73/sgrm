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
import {
  Users,
  Calendar,
  UserCheck,
  Activity,
  Settings,
  Shield,
} from "lucide-react";

export default async function AdminDashboard() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) {
    redirect("/auth/login");
  }

  // Get admin profile
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile || profile.role !== "admin") {
    redirect("/auth/login");
  }

  // Get system statistics
  const { count: totalUsers } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true });

  const { count: totalPatients } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "patient");

  const { count: totalDoctors } = await supabase
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "doctor");

  const { count: totalAppointments } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true });

  const { count: todayAppointments } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("appointment_date", new Date().toISOString().split("T")[0]);

  const { count: pendingAppointments } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("status", "scheduled");

  // Get recent appointments with user info
  const { data: recentAppointments } = await supabase
    .from("appointments")
    .select(
      `
      *,
      patients (
        profiles (full_name)
      ),
      doctors (
        profiles (full_name),
        specialization
      )
    `
    )
    .order("created_at", { ascending: false })
    .limit(5);

  // Get recent user registrations
  const { data: recentUsers } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5);

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const formatTime = (time: string) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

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

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-purple-100 text-purple-800";
      case "doctor":
        return "bg-blue-100 text-blue-800";
      case "patient":
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="border-b border-blue-200 bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Shield className="w-8 h-8 text-blue-600" />
            <div>
              <h1 className="text-2xl font-bold text-blue-900">
                MedCare Admin
              </h1>
              <span className="text-blue-600">System Administration</span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="text-blue-700">
              Welcome, {profile.full_name || "Admin"}
            </span>
            {/* <Button
              asChild
              variant="outline"
              size="sm"
              className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
            >
              <Link href="/admin/settings">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Link>
            </Button> */}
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
            System Overview
          </h2>
          <p className="text-blue-700">
            Manage users, appointments, and system configuration
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Total Users</p>
                  <p className="text-3xl font-bold text-blue-900">
                    {totalUsers || 0}
                  </p>
                  <p className="text-xs text-blue-500">
                    {totalPatients} patients • {totalDoctors} doctors
                  </p>
                </div>
                <Users className="w-10 h-10 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Total Appointments</p>
                  <p className="text-3xl font-bold text-blue-900">
                    {totalAppointments || 0}
                  </p>
                  <p className="text-xs text-blue-500">
                    {todayAppointments} today
                  </p>
                </div>
                <Calendar className="w-10 h-10 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Pending Appointments</p>
                  <p className="text-3xl font-bold text-blue-900">
                    {pendingAppointments || 0}
                  </p>
                  <p className="text-xs text-blue-500">Awaiting confirmation</p>
                </div>
                <Activity className="w-10 h-10 text-blue-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Button asChild className="h-20 bg-blue-600 hover:bg-blue-700">
            <Link
              href="/admin/users"
              className="flex flex-col items-center gap-2"
            >
              <Users className="w-6 h-6" />
              Manage Users
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-20 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link
              href="/admin/appointments"
              className="flex flex-col items-center gap-2"
            >
              <Calendar className="w-6 h-6" />
              All Appointments
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-20 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link
              href="/admin/doctors"
              className="flex flex-col items-center gap-2"
            >
              <UserCheck className="w-6 h-6" />
              Doctor Management
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-20 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link
              href="/admin/settings"
              className="flex flex-col items-center gap-2"
            >
              <Settings className="w-6 h-6" />
              System Settings
            </Link>
          </Button>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Recent Appointments */}
          <Card className="border-blue-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Recent Appointments
              </CardTitle>
              <CardDescription className="text-blue-600">
                Latest appointment bookings
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentAppointments && recentAppointments.length > 0 ? (
                <div className="space-y-4">
                  {recentAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-4 bg-blue-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-blue-900">
                          {appointment.patients?.profiles?.full_name}
                        </p>
                        <p className="text-sm text-blue-600">
                          with Dr. {appointment.doctors?.profiles?.full_name}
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
                    <Link href="/admin/appointments">
                      View All Appointments
                    </Link>
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                  <p className="text-blue-600">No recent appointments</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Users */}
          <Card className="border-blue-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center gap-2">
                <Users className="w-5 h-5" />
                Recent Registrations
              </CardTitle>
              <CardDescription className="text-blue-600">
                Newest system users
              </CardDescription>
            </CardHeader>
            <CardContent>
              {recentUsers && recentUsers.length > 0 ? (
                <div className="space-y-4">
                  {recentUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center justify-between p-4 bg-blue-50 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-blue-900">
                          {user.full_name || "Unnamed User"}
                        </p>
                        <p className="text-sm text-blue-600">{user.email}</p>
                        <p className="text-sm text-blue-700">
                          Joined {formatDate(user.created_at)}
                        </p>
                      </div>
                      <Badge className={getRoleColor(user.role)}>
                        {user.role}
                      </Badge>
                    </div>
                  ))}
                  <Button
                    asChild
                    variant="outline"
                    className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                  >
                    <Link href="/admin/users">View All Users</Link>
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                  <p className="text-blue-600">No recent registrations</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* System Health */}
        <Card className="border-blue-200 shadow-lg mt-8">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Activity className="w-5 h-5" />
              System Health
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="w-3 h-3 bg-green-500 rounded-full mx-auto mb-2"></div>
                <p className="text-green-800 font-medium">Database</p>
                <p className="text-green-600 text-sm">Connected</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="w-3 h-3 bg-green-500 rounded-full mx-auto mb-2"></div>
                <p className="text-green-800 font-medium">Authentication</p>
                <p className="text-green-600 text-sm">Active</p>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="w-3 h-3 bg-green-500 rounded-full mx-auto mb-2"></div>
                <p className="text-green-800 font-medium">Appointments</p>
                <p className="text-green-600 text-sm">Operational</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
