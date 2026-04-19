import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import Link from "next/link"
import { Calendar, ArrowLeft, Plus } from "lucide-react"

export default async function PatientAppointmentsPage() {
  const supabase = await createClient()

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) {
    redirect("/auth/login")
  }

  // Get all appointments with doctor info
  const { data: appointments } = await supabase
    .from("appointments")
    .select(`
      *,
      doctors (
        profiles (full_name, phone),
        specialization,
        consultation_fee
      )
    `)
    .eq("patient_id", user.id)
    .order("appointment_date", { ascending: false })
    .order("appointment_time", { ascending: false })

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
      weekday: "long",
      year: "numeric",
      month: "long",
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
              <Link href="/patient">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Link>
            </Button>
            <h1 className="text-2xl font-bold text-blue-900">My Appointments</h1>
          </div>
          <Button asChild className="bg-blue-600 hover:bg-blue-700">
            <Link href="/patient/book-appointment">
              <Plus className="w-4 h-4 mr-2" />
              Book New Appointment
            </Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Upcoming Appointments */}
        <Card className="border-blue-200 shadow-lg mb-8">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Upcoming Appointments ({upcomingAppointments.length})
            </CardTitle>
            <CardDescription className="text-blue-600">Your scheduled appointments</CardDescription>
          </CardHeader>
          <CardContent>
            {upcomingAppointments.length > 0 ? (
              <div className="space-y-4">
                {upcomingAppointments.map((appointment) => (
                  <Card key={appointment.id} className="bg-blue-50 border-blue-200">
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-blue-900">
                            Dr. {appointment.doctors?.profiles?.full_name}
                          </h3>
                          <p className="text-blue-600">{appointment.doctors?.specialization}</p>
                        </div>
                        <Badge className={getStatusColor(appointment.status)}>{appointment.status}</Badge>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-blue-600">Date & Time</p>
                          <p className="font-medium text-blue-900">{formatDate(appointment.appointment_date)}</p>
                          <p className="font-medium text-blue-900">{formatTime(appointment.appointment_time)}</p>
                        </div>
                        <div>
                          <p className="text-blue-600">Contact</p>
                          <p className="font-medium text-blue-900">{appointment.doctors?.profiles?.phone}</p>
                          <p className="text-blue-600">Fee: ${appointment.doctors?.consultation_fee}</p>
                        </div>
                      </div>

                      {appointment.reason_for_visit && (
                        <div className="mt-4">
                          <p className="text-blue-600 text-sm">Reason for Visit</p>
                          <p className="text-blue-900">{appointment.reason_for_visit}</p>
                        </div>
                      )}

                      {appointment.notes && (
                        <div className="mt-4">
                          <p className="text-blue-600 text-sm">Notes</p>
                          <p className="text-blue-900">{appointment.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                <p className="text-blue-600 mb-4">No upcoming appointments</p>
                <Button asChild className="bg-blue-600 hover:bg-blue-700">
                  <Link href="/patient/book-appointment">Book Your First Appointment</Link>
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Past Appointments */}
        <Card className="border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-blue-900">Appointment History ({pastAppointments.length})</CardTitle>
            <CardDescription className="text-blue-600">Your previous appointments</CardDescription>
          </CardHeader>
          <CardContent>
            {pastAppointments.length > 0 ? (
              <div className="space-y-4">
                {pastAppointments.map((appointment) => (
                  <Card key={appointment.id} className="bg-gray-50 border-gray-200">
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <h3 className="font-semibold text-blue-900">
                            Dr. {appointment.doctors?.profiles?.full_name}
                          </h3>
                          <p className="text-blue-600">{appointment.doctors?.specialization}</p>
                        </div>
                        <Badge className={getStatusColor(appointment.status)}>{appointment.status}</Badge>
                      </div>

                      <div className="grid md:grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-blue-600">Date & Time</p>
                          <p className="font-medium text-blue-900">
                            {formatDate(appointment.appointment_date)} at {formatTime(appointment.appointment_time)}
                          </p>
                        </div>
                        <div>
                          <p className="text-blue-600">Fee Paid</p>
                          <p className="font-medium text-blue-900">${appointment.doctors?.consultation_fee}</p>
                        </div>
                      </div>

                      {appointment.reason_for_visit && (
                        <div className="mt-4">
                          <p className="text-blue-600 text-sm">Reason for Visit</p>
                          <p className="text-blue-900">{appointment.reason_for_visit}</p>
                        </div>
                      )}

                      {appointment.notes && (
                        <div className="mt-4">
                          <p className="text-blue-600 text-sm">Notes</p>
                          <p className="text-blue-900">{appointment.notes}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                <p className="text-blue-600">No appointment history yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
