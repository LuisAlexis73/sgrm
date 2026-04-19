import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function HeaderComponent() {
  return (
    <header className="border-b border-blue-200 bg-white/80 backdrop-blur-sm">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        <a href="/" className="flex items-center flex-col lg:flex-row gap-2">
          <h1 className="text-2xl font-bold text-blue-900">MedCare</h1>
          <span className="text-blue-600 pt-1">Medical Appointment System</span>
        </a>
        <div className="flex gap-2">
          <Button
            asChild
            variant="outline"
            className="border-blue-200 text-blue-700 hover:bg-blue-50 bg-transparent"
          >
            <Link href="/auth/login">Sign In</Link>
          </Button>
          <Button asChild className="bg-blue-600 hover:bg-blue-700">
            <Link href="/auth/register">Register</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
