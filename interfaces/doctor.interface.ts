export interface Doctor {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  created_at: string;
  doctors?: Array<{
    license_number: string;
    specialization: string;
    years_of_experience: number;
    consultation_fee: number;
    is_active: boolean;
  }>;
}

export interface NewDoctor {
  email: string;
  password: string;
  full_name: string;
  phone: string;
  specialization: string;
  license_number: string;
  years_of_experience: number;
  consultation_fee: number;
}
