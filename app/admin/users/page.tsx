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
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { ArrowLeft, Users, Search, UserPlus, Phone, Mail } from "lucide-react";

export default async function AdminUsersPage() {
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

  // Get all users with additional info
  const { data: allUsers } = await supabase
    .from("profiles")
    .select(
      `
      *,
      doctors (specialization, license_number, years_of_experience, consultation_fee, is_active),
      patients (date_of_birth, gender, address)
    `
    )
    .order("created_at", { ascending: false });

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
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

  const calculateAge = (dateOfBirth: string) => {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }
    return age;
  };

  const patients = allUsers?.filter((u) => u.role === "patient") || [];
  const doctors = allUsers?.filter((u) => u.role === "doctor") || [];
  const admins = allUsers?.filter((u) => u.role === "admin") || [];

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
            <h1 className="text-2xl font-bold text-blue-900">
              User Management
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-blue-400" />
              <Input
                placeholder="Search users..."
                className="pl-10 border-blue-200 focus:border-blue-400 bg-white"
              />
            </div>
            <Button asChild className="bg-blue-600 hover:bg-blue-700">
              <Link href="/admin/users/add-patient">
                <UserPlus className="w-4 h-4 mr-2" />
                Add User
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Statistics */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Total Patients</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {patients.length}
                  </p>
                </div>
                <Badge className="bg-green-100 text-green-800">Patients</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Total Doctors</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {doctors.length}
                  </p>
                </div>
                <Badge className="bg-blue-100 text-blue-800">Doctors</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Administrators</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {admins.length}
                  </p>
                </div>
                <Badge className="bg-purple-100 text-purple-800">Admins</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Doctors Section */}
        <Card className="border-blue-200 shadow-lg mb-8">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Doctors ({doctors.length})
            </CardTitle>
            <CardDescription className="text-blue-600">
              Manage healthcare professionals
            </CardDescription>
          </CardHeader>
          <CardContent>
            {doctors.length > 0 ? (
              <div className="space-y-4">
                {doctors.map((doctor) => (
                  <Card key={doctor.id} className="bg-blue-50 border-blue-200">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-blue-900 text-lg">
                              Dr. {doctor.full_name || "Unnamed Doctor"}
                            </h3>
                            <Badge className={getRoleColor(doctor.role)}>
                              {doctor.role}
                            </Badge>
                            {doctor.doctors?.[0]?.is_active ? (
                              <Badge className="bg-green-100 text-green-800">
                                Active
                              </Badge>
                            ) : (
                              <Badge className="bg-red-100 text-red-800">
                                Inactive
                              </Badge>
                            )}
                          </div>

                          <div className="grid md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-blue-600 font-medium">
                                Contact Information
                              </p>
                              <div className="flex items-center gap-2 mb-1">
                                <Mail className="w-4 h-4 text-blue-500" />
                                <p className="text-blue-900">{doctor.email}</p>
                              </div>
                              {doctor.phone && (
                                <div className="flex items-center gap-2">
                                  <Phone className="w-4 h-4 text-blue-500" />
                                  <p className="text-blue-900">
                                    {doctor.phone}
                                  </p>
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="text-blue-600 font-medium">
                                Professional Details
                              </p>
                              <p className="text-blue-900">
                                {doctor.doctors?.[0]?.specialization}
                              </p>
                              <p className="text-blue-700 text-xs">
                                License: {doctor.doctors?.[0]?.license_number}
                              </p>
                              <p className="text-blue-700 text-xs">
                                Experience:{" "}
                                {doctor.doctors?.[0]?.years_of_experience} years
                              </p>
                              <p className="text-blue-700 text-xs">
                                Fee: ${doctor.doctors?.[0]?.consultation_fee}
                              </p>
                            </div>
                          </div>

                          <div className="mt-3 text-xs text-blue-600">
                            Joined: {formatDate(doctor.created_at)}
                          </div>
                        </div>
                        <div className="flex gap-2">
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
                            Suspend
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Users className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                <p className="text-blue-600">No doctors registered</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Patients Section */}
        <Card className="border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Patients ({patients.length})
            </CardTitle>
            <CardDescription className="text-blue-600">
              Manage patient accounts
            </CardDescription>
          </CardHeader>
          <CardContent>
            {patients.length > 0 ? (
              <div className="space-y-4">
                {patients.slice(0, 10).map((patient) => (
                  <Card
                    key={patient.id}
                    className="bg-green-50 border-green-200"
                  >
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-blue-900 text-lg">
                              {patient.full_name || "Unnamed Patient"}
                            </h3>
                            <Badge className={getRoleColor(patient.role)}>
                              {patient.role}
                            </Badge>
                          </div>

                          <div className="grid md:grid-cols-2 gap-4 text-sm">
                            <div>
                              <p className="text-blue-600 font-medium">
                                Contact Information
                              </p>
                              <div className="flex items-center gap-2 mb-1">
                                <Mail className="w-4 h-4 text-blue-500" />
                                <p className="text-blue-900">{patient.email}</p>
                              </div>
                              {patient.phone && (
                                <div className="flex items-center gap-2">
                                  <Phone className="w-4 h-4 text-blue-500" />
                                  <p className="text-blue-900">
                                    {patient.phone}
                                  </p>
                                </div>
                              )}
                            </div>
                            <div>
                              <p className="text-blue-600 font-medium">
                                Personal Details
                              </p>
                              {patient.patients?.[0]?.date_of_birth && (
                                <p className="text-blue-900">
                                  Age:{" "}
                                  {calculateAge(
                                    patient.patients[0].date_of_birth
                                  )}
                                </p>
                              )}
                              {patient.patients?.[0]?.gender && (
                                <p className="text-blue-900 capitalize">
                                  {patient.patients[0].gender}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="mt-3 text-xs text-blue-600">
                            Joined: {formatDate(patient.created_at)}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                          >
                            View
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-red-200 text-red-700 hover:bg-red-50 bg-transparent"
                          >
                            Suspend
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {patients.length > 10 && (
                  <div className="text-center py-4">
                    <p className="text-blue-600 text-sm">
                      Showing 10 of {patients.length} patients
                    </p>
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
                <Users className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                <p className="text-blue-600">No patients registered</p>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
