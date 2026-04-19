"use client";

import type React from "react";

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
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import HeaderComponent from "@/components/HeaderComponent";
import FooterComponent from "@/components/FooterComponent";

export default function RegisterPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState("patient");
  const [specialization, setSpecialization] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    setIsLoading(true);
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      setIsLoading(false);
      return;
    }

    if (role === "doctor" && (!specialization || !licenseNumber)) {
      setError("Specialization and license number are required for doctors");
      setIsLoading(false);
      return;
    }

    try {
      const metadata: any = {
        full_name: fullName,
        phone,
        role,
      };

      if (role === "doctor") {
        metadata.specialization = specialization;
        metadata.license_number = licenseNumber;
      }

      const { error } = await supabase.auth.signUp({
        email,
        password,
      });
      if (error) throw error;

      router.push("/auth/login");
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {/* Form Register */}
      <div className="flex w-full min-h-svh items-center justify-center p-6 md:p-10 bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="w-full max-w-md">
          <div className="flex flex-col gap-6">
            <div className="text-center">
              <h1 className="text-3xl font-bold text-blue-900 mb-2">MedCare</h1>
              <p className="text-blue-600">Medical Appointment System</p>
            </div>
            <Card className="border-blue-200 shadow-lg">
              <CardHeader className="text-center">
                <CardTitle className="text-2xl text-blue-900">
                  Register
                </CardTitle>
                <CardDescription className="text-blue-600">
                  Create your account to get started
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleRegister}>
                  <div className="flex flex-col gap-4">
                    <div className="grid gap-2">
                      <Label htmlFor="fullName" className="text-blue-900">
                        Full Name
                      </Label>
                      <Input
                        id="fullName"
                        type="text"
                        placeholder="Dr. John Smith"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="border-blue-200 focus:border-blue-400"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="email" className="text-blue-900">
                        Email
                      </Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="doctor@medcare.com"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="border-blue-200 focus:border-blue-400"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="phone" className="text-blue-900">
                        Phone
                      </Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+1 (555) 123-4567"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="border-blue-200 focus:border-blue-400"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="role" className="text-blue-900">
                        Role
                      </Label>
                      <Select value={role} onValueChange={setRole}>
                        <SelectTrigger className="border-blue-200 focus:border-blue-400">
                          <SelectValue placeholder="Select your role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="patient">Patient</SelectItem>
                          <SelectItem value="doctor">Doctor</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {role === "doctor" && (
                      <>
                        <div className="grid gap-2">
                          <Label
                            htmlFor="specialization"
                            className="text-blue-900"
                          >
                            Specialization
                          </Label>
                          <Input
                            id="specialization"
                            type="text"
                            placeholder="Cardiology"
                            required
                            value={specialization}
                            onChange={(e) => setSpecialization(e.target.value)}
                            className="border-blue-200 focus:border-blue-400"
                          />
                        </div>
                        <div className="grid gap-2">
                          <Label
                            htmlFor="licenseNumber"
                            className="text-blue-900"
                          >
                            License Number
                          </Label>
                          <Input
                            id="licenseNumber"
                            type="text"
                            placeholder="MD123456"
                            required
                            value={licenseNumber}
                            onChange={(e) => setLicenseNumber(e.target.value)}
                            className="border-blue-200 focus:border-blue-400"
                          />
                        </div>
                      </>
                    )}

                    <div className="grid gap-2">
                      <Label htmlFor="password" className="text-blue-900">
                        Password
                      </Label>
                      <Input
                        id="password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="border-blue-200 focus:border-blue-400"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label
                        htmlFor="confirmPassword"
                        className="text-blue-900"
                      >
                        Confirm Password
                      </Label>
                      <Input
                        id="confirmPassword"
                        type="password"
                        required
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="border-blue-200 focus:border-blue-400"
                      />
                    </div>
                    {error && (
                      <p className="text-sm text-red-600 bg-red-50 p-2 rounded">
                        {error}
                      </p>
                    )}
                    <Button
                      type="submit"
                      className="w-full bg-blue-600 hover:bg-blue-700"
                      disabled={isLoading}
                    >
                      {isLoading ? "Creating account..." : "Register"}
                    </Button>
                  </div>
                  <div className="mt-4 text-center text-sm text-blue-600">
                    Already have an account?{" "}
                    <Link
                      href="/auth/login"
                      className="underline underline-offset-4 hover:text-blue-800"
                    >
                      Sign in here
                    </Link>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </>
  );
}
