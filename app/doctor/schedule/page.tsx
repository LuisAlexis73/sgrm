"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import Link from "next/link"
import { ArrowLeft, Clock, Save, Plus, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"

interface Schedule {
  id?: string
  doctor_id: string
  day_of_week: number
  start_time: string
  end_time: string
  is_available: boolean
}

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
]

export default function DoctorSchedulePage() {
  const [schedules, setSchedules] = useState<Schedule[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadSchedules()
  }, [])

  const loadSchedules = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        router.push("/auth/login")
        return
      }

      const { data, error } = await supabase
        .from("schedules")
        .select("*")
        .eq("doctor_id", user.id)
        .order("day_of_week", { ascending: true })
        .order("start_time", { ascending: true })

      if (error) throw error

      // Initialize with empty schedules for days that don't exist
      const existingSchedules = data || []
      const allSchedules: Schedule[] = []

      DAYS_OF_WEEK.forEach((day) => {
        const daySchedules = existingSchedules.filter((s) => s.day_of_week === day.value)
        if (daySchedules.length === 0) {
          // Add default schedule for the day
          allSchedules.push({
            doctor_id: user.id,
            day_of_week: day.value,
            start_time: "09:00",
            end_time: "17:00",
            is_available: false,
          })
        } else {
          allSchedules.push(...daySchedules)
        }
      })

      setSchedules(allSchedules)
    } catch (error: any) {
      setError(error.message || "Failed to load schedules")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    setIsSaving(true)
    setError(null)
    setSuccess(null)

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) throw new Error("Not authenticated")

      // Delete existing schedules
      await supabase.from("schedules").delete().eq("doctor_id", user.id)

      // Insert new schedules (only available ones)
      const schedulesToInsert = schedules.filter((schedule) => schedule.is_available)

      if (schedulesToInsert.length > 0) {
        const { error } = await supabase.from("schedules").insert(
          schedulesToInsert.map((schedule) => ({
            doctor_id: user.id,
            day_of_week: schedule.day_of_week,
            start_time: schedule.start_time,
            end_time: schedule.end_time,
            is_available: schedule.is_available,
          })),
        )

        if (error) throw error
      }

      setSuccess("Schedule updated successfully!")
    } catch (error: any) {
      setError(error.message || "Failed to update schedule")
    } finally {
      setIsSaving(false)
    }
  }

  const updateSchedule = (dayOfWeek: number, field: keyof Schedule, value: any) => {
    setSchedules((prev) =>
      prev.map((schedule) => (schedule.day_of_week === dayOfWeek ? { ...schedule, [field]: value } : schedule)),
    )
  }

  const addTimeSlot = (dayOfWeek: number) => {
    const {
      data: { user },
    } = supabase.auth.getUser()
    if (!user) return

    const newSchedule: Schedule = {
      doctor_id: user.data?.user?.id || "",
      day_of_week: dayOfWeek,
      start_time: "09:00",
      end_time: "17:00",
      is_available: true,
    }

    setSchedules((prev) => [...prev, newSchedule])
  }

  const removeTimeSlot = (index: number) => {
    setSchedules((prev) => prev.filter((_, i) => i !== index))
  }

  const formatTime = (time: string) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-blue-600">Loading schedule...</div>
      </div>
    )
  }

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
            <Link href="/doctor">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Link>
          </Button>
          <h1 className="text-2xl font-bold text-blue-900">Manage Schedule</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <Card className="border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Weekly Schedule
            </CardTitle>
            <CardDescription className="text-blue-600">
              Set your availability for each day of the week. Patients can only book appointments during these hours.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              {DAYS_OF_WEEK.map((day) => {
                const daySchedules = schedules.filter((s) => s.day_of_week === day.value)
                const isAvailable = daySchedules.some((s) => s.is_available)

                return (
                  <Card key={day.value} className="bg-blue-50 border-blue-200">
                    <CardContent className="pt-4">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-blue-900">{day.label}</h3>
                        <div className="flex items-center gap-2">
                          <Label htmlFor={`available-${day.value}`} className="text-blue-700">
                            Available
                          </Label>
                          <Switch
                            id={`available-${day.value}`}
                            checked={isAvailable}
                            onCheckedChange={(checked) => {
                              if (daySchedules.length === 0) {
                                // Add a default schedule
                                const {
                                  data: { user },
                                } = supabase.auth.getUser()
                                if (user?.data?.user?.id) {
                                  setSchedules((prev) => [
                                    ...prev,
                                    {
                                      doctor_id: user.data.user.id,
                                      day_of_week: day.value,
                                      start_time: "09:00",
                                      end_time: "17:00",
                                      is_available: checked,
                                    },
                                  ])
                                }
                              } else {
                                // Update existing schedules
                                setSchedules((prev) =>
                                  prev.map((schedule) =>
                                    schedule.day_of_week === day.value
                                      ? { ...schedule, is_available: checked }
                                      : schedule,
                                  ),
                                )
                              }
                            }}
                          />
                        </div>
                      </div>

                      {isAvailable && (
                        <div className="space-y-4">
                          {daySchedules.map((schedule, index) => (
                            <div key={index} className="flex items-center gap-4 p-4 bg-white rounded-lg">
                              <div className="flex-1 grid grid-cols-2 gap-4">
                                <div>
                                  <Label className="text-blue-900">Start Time</Label>
                                  <Input
                                    type="time"
                                    value={schedule.start_time}
                                    onChange={(e) => updateSchedule(day.value, "start_time", e.target.value)}
                                    className="border-blue-200 focus:border-blue-400"
                                  />
                                </div>
                                <div>
                                  <Label className="text-blue-900">End Time</Label>
                                  <Input
                                    type="time"
                                    value={schedule.end_time}
                                    onChange={(e) => updateSchedule(day.value, "end_time", e.target.value)}
                                    className="border-blue-200 focus:border-blue-400"
                                  />
                                </div>
                              </div>
                              {daySchedules.length > 1 && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => removeTimeSlot(schedules.indexOf(schedule))}
                                  className="border-red-200 text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          ))}

                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => addTimeSlot(day.value)}
                            className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                          >
                            <Plus className="w-4 h-4 mr-2" />
                            Add Time Slot
                          </Button>

                          <div className="text-sm text-blue-600 bg-blue-100 p-3 rounded-lg">
                            <p className="font-medium">Preview:</p>
                            {daySchedules
                              .filter((s) => s.is_available)
                              .map((schedule, index) => (
                                <p key={index}>
                                  {formatTime(schedule.start_time)} - {formatTime(schedule.end_time)}
                                </p>
                              ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}

              {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</div>}

              {success && <div className="text-sm text-green-600 bg-green-50 p-3 rounded-lg">{success}</div>}

              <Button onClick={handleSave} className="w-full bg-blue-600 hover:bg-blue-700" disabled={isSaving}>
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? "Saving Schedule..." : "Save Schedule"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
