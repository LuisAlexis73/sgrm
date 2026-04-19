"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import Link from "next/link"
import { ArrowLeft, User, Save } from "lucide-react"
import { useRouter } from "next/navigation"

interface Profile {
  id: string
  email: string
  full_name: string
  phone: string
  role: string
}

interface DoctorInfo {
  id: string
  specialization: string
  license_number: string
  years_of_experience: number
  bio: string
  consultation_fee: number
  is_active: boolean
}

export default function DoctorProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [doctorInfo, setDoctorInfo] = useState<DoctorInfo | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadProfile()
  }, [])

  const loadProfile = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser()
      if (userError || !user) {
        router.push("/auth/login")
        return
      }

      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single()

      if (profileError) throw profileError
      setProfile(profileData)

      // Load doctor info
      const { data: doctorData, error: doctorError } = await supabase
        .from("doctors")
        .select("*")
        .eq("id", user.id)
        .single()

      if (doctorError && doctorError.code !== "PGRST116") {
        // PGRST116 = no rows returned
        throw doctorError
      }
      setDoctorInfo(doctorData)
    } catch (error: any) {
      setError(error.message || "Failed to load profile")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!profile) return

    setIsSaving(true)
    setError(null)
    setSuccess(null)

    try {
      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: profile.full_name,
          phone: profile.phone,
        })
        .eq("id", profile.id)

      if (profileError) throw profileError

      // Update or insert doctor info
      if (doctorInfo) {
        const { error: doctorError } = await supabase.from("doctors").upsert({
          id: profile.id,
          specialization: doctorInfo.specialization,
          license_number: doctorInfo.license_number,
          years_of_experience: doctorInfo.years_of_experience || 0,
          bio: doctorInfo.bio || null,
          consultation_fee: doctorInfo.consultation_fee || 0,
          is_active: doctorInfo.is_active,
        })

        if (doctorError) throw doctorError
      }

      setSuccess("Profile updated successfully!")
    } catch (error: any) {
      setError(error.message || "Failed to update profile")
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-blue-600">Loading profile...</div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-red-600">Failed to load profile</div>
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
          <h1 className="text-2xl font-bold text-blue-900">Profile Settings</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <Card className="border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <User className="w-5 h-5" />
              Doctor Profile
            </CardTitle>
            <CardDescription className="text-blue-600">Update your professional information</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-blue-900">Basic Information</h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-blue-900">
                      Full Name
                    </Label>
                    <Input
                      id="fullName"
                      type="text"
                      value={profile.full_name || ""}
                      onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
                      className="border-blue-200 focus:border-blue-400"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-blue-900">
                      Email
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      value={profile.email}
                      className="border-blue-200 bg-gray-50"
                      disabled
                    />
                    <p className="text-xs text-blue-600">Email cannot be changed</p>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone" className="text-blue-900">
                    Phone Number
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={profile.phone || ""}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="border-blue-200 focus:border-blue-400"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>

              {/* Professional Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-blue-900">Professional Information</h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="specialization" className="text-blue-900">
                      Specialization
                    </Label>
                    <Input
                      id="specialization"
                      type="text"
                      value={doctorInfo?.specialization || ""}
                      onChange={(e) =>
                        setDoctorInfo({
                          ...doctorInfo!,
                          specialization: e.target.value,
                        })
                      }
                      className="border-blue-200 focus:border-blue-400"
                      placeholder="e.g., Cardiology, Pediatrics"
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="licenseNumber" className="text-blue-900">
                      License Number
                    </Label>
                    <Input
                      id="licenseNumber"
                      type="text"
                      value={doctorInfo?.license_number || ""}
                      onChange={(e) =>
                        setDoctorInfo({
                          ...doctorInfo!,
                          license_number: e.target.value,
                        })
                      }
                      className="border-blue-200 focus:border-blue-400"
                      placeholder="MD123456"
                      required
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="experience" className="text-blue-900">
                      Years of Experience
                    </Label>
                    <Input
                      id="experience"
                      type="number"
                      min="0"
                      max="50"
                      value={doctorInfo?.years_of_experience || 0}
                      onChange={(e) =>
                        setDoctorInfo({
                          ...doctorInfo!,
                          years_of_experience: Number.parseInt(e.target.value) || 0,
                        })
                      }
                      className="border-blue-200 focus:border-blue-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="consultationFee" className="text-blue-900">
                      Consultation Fee ($)
                    </Label>
                    <Input
                      id="consultationFee"
                      type="number"
                      min="0"
                      step="0.01"
                      value={doctorInfo?.consultation_fee || 0}
                      onChange={(e) =>
                        setDoctorInfo({
                          ...doctorInfo!,
                          consultation_fee: Number.parseFloat(e.target.value) || 0,
                        })
                      }
                      className="border-blue-200 focus:border-blue-400"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bio" className="text-blue-900">
                    Professional Bio
                  </Label>
                  <Textarea
                    id="bio"
                    value={doctorInfo?.bio || ""}
                    onChange={(e) =>
                      setDoctorInfo({
                        ...doctorInfo!,
                        bio: e.target.value,
                      })
                    }
                    className="border-blue-200 focus:border-blue-400"
                    rows={4}
                    placeholder="Tell patients about your background, expertise, and approach to healthcare..."
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="isActive"
                    checked={doctorInfo?.is_active ?? true}
                    onCheckedChange={(checked) =>
                      setDoctorInfo({
                        ...doctorInfo!,
                        is_active: checked,
                      })
                    }
                  />
                  <Label htmlFor="isActive" className="text-blue-900">
                    Accept new appointments
                  </Label>
                </div>
                <p className="text-xs text-blue-600">
                  When disabled, patients won't be able to book new appointments with you
                </p>
              </div>

              {error && <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">{error}</div>}

              {success && <div className="text-sm text-green-600 bg-green-50 p-3 rounded-lg">{success}</div>}

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" disabled={isSaving}>
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
