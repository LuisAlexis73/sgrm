import FooterComponent from "@/components/FooterComponent";
import HeaderComponent from "@/components/HeaderComponent";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <HeaderComponent />

      {/* Hero Section */}
      <main className="container mx-auto px-4 pt-16 min-h-screen">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-blue-900 mb-4">
            Professional Healthcare Management
          </h2>

          <p className="text-xl text-blue-700 mb-8 max-w-2xl mx-auto">
            Streamline your medical practice with our comprehensive appointment
            booking system. Manage patients, doctors, and schedules all in one
            place.
          </p>

          <div className="flex gap-4 justify-center">
            <Button asChild size="lg" className="bg-blue-600 hover:bg-blue-700">
              <Link href="/auth/register">Get Started</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="lg"
              className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
            >
              <Link href="/auth/login">Sign In</Link>
            </Button>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8">
          <Card className="border-blue-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-900">For Patients</CardTitle>
              <CardDescription className="text-blue-600">
                Easy appointment booking and management
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-blue-700 space-y-2">
                <li>• Book appointments online</li>
                <li>• View appointment history</li>
                <li>• Manage personal information</li>
                <li>• Receive appointment reminders</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-900">For Doctors</CardTitle>
              <CardDescription className="text-blue-600">
                Comprehensive practice management
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-blue-700 space-y-2">
                <li>• Manage appointment schedules</li>
                <li>• View patient information</li>
                <li>• Set availability hours</li>
                <li>• Track appointment history</li>
              </ul>
            </CardContent>
          </Card>

          <Card className="border-blue-200 shadow-lg">
            <CardHeader>
              <CardTitle className="text-blue-900">
                For Administrators
              </CardTitle>
              <CardDescription className="text-blue-600">
                Complete system oversight
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="text-sm text-blue-700 space-y-2">
                <li>• Manage all users and roles</li>
                <li>• Oversee appointments</li>
                <li>• Generate reports</li>
                <li>• System configuration</li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <FooterComponent />
    </div>
  );
}
