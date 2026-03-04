import pool from "./pool";
import { v4 as uuidv4 } from "uuid";

export interface Snapshot {
  snapshot_id: string;
  aggregate_id: string;
  snapshot_data: Record<string, unknown>;
  last_event_number: number;
  created_at: Date;
}

export async function saveSnapshot(
  aggregateId: string,
  snapshotData: Record<string, unknown>,
  lastEventNumber: number,
): Promise<void> {
  const snapshotId = uuidv4();

  await pool.query(
    `INSERT INTO snapshots (snapshot_id, aggregate_id, snapshot_data, last_event_number)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (aggregate_id)
     DO UPDATE SET snapshot_data = $3, last_event_number = $4, created_at = NOW()`,
    [snapshotId, aggregateId, JSON.stringify(snapshotData), lastEventNumber],
  );
}

export async function getSnapshot(
  aggregateId: string,
): Promise<Snapshot | null> {
  const result = await pool.query(
    `SELECT * FROM snapshots WHERE aggregate_id = $1`,
    [aggregateId],
  );

  if (result.rows.length === 0) return null;
  return result.rows[0];
}
