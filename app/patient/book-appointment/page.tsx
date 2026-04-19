"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Calendar, ArrowLeft } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"

interface Doctor {
  id: string
  specialization: string
  consultation_fee: number
  profiles: {
    full_name: string
    phone: string
  }
}

interface Schedule {
  id: string
  doctor_id: string
  day_of_week: number
  start_time: string
  end_time: string
}

export default function BookAppointmentPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([])
  const [selectedDoctor, setSelectedDoctor] = useState<string>("")
  const [selectedDate, setSelectedDate] = useState<string>("")
  const [selectedTime, setSelectedTime] = useState<string>("")
  const [reasonForVisit, setReasonForVisit] = useState<string>("")
  const [availableSlots, setAvailableSlots] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  // Load doctors on component mount
  useEffect(() => {
    loadDoctors()
  }, [])

  // Load available time slots when doctor and date are selected
  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      loadAvailableSlots()
    }
  }, [selectedDoctor, selectedDate])

  const loadDoctors = async () => {
    try {
      const { data, error } = await supabase
        .from("doctors")
        .select(`
          id,
          specialization,
          consultation_fee,
          profiles (full_name, phone)
        `)
        .eq("is_active", true)

      if (error) throw error
      setDoctors(data || [])
    } catch (error) {
      console.error("Error loading doctors:", error)
      setError("Failed to load doctors")
    }
  }

  const loadAvailableSlots = async () => {
    try {
      const selectedDateObj = new Date(selectedDate)
      const dayOfWeek = selectedDateObj.getDay()

      // Get doctor's schedule for the selected day
      const { data: schedules, error: scheduleError } = await supabase
        .from("schedules")
        .select("*")
        .eq("doctor_id", selectedDoctor)
        .eq("day_of_week", dayOfWeek)
        .eq("is_available", true)

      if (scheduleError) throw scheduleError

      if (!schedules || schedules.length === 0) {
        setAvailableSlots([])
        return
      }

      // Get existing appointments for the selected date
      const { data: existingAppointments, error: appointmentError } = await supabase
        .from("appointments")
        .select("appointment_time")
        .eq("doctor_id", selectedDoctor)
        .eq("appointment_date", selectedDate)
        .in("status", ["scheduled", "confirmed"])

      if (appointmentError) throw appointmentError

      const bookedTimes = existingAppointments?.map((apt) => apt.appointment_time) || []

      // Generate available time slots
      const slots: string[] = []
      schedules.forEach((schedule) => {
        const startTime = new Date(`2000-01-01T${schedule.start_time}`)
        const endTime = new Date(`2000-01-01T${schedule.end_time}`)

        const current = new Date(startTime)
        while (current < endTime) {
          const timeString = current.toTimeString().slice(0, 5)
          if (!bookedTimes.includes(timeString)) {
            slots.push(timeString)
          }
          current.setMinutes(current.getMinutes() + 30) // 30-minute slots
        }
      })

      setAvailableSlots(slots)
    } catch (error) {
      console.error("Error loading available slots:", error)
      setError("Failed to load available time slots")
    }
  }

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setSuccess(null)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      const { error } = await supabase.from("appointments").insert({
        patient_id: user.id,
        doctor_id: selectedDoctor,
        appointment_date: selectedDate,
        appointment_time: selectedTime,
        reason_for_visit: reasonForVisit,
        status: "scheduled",
      })

      if (error) throw error

      setSuccess("Appointment booked successfully!")
      setTimeout(() => {
        router.push("/patient")
      }, 2000)
    } catch (error: any) {
      setError(error.message || "Failed to book appointment")
    } finally {
      setIsLoading(false)
    }
  }

  const formatTime = (time: string) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }

  const getMinDate = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split("T")[0]
  }

  const selectedDoctorInfo = doctors.find((d) => d.id === selectedDoctor)

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="border-b border-blue-200 bg-white/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center gap-4">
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
          <h1 className="text-2xl font-bold text-blue-900">Book Appointment</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <Card className="border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Calendar className="w-5 h-5" />
              Schedule New Appointment
            </CardTitle>
            <CardDescription className="text-blue-600">
              Select a doctor, date, and time for your appointment
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleBookAppointment} className="space-y-6">
              {/* Doctor Selection */}
              <div className="space-y-2">
                <Label htmlFor="doctor" className="text-blue-900">
                  Select Doctor
                </Label>
                <Select value={selectedDoctor} onValueChange={setSelectedDoctor}>
                  <SelectTrigger className="border-blue-200 focus:border-blue-400">
                    <SelectValue placeholder="Choose a doctor" />
                  </SelectTrigger>
                  <SelectContent>
                    {doctors.map((doctor) => (
                      <SelectItem key={doctor.id} value={doctor.id}>
                        <div className="flex flex-col">
                          <span>Dr. {doctor.profiles.full_name}</span>
                          <span className="text-sm text-blue-600">{doctor.specialization}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Selected Doctor Info */}
              {selectedDoctorInfo && (
                <Card className="bg-blue-50 border-blue-200">
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-blue-900">Dr. {selectedDoctorInfo.profiles.full_name}</p>
                        <p className="text-sm text-blue-600">{selectedDoctorInfo.specialization}</p>
                        <p className="text-sm text-blue-700">Phone: {selectedDoctorInfo.profiles.phone}</p>
                      </div>
                      <Badge className="bg-blue-100 text-blue-800">${selectedDoctorInfo.consultation_fee}</Badge>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Date Selection */}
              <div className="space-y-2">
                <Label htmlFor="date" className="text-blue-900">
                  Appointment Date
                </Label>
                <Input
                  id="date"
                  type="date"
                  min={getMinDate()}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="border-blue-200 focus:border-blue-400"
                  required
                />
              </div>

              {/* Time Selection */}
              {selectedDoctor && selectedDate && (
                <div className="space-y-2">
                  <Label className="text-blue-900">Available Time Slots</Label>
                  {availableSlots.length > 0 ? (
                    <div className="grid grid-cols-3 gap-2">
                      {availableSlots.map((slot) => (
                        <Button
                          key={slot}
                          type="button"
                          variant={selectedTime === slot ? "default" : "outline"}
                          className={
                            selectedTime === slot
                              ? "bg-blue-600 hover:bg-blue-700"
                              : "border-blue-200 text-blue-700 hover:bg-blue-50"
                          }
                          onClick={() => setSelectedTime(slot)}
                        >
                          {formatTime(slot)}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-blue-600 bg-blue-50 p-4 rounded-lg">
                      No available slots for this date. Please select a different date.
                    </p>
                  )}
                </div>
              )}

              {/* Reason for Visit */}
              <div className="space-y-2">
                <Label htmlFor="reason" className="text-blue-900">
                  Reason for Visit
                </Label>
                <Textarea
                  id="reason"
                  placeholder="Please describe the reason for your visit..."
                  value={reasonForVisit}
                  onChange={(e) => setReasonForVisit(e.target.value)}
                  className="border-blue-200 focus:border-blue-400"
                  rows={3}
                />
              </div>

              {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</div>}

              {success && <div className="text-sm text-green-600 bg-green-50 p-3 rounded-lg">{success}</div>}

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700"
                disabled={isLoading || !selectedDoctor || !selectedDate || !selectedTime}
              >
                {isLoading ? "Booking Appointment..." : "Book Appointment"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
