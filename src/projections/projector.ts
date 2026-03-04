import pool from "../db/pool";
import { Event } from "../db/eventStore";

export async function projectEvent(event: Event): Promise<void> {
  const data = event.event_data as Record<string, unknown>;

  switch (event.event_type) {
    case "AccountCreated":
      await pool.query(
        `INSERT INTO account_summaries (account_id, owner_name, balance, currency, status, version)
         VALUES ($1, $2, $3, $4, 'OPEN', $5)
         ON CONFLICT (account_id) DO NOTHING`,
        [
          data.accountId,
          data.ownerName,
          data.initialBalance,
          data.currency,
          event.event_number,
        ],
      );
      break;

    case "MoneyDeposited":
      await pool.query(
        `UPDATE account_summaries
         SET balance = balance + $1, version = $2
         WHERE account_id = $3`,
        [data.amount, event.event_number, event.aggregate_id],
      );
      await pool.query(
        `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
         VALUES ($1, $2, 'DEPOSIT', $3, $4, $5)
         ON CONFLICT (transaction_id) DO NOTHING`,
        [
          data.transactionId,
          event.aggregate_id,
          data.amount,
          data.description,
          event.timestamp,
        ],
      );
      break;

    case "MoneyWithdrawn":
      await pool.query(
        `UPDATE account_summaries
         SET balance = balance - $1, version = $2
         WHERE account_id = $3`,
        [data.amount, event.event_number, event.aggregate_id],
      );
      await pool.query(
        `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
         VALUES ($1, $2, 'WITHDRAWAL', $3, $4, $5)
         ON CONFLICT (transaction_id) DO NOTHING`,
        [
          data.transactionId,
          event.aggregate_id,
          data.amount,
          data.description,
          event.timestamp,
        ],
      );
      break;

    case "AccountClosed":
      await pool.query(
        `UPDATE account_summaries
         SET status = 'CLOSED', version = $1
         WHERE account_id = $2`,
        [event.event_number, event.aggregate_id],
      );
      break;
  }

  await updateProjectionStatus(event);
}

async function updateProjectionStatus(event: Event): Promise<void> {
  const projections = ["AccountSummaries", "TransactionHistory"];

  for (const projection of projections) {
    await pool.query(
      `UPDATE projection_status
       SET last_processed_event_number_global = GREATEST(last_processed_event_number_global, $1), updated_at = NOW()
       WHERE projection_name = $2`,
      [event.event_number, projection],
    );
  }
}

export async function rebuildAllProjections(): Promise<void> {
  await pool.query(`TRUNCATE TABLE account_summaries, transaction_history`);
  await pool.query(
    `UPDATE projection_status SET last_processed_event_number_global = 0`,
  );

  const result = await pool.query(`SELECT * FROM events ORDER BY event_id ASC`);
  const events: Event[] = result.rows;

  for (const event of events) {
    await projectEvent(event);
  }
}
