import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import Link from "next/link"
import { ArrowLeft, Calendar, Search, Filter, Phone, User } from "lucide-react"

export default async function AdminAppointmentsPage() {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) {
    redirect("/auth/login")
  }

  // Get admin profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  if (!profile || profile.role !== "admin") {
    redirect("/auth/login")
  }

  // Get all appointments with user info
  const { data: appointments } = await supabase
    .from("appointments")
    .select(`
      *,
      patients (
        profiles (full_name, phone),
        date_of_birth,
        gender
      ),
      doctors (
        profiles (full_name, phone),
        specialization,
        consultation_fee
      )
    `)
    .order("appointment_date", { ascending: false })
    .order("appointment_time", { ascending: false })

  // Get appointment statistics
  const { count: totalAppointments } = await supabase.from("appointments").select("*", { count: "exact", head: true })

  const { count: scheduledAppointments } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("status", "scheduled")

  const { count: confirmedAppointments } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("status", "confirmed")

  const { count: completedAppointments } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("status", "completed")

  const { count: cancelledAppointments } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("status", "cancelled")

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800"
      case "confirmed":
        return "bg-green-100 text-green-800"
      case "completed":
        return "bg-gray-100 text-gray-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      case "no_show":
        return "bg-orange-100 text-orange-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  const formatTime = (time: string) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }

  const calculateAge = (dateOfBirth: string) => {
    const today = new Date()
    const birthDate = new Date(dateOfBirth)
    let age = today.getFullYear() - birthDate.getFullYear()
    const monthDiff = today.getMonth() - birthDate.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--
    }
    return age
  }

  const upcomingAppointments =
    appointments?.filter((apt) => new Date(apt.appointment_date) >= new Date(new Date().toISOString().split("T")[0])) ||
    []

  const pastAppointments =
    appointments?.filter((apt) => new Date(apt.appointment_date) < new Date(new Date().toISOString().split("T")[0])) ||
    []

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="border-b border-blue-200 bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
            >
              <Link href="/admin">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Link>
            </Button>
            <h1 className="text-2xl font-bold text-blue-900">Appointment Management</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-blue-400" />
              <Input
                placeholder="Search appointments..."
                className="pl-10 border-blue-200 focus:border-blue-400 bg-white"
              />
            </div>
            <Button variant="outline" className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent">
              <Filter className="w-4 h-4 mr-2" />
              Filter
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Statistics */}
        <div className="grid md:grid-cols-5 gap-4 mb-8">
          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-900">{totalAppointments || 0}</p>
                <p className="text-blue-600 text-sm">Total</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-blue-900">{scheduledAppointments || 0}</p>
                <p className="text-blue-600 text-sm">Scheduled</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-green-900">{confirmedAppointments || 0}</p>
                <p className="text-green-600 text-sm">Confirmed</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-gray-900">{completedAppointments || 0}</p>
                <p className="text-gray-600 text-sm">Completed</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-red-900">{cancelledAppointments || 0}</p>
                <p className="text-red-600 text-sm">Cancelled</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Upcoming Appointments */}
        <Card className="border-blue-200 shadow-lg mb-8">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Upcoming Appointments ({upcomingAppointments.length})
            </CardTitle>
            <CardDescription className="text-blue-600">Scheduled and confirmed appointments</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length > 0 ? (
              <div className="space-y-4">
                {upcomingAppointments.slice(0, 10).map((appointment) => (
                  <Card key={appointment.id} className="bg-blue-50 border-blue-200">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <Badge className={getStatusColor(appointment.status)}>{appointment.status}</Badge>
                            <p className="text-blue-900 font-medium">
                              {formatDate(appointment.appointment_date)} at {formatTime(appointment.appointment_time)}
                            </p>
                          </div>

                          <div className="grid md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-blue-600 font-medium mb-2">Patient Information</p>
                              <div className="flex items-center gap-2 mb-1">
                                <User className="w-4 h-4 text-blue-500" />
                                <p className="text-blue-900">{appointment.patients?.profiles?.full_name}</p>
                              </div>
                              <div className="flex items-center gap-2 mb-1">
                                <Phone className="w-4 h-4 text-blue-500" />
                                <p className="text-blue-900">{appointment.patients?.profiles?.phone}</p>
                              </div>
                              {appointment.patients?.date_of_birth && (
                                <p className="text-blue-700 text-xs">
                                  Age: {calculateAge(appointment.patients.date_of_birth)} •{" "}
                                  {appointment.patients.gender}
                                </p>
                              )}
                            </div>
                            <div>
                              <p className="text-blue-600 font-medium mb-2">Doctor Information</p>
                              <p className="text-blue-900">Dr. {appointment.doctors?.profiles?.full_name}</p>
                              <p className="text-blue-700 text-sm">{appointment.doctors?.specialization}</p>
                              <div className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-blue-500" />
                                <p className="text-blue-700 text-sm">{appointment.doctors?.profiles?.phone}</p>
                              </div>
                              <p className="text-blue-600 text-xs">Fee: ${appointment.doctors?.consultation_fee}</p>
                            </div>
                          </div>

                          {appointment.reason_for_visit && (
                            <div className="mt-3">
                              <p className="text-blue-600 font-medium text-sm">Reason for Visit</p>
                              <p className="text-blue-900 text-sm">{appointment.reason_for_visit}</p>
                            </div>
                          )}

                          {appointment.notes && (
                            <div className="mt-3">
                              <p className="text-blue-600 font-medium text-sm">Notes</p>
                              <p className="text-blue-900 text-sm">{appointment.notes}</p>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-green-200 text-green-700 hover:bg-green-50 bg-transparent"
                          >
                            Confirm
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                          >
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-red-200 text-red-700 hover:bg-red-50 bg-transparent"
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {upcomingAppointments.length > 10 && (
                  <div className="text-center py-4">
                    <p className="text-blue-600 text-sm">Showing 10 of {upcomingAppointments.length} appointments</p>
                    <Button
                      variant="outline"
                      className="mt-2 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                    >
                      Load More
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                <p className="text-blue-600">No upcoming appointments</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Past Appointments */}
        <Card className="border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-blue-900">Appointment History ({pastAppointments.length})</CardTitle>
            <CardDescription className="text-blue-600">Completed and cancelled appointments</CardDescription>
          </CardHeader>
          <CardContent>
            {pastAppointments.length > 0 ? (
              <div className="space-y-4">
                {pastAppointments.slice(0, 5).map((appointment) => (
                  <Card key={appointment.id} className="bg-gray-50 border-gray-200">
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <Badge className={getStatusColor(appointment.status)}>{appointment.status}</Badge>
                            <p className="text-blue-900 font-medium">
                              {appointment.patients?.profiles?.full_name} → Dr.{" "}
                              {appointment.doctors?.profiles?.full_name}
                            </p>
                          </div>
                          <p className="text-blue-600 text-sm">
                            {formatDate(appointment.appointment_date)} at {formatTime(appointment.appointment_time)}
                          </p>
                          {appointment.reason_for_visit && (
                            <p className="text-blue-700 text-sm mt-1">{appointment.reason_for_visit}</p>
                          )}
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                        >
                          View Details
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {pastAppointments.length > 5 && (
                  <div className="text-center py-4">
                    <p className="text-blue-600 text-sm">Showing 5 of {pastAppointments.length} appointments</p>
                    <Button
                      variant="outline"
                      className="mt-2 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                    >
                      Load More
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                <p className="text-blue-600">No appointment history</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
