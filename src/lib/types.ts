export type Client = {
  id: string;
  name: string;
  phone: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
  createdAt: string;
  updatedAt: string;
};

export type AppointmentStatus = "scheduled" | "cancelled";

export type Appointment = {
  id: string;
  clientId: string;
  serviceId: string;
  startsAt: string;
  durationMinutes: number;
  priceCents: number;
  status: AppointmentStatus;
  createdAt: string;
  updatedAt: string;
};

export type DayAppointment = Appointment & {
  clientName: string;
  serviceName: string;
};

export type ClientVisit = Appointment & {
  serviceName: string;
};
