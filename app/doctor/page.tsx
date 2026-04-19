import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Calendar, Clock, User, Settings, Users, CalendarDays } from "lucide-react"

export default async function DoctorDashboard() {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) {
    redirect("/auth/login")
  }

  // Get doctor profile
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

  if (!profile || profile.role !== "doctor") {
    redirect("/auth/login")
  }

  // Get doctor info
  const { data: doctorInfo } = await supabase.from("doctors").select("*").eq("id", user.id).single()

  // Get today's appointments with patient info
  const today = new Date().toISOString().split("T")[0]
  const { data: todayAppointments } = await supabase
    .from("appointments")
    .select(`
      *,
      patients (
        profiles (full_name, phone),
        date_of_birth,
        gender
      )
    `)
    .eq("doctor_id", user.id)
    .eq("appointment_date", today)
    .order("appointment_time", { ascending: true })

  // Get upcoming appointments (next 7 days)
  const nextWeek = new Date()
  nextWeek.setDate(nextWeek.getDate() + 7)
  const { data: upcomingAppointments } = await supabase
    .from("appointments")
    .select(`
      *,
      patients (
        profiles (full_name, phone)
      )
    `)
    .eq("doctor_id", user.id)
    .gte("appointment_date", new Date().toISOString().split("T")[0])
    .lte("appointment_date", nextWeek.toISOString().split("T")[0])
    .order("appointment_date", { ascending: true })
    .order("appointment_time", { ascending: true })
    .limit(10)

  // Get schedule for today
  const dayOfWeek = new Date().getDay()
  const { data: todaySchedule } = await supabase
    .from("schedules")
    .select("*")
    .eq("doctor_id", user.id)
    .eq("day_of_week", dayOfWeek)
    .eq("is_available", true)

  // Get statistics
  const { count: totalPatients } = await supabase
    .from("appointments")
    .select("patient_id", { count: "exact", head: true })
    .eq("doctor_id", user.id)
    .eq("status", "completed")

  const { count: thisMonthAppointments } = await supabase
    .from("appointments")
    .select("*", { count: "exact", head: true })
    .eq("doctor_id", user.id)
    .gte("appointment_date", new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split("T")[0])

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

  const formatTime = (time: string) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="border-b border-blue-200 bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-blue-900">MedCare</h1>
            <span className="text-blue-600">Doctor Dashboard</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-blue-700">Dr. {profile.full_name || "Doctor"}</span>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
            >
              <Link href="/doctor/profile">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </Link>
            </Button>
            <form action="/auth/logout" method="post">
              <Button
                variant="outline"
                size="sm"
                className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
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
          <h2 className="text-3xl font-bold text-blue-900 mb-2">Welcome, Dr. {profile.full_name || "Doctor"}!</h2>
          <p className="text-blue-700">
            {doctorInfo?.specialization} • {doctorInfo?.years_of_experience} years experience
          </p>
        </div>

        {/* Statistics Cards */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Today's Appointments</p>
                  <p className="text-2xl font-bold text-blue-900">{todayAppointments?.length || 0}</p>
                </div>
                <Calendar className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">This Month</p>
                  <p className="text-2xl font-bold text-blue-900">{thisMonthAppointments || 0}</p>
                </div>
                <CalendarDays className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Total Patients</p>
                  <p className="text-2xl font-bold text-blue-900">{totalPatients || 0}</p>
                </div>
                <Users className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Consultation Fee</p>
                  <p className="text-2xl font-bold text-blue-900">${doctorInfo?.consultation_fee || 0}</p>
                </div>
                <User className="w-8 h-8 text-blue-400" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Button asChild className="h-20 bg-blue-600 hover:bg-blue-700">
            <Link href="/doctor/appointments" className="flex flex-col items-center gap-2">
              <Calendar className="w-6 h-6" />
              View Appointments
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-20 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link href="/doctor/schedule" className="flex flex-col items-center gap-2">
              <Clock className="w-6 h-6" />
              Manage Schedule
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-20 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link href="/doctor/patients" className="flex flex-col items-center gap-2">
              <Users className="w-6 h-6" />
              Patient List
            </Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="h-20 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link href="/doctor/profile" className="flex flex-col items-center gap-2">
              <User className="w-6 h-6" />
              Update Profile
            </Link>
          </Button>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Today's Schedule */}
          <Card className="border-blue-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Today's Schedule
              </CardTitle>
              <CardDescription className="text-blue-600">
                {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {todaySchedule && todaySchedule.length > 0 ? (
                <div className="space-y-4">
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <p className="text-blue-900 font-medium">Working Hours</p>
                    {todaySchedule.map((schedule) => (
                      <p key={schedule.id} className="text-blue-700">
                        {formatTime(schedule.start_time)} - {formatTime(schedule.end_time)}
                      </p>
                    ))}
                  </div>

                  {todayAppointments && todayAppointments.length > 0 ? (
                    <div className="space-y-3">
                      <p className="font-medium text-blue-900">Today's Appointments ({todayAppointments.length})</p>
                      {todayAppointments.slice(0, 5).map((appointment) => (
                        <div
                          key={appointment.id}
                          className="flex items-center justify-between p-3 bg-white rounded-lg border border-blue-100"
                        >
                          <div>
                            <p className="font-medium text-blue-900">{appointment.patients?.profiles?.full_name}</p>
                            <p className="text-sm text-blue-600">{formatTime(appointment.appointment_time)}</p>
                            {appointment.patients?.date_of_birth && (
                              <p className="text-xs text-blue-500">
                                Age: {calculateAge(appointment.patients.date_of_birth)} • {appointment.patients.gender}
                              </p>
                            )}
                          </div>
                          <Badge className={getStatusColor(appointment.status)}>{appointment.status}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-blue-600 text-center py-4">No appointments scheduled for today</p>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Clock className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                  <p className="text-blue-600 mb-4">No schedule set for today</p>
                  <Button asChild className="bg-blue-600 hover:bg-blue-700">
                    <Link href="/doctor/schedule">Set Your Schedule</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Appointments */}
          <Card className="border-blue-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-900 flex items-center gap-2">
                <CalendarDays className="w-5 h-5" />
                Upcoming Appointments
              </CardTitle>
              <CardDescription className="text-blue-600">Next 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              {upcomingAppointments && upcomingAppointments.length > 0 ? (
                <div className="space-y-4">
                  {upcomingAppointments.slice(0, 6).map((appointment) => (
                    <div key={appointment.id} className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
                      <div>
                        <p className="font-medium text-blue-900">{appointment.patients?.profiles?.full_name}</p>
                        <p className="text-sm text-blue-600">
                          {formatDate(appointment.appointment_date)} at {formatTime(appointment.appointment_time)}
                        </p>
                        <p className="text-xs text-blue-500">{appointment.patients?.profiles?.phone}</p>
                      </div>
                      <Badge className={getStatusColor(appointment.status)}>{appointment.status}</Badge>
                    </div>
                  ))}
                  <Button
                    asChild
                    variant="outline"
                    className="w-full border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                  >
                    <Link href="/doctor/appointments">View All Appointments</Link>
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <CalendarDays className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                  <p className="text-blue-600">No upcoming appointments</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
