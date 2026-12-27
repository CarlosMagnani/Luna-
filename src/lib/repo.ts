import { randomUUID } from "node:crypto";
import { sql, withTransaction, type QueryFn } from "./db";
import { collator } from "./format";
import { addMinutes, dayBounds, toSaoPauloIso } from "./time";
import type { Appointment, Client, ClientVisit, DayAppointment, Service } from "./types";

type ClientRow = {
  id: string;
  name: string;
  phone: string;
  notes: string;
  created_at: Date | string;
  updated_at: Date | string;
};

type ServiceRow = {
  id: string;
  name: string;
  duration_minutes: number;
  price_cents: number;
  created_at: Date | string;
  updated_at: Date | string;
};

type AppointmentRow = {
  id: string;
  client_id: string;
  service_id: string;
  starts_at: Date | string;
  duration_minutes: number;
  price_cents: number;
  status: "scheduled" | "cancelled";
  created_at: Date | string;
  updated_at: Date | string;
};

function iso(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value);
  return toSaoPauloIso(date);
}

function mapClient(row: ClientRow): Client {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    notes: row.notes,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function mapService(row: ServiceRow): Service {
  return {
    id: row.id,
    name: row.name,
    durationMinutes: Number(row.duration_minutes),
    priceCents: Number(row.price_cents),
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

function mapAppointment(row: AppointmentRow): Appointment {
  return {
    id: row.id,
    clientId: row.client_id,
    serviceId: row.service_id,
    startsAt: iso(row.starts_at),
    durationMinutes: Number(row.duration_minutes),
    priceCents: Number(row.price_cents),
    status: row.status,
    createdAt: iso(row.created_at),
    updatedAt: iso(row.updated_at),
  };
}

export async function listClients(): Promise<Client[]> {
  const rows = await sql<ClientRow>("select * from clients");
  const cmp = collator();
  return rows.map(mapClient).sort((a, b) => cmp.compare(a.name, b.name));
}

export async function getClient(id: string): Promise<Client | null> {
  const rows = await sql<ClientRow>("select * from clients where id = $1", [id]);
  return rows[0] ? mapClient(rows[0]) : null;
}

export async function createClient(input: { name: string; phone: string; notes: string }): Promise<Client> {
  const now = new Date();
  const id = randomUUID();
  await sql(
    "insert into clients (id, name, phone, notes, created_at, updated_at) values ($1, $2, $3, $4, $5, $6)",
    [id, input.name, input.phone, input.notes, now.toISOString(), now.toISOString()],
  );
  const created = await getClient(id);
  if (!created) throw new Error("client insert failed");
  return created;
}

export async function updateClient(
  id: string,
  input: { name: string; phone: string; notes: string },
): Promise<Client | null> {
  const now = new Date();
  await sql("update clients set name = $2, phone = $3, notes = $4, updated_at = $5 where id = $1", [
    id,
    input.name,
    input.phone,
    input.notes,
    now.toISOString(),
  ]);
  return getClient(id);
}

export async function listServices(): Promise<Service[]> {
  const rows = await sql<ServiceRow>("select * from services");
  const cmp = collator();
  return rows.map(mapService).sort((a, b) => cmp.compare(a.name, b.name));
}

export async function getService(id: string): Promise<Service | null> {
  const rows = await sql<ServiceRow>("select * from services where id = $1", [id]);
  return rows[0] ? mapService(rows[0]) : null;
}

export async function createService(input: {
  name: string;
  durationMinutes: number;
  priceCents: number;
}): Promise<Service> {
  const now = new Date();
  const id = randomUUID();
  await sql(
    "insert into services (id, name, duration_minutes, price_cents, created_at, updated_at) values ($1, $2, $3, $4, $5, $6)",
    [id, input.name, input.durationMinutes, input.priceCents, now.toISOString(), now.toISOString()],
  );
  const created = await getService(id);
  if (!created) throw new Error("service insert failed");
  return created;
}

export async function updateService(
  id: string,
  input: { name: string; durationMinutes: number; priceCents: number },
): Promise<Service | null> {
  const now = new Date();
  await sql(
    "update services set name = $2, duration_minutes = $3, price_cents = $4, updated_at = $5 where id = $1",
    [id, input.name, input.durationMinutes, input.priceCents, now.toISOString()],
  );
  return getService(id);
}

export async function getAppointment(id: string): Promise<Appointment | null> {
  const rows = await sql<AppointmentRow>("select * from appointments where id = $1", [id]);
  return rows[0] ? mapAppointment(rows[0]) : null;
}

export async function listDayAppointments(date: string): Promise<DayAppointment[]> {
  const { start, end } = dayBounds(date);
  const rows = await sql<AppointmentRow & { client_name: string; service_name: string }>(
    `select a.*, c.name as client_name, s.name as service_name
     from appointments a
     join clients c on c.id = a.client_id
     join services s on s.id = a.service_id
     where a.status = 'scheduled' and a.starts_at >= $1 and a.starts_at < $2
     order by a.starts_at asc`,
    [start, end],
  );
  return rows.map((row) => ({
    ...mapAppointment(row),
    clientName: row.client_name,
    serviceName: row.service_name,
  }));
}

export async function listClientVisits(clientId: string): Promise<ClientVisit[]> {
  const rows = await sql<AppointmentRow & { service_name: string }>(
    `select a.*, s.name as service_name
     from appointments a
     join services s on s.id = a.service_id
     where a.client_id = $1
     order by a.starts_at desc`,
    [clientId],
  );
  return rows.map((row) => ({
    ...mapAppointment(row),
    serviceName: row.service_name,
  }));
}

export type Overlap = { clientName: string; startsAt: string; durationMinutes: number };

async function findOverlapWith(
  query: QueryFn,
  startsAt: Date,
  durationMinutes: number,
  ignoreId?: string,
): Promise<Overlap | null> {
  const end = new Date(startsAt.getTime() + durationMinutes * 60000);
  const rows = await query<AppointmentRow & { client_name: string }>(
    `select a.*, c.name as client_name
     from appointments a
     join clients c on c.id = a.client_id
     where a.status = 'scheduled'
       and ($3::text is null or a.id <> $3)
       and a.starts_at < $2
       and (a.starts_at + (a.duration_minutes * interval '1 minute')) > $1
     order by a.starts_at asc
     limit 1`,
    [startsAt.toISOString(), end.toISOString(), ignoreId ?? null],
  );
  const row = rows[0];
  if (!row) return null;
  return {
    clientName: row.client_name,
    startsAt: iso(row.starts_at),
    durationMinutes: Number(row.duration_minutes),
  };
}

export async function createAppointment(input: {
  clientId: string;
  serviceId: string;
  startsAt: Date;
  durationMinutes: number;
  priceCents: number;
}): Promise<{ appointment: Appointment } | { overlap: Overlap }> {
  return withTransaction(async (query) => {
    await query("select pg_advisory_xact_lock(8142291)");
    const overlap = await findOverlapWith(query, input.startsAt, input.durationMinutes);
    if (overlap) return { overlap };
    const now = new Date();
    const id = randomUUID();
    await query(
      `insert into appointments
        (id, client_id, service_id, starts_at, duration_minutes, price_cents, status, created_at, updated_at)
       values ($1, $2, $3, $4, $5, $6, 'scheduled', $7, $8)`,
      [
        id,
        input.clientId,
        input.serviceId,
        input.startsAt.toISOString(),
        input.durationMinutes,
        input.priceCents,
        now.toISOString(),
        now.toISOString(),
      ],
    );
    const rows = await query<AppointmentRow>("select * from appointments where id = $1", [id]);
    if (!rows[0]) throw new Error("appointment insert failed");
    return { appointment: mapAppointment(rows[0]) };
  });
}

export async function updateAppointment(
  id: string,
  input: {
    clientId: string;
    serviceId: string;
    startsAt: Date;
    durationMinutes: number;
    priceCents: number;
  },
): Promise<{ appointment: Appointment } | { overlap: Overlap } | null> {
  return withTransaction(async (query) => {
    await query("select pg_advisory_xact_lock(8142291)");
    const existing = await query<AppointmentRow>(
      "select * from appointments where id = $1 and status = 'scheduled'",
      [id],
    );
    if (!existing[0]) return null;
    const overlap = await findOverlapWith(query, input.startsAt, input.durationMinutes, id);
    if (overlap) return { overlap };
    const now = new Date();
    await query(
      `update appointments
       set client_id = $2, service_id = $3, starts_at = $4, duration_minutes = $5, price_cents = $6, updated_at = $7
       where id = $1 and status = 'scheduled'`,
      [
        id,
        input.clientId,
        input.serviceId,
        input.startsAt.toISOString(),
        input.durationMinutes,
        input.priceCents,
        now.toISOString(),
      ],
    );
    const rows = await query<AppointmentRow>("select * from appointments where id = $1", [id]);
    if (!rows[0]) return null;
    return { appointment: mapAppointment(rows[0]) };
  });
}

export async function cancelAppointment(id: string): Promise<Appointment | null> {
  const now = new Date();
  await sql(
    "update appointments set status = 'cancelled', updated_at = $2 where id = $1 and status = 'scheduled'",
    [id, now.toISOString()],
  );
  return getAppointment(id);
}

export function endsAt(appointment: Appointment): string {
  return addMinutes(appointment.startsAt, appointment.durationMinutes);
}
