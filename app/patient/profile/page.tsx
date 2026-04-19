"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import Link from "next/link";
import { ArrowLeft, User, Save } from "lucide-react";
import { useRouter } from "next/navigation";

interface Profile {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: string;
}

interface PatientInfo {
  id: string;
  date_of_birth: string;
  gender: string;
  address: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  medical_history: string;
}

export default function PatientProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [patientInfo, setPatientInfo] = useState<PatientInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        router.push("/auth/login");
        return;
      }

      // Load profile
      const { data: profileData, error: profileError } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (profileError) throw profileError;
      setProfile(profileData);

      // Load patient info
      const { data: patientData, error: patientError } = await supabase
        .from("patients")
        .select("*")
        .eq("id", user.id)
        .single();

      if (patientError && patientError.code !== "PGRST116") {
        // PGRST116 = no rows returned
        throw patientError;
      }
      setPatientInfo(patientData);
    } catch (error: any) {
      setError(error.message || "Failed to load profile");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;

    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      // Update profile
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          full_name: profile.full_name,
          phone: profile.phone,
        })
        .eq("id", profile.id);

      if (profileError) throw profileError;

      // Update or insert patient info
      if (patientInfo) {
        const { error: patientError } = await supabase.from("patients").upsert({
          id: profile.id,
          date_of_birth: patientInfo.date_of_birth || null,
          gender: patientInfo.gender || null,
          address: patientInfo.address || null,
          emergency_contact_name: patientInfo.emergency_contact_name || null,
          emergency_contact_phone: patientInfo.emergency_contact_phone || null,
          medical_history: patientInfo.medical_history || null,
        });

        if (patientError) throw patientError;
      }

      setSuccess("Profile updated successfully!");
    } catch (error: any) {
      setError(error.message || "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-blue-600">Loading profile...</div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-red-600">Failed to load profile</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="border-b border-blue-200 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto px-4 py-4 flex items-center justify-center gap-x-4">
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
          <h1 className="text-2xl font-bold text-blue-900">Profile Settings</h1>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-2xl">
        <Card className="border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <User className="w-5 h-5" />
              Personal Information
            </CardTitle>
            <CardDescription className="text-blue-600">
              Update your profile and medical information
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-blue-900">
                  Basic Information
                </h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-blue-900">
                      Full Name
                    </Label>
                    <Input
                      id="fullName"
                      type="text"
                      value={profile.full_name || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, full_name: e.target.value })
                      }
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
                    <p className="text-xs text-blue-600">
                      Email cannot be changed
                    </p>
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
                    onChange={(e) =>
                      setProfile({ ...profile, phone: e.target.value })
                    }
                    className="border-blue-200 focus:border-blue-400"
                    placeholder="+1 (555) 123-4567"
                  />
                </div>
              </div>

              {/* Personal Details */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-blue-900">
                  Personal Details
                </h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dateOfBirth" className="text-blue-900">
                      Date of Birth
                    </Label>
                    <Input
                      id="dateOfBirth"
                      type="date"
                      value={patientInfo?.date_of_birth || ""}
                      onChange={(e) =>
                        setPatientInfo({
                          ...patientInfo!,
                          date_of_birth: e.target.value,
                        })
                      }
                      className="border-blue-200 focus:border-blue-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="gender" className="text-blue-900">
                      Gender
                    </Label>
                    <Select
                      value={patientInfo?.gender || ""}
                      onValueChange={(value) =>
                        setPatientInfo({
                          ...patientInfo!,
                          gender: value,
                        })
                      }
                    >
                      <SelectTrigger className="border-blue-200 focus:border-blue-400">
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address" className="text-blue-900">
                    Address
                  </Label>
                  <Textarea
                    id="address"
                    value={patientInfo?.address || ""}
                    onChange={(e) =>
                      setPatientInfo({
                        ...patientInfo!,
                        address: e.target.value,
                      })
                    }
                    className="border-blue-200 focus:border-blue-400"
                    rows={3}
                    placeholder="Enter your full address"
                  />
                </div>
              </div>

              {/* Emergency Contact */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-blue-900">
                  Emergency Contact
                </h3>

                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="emergencyName" className="text-blue-900">
                      Contact Name
                    </Label>
                    <Input
                      id="emergencyName"
                      type="text"
                      value={patientInfo?.emergency_contact_name || ""}
                      onChange={(e) =>
                        setPatientInfo({
                          ...patientInfo!,
                          emergency_contact_name: e.target.value,
                        })
                      }
                      className="border-blue-200 focus:border-blue-400"
                      placeholder="Emergency contact name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="emergencyPhone" className="text-blue-900">
                      Contact Phone
                    </Label>
                    <Input
                      id="emergencyPhone"
                      type="tel"
                      value={patientInfo?.emergency_contact_phone || ""}
                      onChange={(e) =>
                        setPatientInfo({
                          ...patientInfo!,
                          emergency_contact_phone: e.target.value,
                        })
                      }
                      className="border-blue-200 focus:border-blue-400"
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>
                </div>
              </div>

              {/* Medical History */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold text-blue-900">
                  Medical History
                </h3>

                <div className="space-y-2">
                  <Label htmlFor="medicalHistory" className="text-blue-900">
                    Medical History & Notes
                  </Label>
                  <Textarea
                    id="medicalHistory"
                    value={patientInfo?.medical_history || ""}
                    onChange={(e) =>
                      setPatientInfo({
                        ...patientInfo!,
                        medical_history: e.target.value,
                      })
                    }
                    className="border-blue-200 focus:border-blue-400"
                    rows={4}
                    placeholder="Enter any relevant medical history, allergies, medications, etc."
                  />
                </div>
              </div>

              {error && (
                <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                  {error}
                </div>
              )}

              {success && (
                <div className="text-sm text-green-600 bg-green-50 p-3 rounded-lg">
                  {success}
                </div>
              )}

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 cursor-pointer"
                disabled={isSaving}
              >
                <Save className="w-4 h-4 mr-2" />
                {isSaving ? "Saving..." : "Save Changes"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
