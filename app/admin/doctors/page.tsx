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
  Stethoscope,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Doctor, NewDoctor } from "@/interfaces/doctor.interface";
import { createDoctor } from "@/lib/actions";

export default function ADminDoctorsPage() {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [filteredDoctors, setFilteredDoctors] = useState<Doctor[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDoctorOpen, setIsAddDoctorOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [doctorToDelete, setDoctorToDelete] = useState<Doctor | null>(null);
  const { toast } = useToast();
  const supabase = createClient();

  useEffect(() => {
    loadDoctors();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = doctors.filter(
        (doctor) =>
          doctor.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          doctor.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
          doctor.doctors?.[0]?.specialization
            ?.toLowerCase()
            .includes(searchTerm.toLowerCase())
      );
      setFilteredDoctors(filtered);
    } else {
      setFilteredDoctors(doctors);
    }
  }, [searchTerm, doctors]);

  const loadDoctors = async () => {
    try {
      const { data: allDoctors, error } = await supabase
        .from("profiles")
        .select(
          `
          *,
          doctors (specialization, license_number, years_of_experience, consultation_fee, is_active)
        `
        )
        .eq("role", "doctor")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setDoctors(allDoctors || []);
      setFilteredDoctors(allDoctors || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load doctors: " + error.message,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddDoctor = async (formData: FormData) => {
    if (!formData) {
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
      const newDoctor = await createDoctor(formData);
      console.log("new doctor created: ", newDoctor);

      toast({
        title: "Success",
        description: "Doctor created successfully",
      });

      setIsAddDoctorOpen(false);
      loadDoctors();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to create doctor: " + error.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteDoctor = async () => {
    if (!doctorToDelete) return;

    try {
      // Delete doctor info first
      await supabase.from("doctors").delete().eq("id", doctorToDelete.id);

      // Delete profile
      await supabase.from("profiles").delete().eq("id", doctorToDelete.id);

      // Delete user from auth (requires admin privileges)
      await supabase.auth.admin.deleteUser(doctorToDelete.id);

      toast({
        title: "Success",
        description: "Doctor deleted successfully",
      });

      setDeleteDialogOpen(false);
      setDoctorToDelete(null);
      loadDoctors();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete doctor: " + error.message,
        variant: "destructive",
      });
    }
  };

  const openDeleteDialog = (doctor: Doctor) => {
    setDoctorToDelete(doctor);
    setDeleteDialogOpen(true);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800";
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-blue-600">Loading doctors...</div>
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
              <Stethoscope className="w-6 h-6 text-blue-600" />
              <h1 className="text-2xl font-bold text-blue-900">
                Doctor Management
              </h1>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-blue-400" />
              <Input
                placeholder="Search doctors..."
                className="pl-10 border-blue-200 focus:border-blue-400 bg-white"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {/* Add Doctor Dialog */}
            <Dialog open={isAddDoctorOpen} onOpenChange={setIsAddDoctorOpen}>
              <DialogTrigger asChild>
                <Button className="bg-blue-600 hover:bg-blue-700 cursor-pointer">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Add Doctor
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Add New Doctor</DialogTitle>
                  <DialogDescription>
                    Create a new doctor account with professional details
                  </DialogDescription>
                </DialogHeader>

                <form action={handleAddDoctor} className="space-y-4">
                  <div>
                    <Label htmlFor="email">Email *</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="doctor@example.com"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="password">Password *</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="••••••••"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="full_name">Full Name *</Label>
                    <Input
                      id="full_name"
                      placeholder="Dr. John Smith"
                      required
                    />
                  </div>

                  <div>
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" placeholder="+1 (555) 123-4567" />
                  </div>

                  <div>
                    <Label htmlFor="specialization">Specialization *</Label>
                    <Select name="specialization" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select specialization" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Cardiology">Cardiology</SelectItem>
                        <SelectItem value="Neurology">Neurology</SelectItem>
                        <SelectItem value="Dermatology">Dermatology</SelectItem>
                        <SelectItem value="Orthopedics">Orthopedics</SelectItem>
                        <SelectItem value="Pediatrics">Pediatrics</SelectItem>
                        <SelectItem value="Gynecology">Gynecology</SelectItem>
                        <SelectItem value="Psychiatry">Psychiatry</SelectItem>
                        <SelectItem value="General Medicine">
                          General Medicine
                        </SelectItem>
                        <SelectItem value="Emergency Medicine">
                          Emergency Medicine
                        </SelectItem>
                        <SelectItem value="Radiology">Radiology</SelectItem>
                        <SelectItem value="Anesthesiology">
                          Anesthesiology
                        </SelectItem>
                        <SelectItem value="Surgery">Surgery</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="license_number">License Number</Label>
                    <Input id="license_number" placeholder="MD123456" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="years_of_experience">
                        Years of Experience
                      </Label>
                      <Input
                        id="years_of_experience"
                        name="years_of_experience"
                        type="number"
                        defaultValue="0"
                        placeholder="5"
                      />
                    </div>
                    <div>
                      <Label htmlFor="consultation_fee">
                        Consultation Fee ($)
                      </Label>
                      <Input
                        id="consultation_fee"
                        name="consultation_fee"
                        type="number"
                        defaultValue="0"
                        placeholder="100"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button
                      type="button"
                      disabled={isSubmitting}
                      className="flex-1 cursor-pointer"
                    >
                      {isSubmitting ? "Creating..." : "Create Doctor"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsAddDoctorOpen(false);
                      }}
                      className="cursor-pointer"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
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
                  <p className="text-blue-600 text-sm">Active Doctors</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {doctors.filter((d) => d.doctors?.[0]?.is_active).length}
                  </p>
                </div>
                <Badge className="bg-green-100 text-green-800">Active</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-blue-600 text-sm">Specializations</p>
                  <p className="text-2xl font-bold text-blue-900">
                    {
                      new Set(
                        doctors
                          .map((d) => d.doctors?.[0]?.specialization)
                          .filter(Boolean)
                      ).size
                    }
                  </p>
                </div>
                <Badge className="bg-purple-100 text-purple-800">
                  Specialties
                </Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Doctors List */}
        <Card className="border-blue-200 shadow-lg">
          <CardHeader>
            <CardTitle className="text-blue-900 flex items-center gap-2">
              <Stethoscope className="w-5 h-5" />
              Doctors ({filteredDoctors.length})
            </CardTitle>
            <CardDescription className="text-blue-600">
              Manage healthcare professionals
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredDoctors.length > 0 ? (
              <div className="space-y-4">
                {filteredDoctors.map((doctor) => (
                  <Card key={doctor.id} className="bg-blue-50 border-blue-200">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <h3 className="font-semibold text-blue-900 text-lg">
                              Dr. {doctor.full_name || "Unnamed Doctor"}
                            </h3>
                            <Badge className="bg-blue-100 text-blue-800">
                              Doctor
                            </Badge>
                            <Badge
                              className={getStatusColor(
                                doctor.doctors?.[0]?.is_active || false
                              )}
                            >
                              {doctor.doctors?.[0]?.is_active
                                ? "Active"
                                : "Inactive"}
                            </Badge>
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
                              <p className="text-blue-900 font-medium">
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
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-red-200 text-red-700 hover:bg-red-50 bg-transparent"
                            onClick={() => openDeleteDialog(doctor)}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Stethoscope className="w-12 h-12 text-blue-300 mx-auto mb-4" />
                <p className="text-blue-600">No doctors found</p>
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
            <AlertDialogTitle>Delete Doctor</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete Dr. {doctorToDelete?.full_name}?
              This action cannot be undone and will remove all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteDoctor}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete Doctor
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
