import pool from "./pool";
import { v4 as uuidv4 } from "uuid";

export interface Event {
  event_id: string;
  aggregate_id: string;
  aggregate_type: string;
  event_type: string;
  event_data: Record<string, unknown>;
  event_number: number;
  timestamp: Date;
  version: number;
}

export async function appendEvent(
  aggregateId: string,
  aggregateType: string,
  eventType: string,
  eventData: Record<string, unknown>,
  expectedEventNumber: number,
): Promise<Event> {
  const eventId = uuidv4();
  const eventNumber = expectedEventNumber + 1;

  const result = await pool.query(
    `INSERT INTO events (event_id, aggregate_id, aggregate_type, event_type, event_data, event_number, version)
     VALUES ($1, $2, $3, $4, $5, $6, 1)
     RETURNING *`,
    [
      eventId,
      aggregateId,
      aggregateType,
      eventType,
      JSON.stringify(eventData),
      eventNumber,
    ],
  );

  return result.rows[0];
}

export async function getEvents(
  aggregateId: string,
  fromEventNumber: number = 0,
): Promise<Event[]> {
  const result = await pool.query(
    `SELECT * FROM events WHERE aggregate_id = $1 AND event_number > $2 ORDER BY event_number ASC`,
    [aggregateId, fromEventNumber],
  );
  return result.rows;
}

export async function getAllEvents(): Promise<Event[]> {
  const result = await pool.query(`SELECT * FROM events ORDER BY event_id ASC`);
  return result.rows;
}

export async function getTotalEventCount(): Promise<number> {
  const result = await pool.query(`SELECT COUNT(*) FROM events`);
  return parseInt(result.rows[0].count, 10);
}
