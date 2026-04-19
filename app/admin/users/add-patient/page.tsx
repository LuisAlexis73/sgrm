"use client";

import { createClient } from "@/lib/supabase/client";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  UserPlus,
  Phone,
  Mail,
  Trash2,
  Edit,
  Heart,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Patient, NewPatient } from "@/interfaces/patient.interface";

export default function AdminPatientsPage() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [filteredPatients, setFilteredPatients] = useState<Patient[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [patientToDelete, setPatientToDelete] = useState<Patient | null>(null);
  const [newPatient, setNewPatient] = useState<NewPatient>({
    email: "",
    password: "",
    full_name: "",
    phone: "",
    date_of_birth: "",
    gender: "",
    address: "",
  });
  const { toast } = useToast();
  const supabase = createClient();

  useEffect(() => {
    loadPatients();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = patients.filter(
        (patient) =>
          patient.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          patient.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          patient.patients?.[0]?.gender
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase())
      );
      setFilteredPatients(filtered);
    } else {
      setFilteredPatients(patients);
    }
  }, [searchTerm, patients]);

  const loadPatients = async () => {
    try {
      const { data: allPatients, error } = await supabase
        .from("profiles")
        .select(
          `
          *,
          patients (date_of_birth, gender, address)
        `
        )
        .eq("role", "patient")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPatients(allPatients || []);
      setFilteredPatients(allPatients || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load patients: " + error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddPatient = async () => {
    if (!newPatient.email || !newPatient.password || !newPatient.full_name) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      // Create user in Supabase Auth
      const { data: authData, error: authError } =
        await supabase.auth.admin.createUser({
          email: newPatient.email,
          password: newPatient.password,
          email_confirm: true,
        });

      if (authError) throw authError;

      const userId = authData.user.id;

      // Create profile
      const { error: profileError } = await supabase.from("profiles").insert({
        id: userId,
        email: newPatient.email,
        full_name: newPatient.full_name,
        phone: newPatient.phone,
        role: "patient",
      });

      if (profileError) throw profileError;

      // Create patient info
      const { error: patientError } = await supabase.from("patients").insert({
        id: userId,
        date_of_birth: newPatient.date_of_birth || null,
        gender: newPatient.gender || null,
        address: newPatient.address || null,
      });

      if (patientError) throw patientError;

      toast({
        title: "Success",
        description: "Patient created successfully",
      });

      // Reset form and close modal
      setNewPatient({
        email: "",
        password: "",
        full_name: "",
        phone: "",
        date_of_birth: "",
        gender: "",
        address: "",
      });
      setIsAddPatientOpen(false);
      loadPatients();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to create patient: " + error.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePatient = async () => {
    if (!patientToDelete) return;

    try {
      // Delete patient info first
      await supabase.from("patients").delete().eq("id", patientToDelete.id);

      // Delete profile
      await supabase.from("profiles").delete().eq("id", patientToDelete.id);

      // Delete user from auth (requires admin privileges)
      await supabase.auth.admin.deleteUser(patientToDelete.id);

      toast({
        title: "Success",
        description: "Patient deleted successfully",
      });

      setDeleteDialogOpen(false);
      setPatientToDelete(null);
      loadPatients();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete patient: " + error.message,
        variant: "destructive",
      });
    }
  };

  const openDeleteDialog = (patient: Patient) => {
    setPatientToDelete(patient);
    setDeleteDialogOpen(true);
  };

  const resetForm = () => {
    setNewPatient({
      email: "",
      password: "",
      full_name: "",
      phone: "",
      date_of_birth: "",
      gender: "",
      address: "",
    });
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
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

  const getGenderColor = (gender: string) => {
    switch (gender?.toLowerCase()) {
      case "male":
        return "bg-blue-100 text-blue-800";
      case "female":
        return "bg-pink-100 text-pink-800";
      case "other":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-blue-600">Loading patients...</div>
      </div>
    );
  }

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
            <div className="flex items-center gap-2">
              <Heart className="w-6 h-6 text-green-600" />
              <h1 className="text-2xl font-bold text-blue-900">
                Patient Management
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-blue-400" />
              <Input
                placeholder="Search patients..."
                className="pl-10 border-blue-200 focus:border-blue-400 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Add Patient Dialog */}
            <Dialog open={isAddPatientOpen} onOpenChange={setIsAddPatientOpen}>
              <DialogTrigger asChild>
                <Button className="bg-green-600 hover:bg-green-700 cursor-pointer">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add Patient
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Patient</DialogTitle>
                  <DialogDescription>
                    Create a new patient account with personal details
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      value={newPatient.email}
                      onChange={(e) =>
                        setNewPatient({ ...newPatient, email: e.target.value })
                      }
                      placeholder="patient@example.com"
                    />
                  </div>

                  <div>
                    <Label htmlFor="password">Password *</Label>
                    <Input
                      id="password"
                      type="password"
                      value={newPatient.password}
                      onChange={(e) =>
                        setNewPatient({
                          ...newPatient,
                          password: e.target.value,
                        })
                      }
                      placeholder="••••••••"
                    />
                  </div>

                  <div>
                    <Label htmlFor="full_name">Full Name *</Label>
                    <Input
                      id="full_name"
                      value={newPatient.full_name}
                      onChange={(e) =>
                        setNewPatient({
                          ...newPatient,
                          full_name: e.target.value,
                        })
                      }
                      placeholder="John Doe"
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      value={newPatient.phone}
                      onChange={(e) =>
                        setNewPatient({ ...newPatient, phone: e.target.value })
                      }
                      placeholder="+1 (555) 123-4567"
                    />
                  </div>

                  <div>
                    <Label htmlFor="date_of_birth">Date of Birth</Label>
                    <Input
                      id="date_of_birth"
                      type="date"
                      value={newPatient.date_of_birth}
                      onChange={(e) =>
                        setNewPatient({
                          ...newPatient,
                          date_of_birth: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <Label htmlFor="gender">Gender</Label>
                    <Select
                      value={newPatient.gender}
                      onValueChange={(value) =>
                        setNewPatient({ ...newPatient, gender: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select gender" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="address">Address</Label>
                    <Input
                      id="address"
                      value={newPatient.address}
                      onChange={(e) =>
                        setNewPatient({
                          ...newPatient,
                          address: e.target.value,
                        })
                      }
                      placeholder="123 Main St, City, State"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button
                    onClick={handleAddPatient}
                    disabled={isSubmitting}
                    className="flex-1 cursor-pointer"
                  >
                    {isSubmitting ? "Creating..." : "Create Patient"}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsAddPatientOpen(false);
                      resetForm();
                    }}
                    className="cursor-pointer"
                  >
                    Cancel
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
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
                  <p className="text-blue-600 text-sm">Male Patients</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {
                      patients.filter(
                        (p) => p.patients?.[0]?.gender?.toLowerCase() === "male"
                      ).length
                    }
                  </p>
                </div>
                <Badge className="bg-blue-100 text-blue-800">Male</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Female Patients</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {
                      patients.filter(
                        (p) =>
                          p.patients?.[0]?.gender?.toLowerCase() === "female"
                      ).length
                    }
                  </p>
                </div>
                <Badge className="bg-pink-100 text-pink-800">Female</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Patients List */}
        <Card className="border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Heart className="w-5 h-5" />
              Patients ({filteredPatients.length})
            </CardTitle>
            <CardDescription className="text-blue-600">
              Manage patient accounts
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredPatients.length > 0 ? (
              <div className="space-y-4">
                {filteredPatients.slice(0, 20).map((patient) => (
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
                            <Badge className="bg-green-100 text-green-800">
                              Patient
                            </Badge>
                            {patient.patients?.[0]?.gender && (
                              <Badge
                                className={getGenderColor(
                                  patient.patients[0].gender
                                )}
                              >
                                {patient.patients[0].gender}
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
                                  )}{" "}
                                  years
                                </p>
                              )}
                              {patient.patients?.[0]?.address && (
                                <p className="text-blue-700 text-xs">
                                  {patient.patients[0].address}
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
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-red-200 text-red-700 hover:bg-red-50 bg-transparent"
                            onClick={() => openDeleteDialog(patient)}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}

                {filteredPatients.length > 20 && (
                  <div className="text-center py-4">
                    <p className="text-blue-600 text-sm">
                      Showing 20 of {filteredPatients.length} patients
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
                <Heart className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                <p className="text-blue-600">No patients found</p>
                {searchTerm && (
                  <Button
                    onClick={() => setSearchTerm("")}
                    variant="outline"
                    className="mt-2 border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
                  >
                    Clear Search
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Patient</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete {patientToDelete?.full_name}? This
              action cannot be undone and will remove all associated data
              including appointment history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeletePatient}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Patient
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
