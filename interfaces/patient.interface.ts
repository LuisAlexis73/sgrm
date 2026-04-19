export interface Patient {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  role: string;
  created_at: string;
  patients?: Array<{
    date_of_birth: string;
    gender: string;
    address: string;
  }>;
}

export interface NewPatient {
  email: string;
  password: string;
  full_name: string;
  phone: string;
  date_of_birth: string;
  gender: string;
  address: string;
}
