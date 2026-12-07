export type Role = 'ROLE_ADMIN' | 'ROLE_USER';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface UserRequest {
  email: string;
  password?: string;
  fullName: string;
  role: Role;
  active: boolean;
}

export interface LoginResponse {
  token: string;
  tokenType: string;
  expiresIn: number;
  user: User;
}

export interface Destination {
  id?: string;
  city: string;
  country: string;
  description?: string;
}

export interface Activity {
  id?: string;
  name: string;
  category?: string;
  scheduledDate?: string;
  cost: number;
}

export interface Accommodation {
  id?: string;
  name: string;
  type?: string;
  address?: string;
  checkIn?: string;
  checkOut?: string;
}

export interface Transportation {
  id?: string;
  mode: string;
  carrier?: string;
  departureLocation?: string;
  arrivalLocation?: string;
  departureTime?: string;
  arrivalTime?: string;
}

export interface Travel {
  id?: string;
  title: string;
  userId?: string;
  startDate: string;
  endDate: string;
  durationDays: number;
  destinations: Destination[];
  activities: Activity[];
  accommodation: Accommodation;
  transportation: Transportation;
}

export type PaymentProvider = 'STRIPE' | 'PAYPAL';
export type PaymentStatus = 'ACTIVE' | 'INACTIVE' | 'REVOKED';

export interface PaymentMethod {
  id?: string;
  userId: string;
  provider: PaymentProvider;
  accountIdentifier: string;
  label?: string;
  default: boolean;
  status: PaymentStatus;
  createdAt?: string;
}

export interface PaymentValidationResponse {
  valid: boolean;
  provider: PaymentProvider;
  mode: string;
  message: string;
}

export interface ApiErrorBody {
  status?: number;
  error?: string;
  message?: string;
  traceId?: string;
  fieldErrors?: Record<string, string>;
}
