import pool from "../db/pool";
import { getEvents } from "../db/eventStore";
import { rebuildState, createInitialState } from "../aggregates/BankAccount";
import { Event } from "../db/eventStore";

export async function getAccountSummary(accountId: string) {
  const result = await pool.query(
    `SELECT * FROM account_summaries WHERE account_id = $1`,
    [accountId],
  );

  if (result.rows.length === 0) return null;

  const row = result.rows[0];
  return {
    accountId: row.account_id,
    ownerName: row.owner_name,
    balance: parseFloat(row.balance),
    currency: row.currency,
    status: row.status,
  };
}

export async function getAccountEvents(accountId: string) {
  const events = await getEvents(accountId, 0);

  if (events.length === 0) return null;

  return events.map((event) => ({
    eventId: event.event_id,
    eventType: event.event_type,
    eventNumber: event.event_number,
    data: event.event_data,
    timestamp: event.timestamp,
  }));
}

export async function getBalanceAt(accountId: string, timestamp: string) {
  const result = await pool.query(
    `SELECT * FROM events WHERE aggregate_id = $1 AND timestamp <= $2 ORDER BY event_number ASC`,
    [accountId, timestamp],
  );

  if (result.rows.length === 0) return null;

  const events: Event[] = result.rows;
  const state = rebuildState(events, createInitialState());

  return {
    accountId,
    balanceAt: state.balance,
    timestamp,
  };
}

export async function getTransactionHistory(
  accountId: string,
  page: number,
  pageSize: number,
) {
  const offset = (page - 1) * pageSize;

  const countResult = await pool.query(
    `SELECT COUNT(*) FROM transaction_history WHERE account_id = $1`,
    [accountId],
  );

  const totalCount = parseInt(countResult.rows[0].count, 10);
  const totalPages = Math.ceil(totalCount / pageSize);

  const result = await pool.query(
    `SELECT * FROM transaction_history WHERE account_id = $1 ORDER BY timestamp ASC LIMIT $2 OFFSET $3`,
    [accountId, pageSize, offset],
  );

  return {
    currentPage: page,
    pageSize,
    totalPages,
    totalCount,
    items: result.rows.map((row) => ({
      transactionId: row.transaction_id,
      type: row.type,
      amount: parseFloat(row.amount),
      description: row.description,
      timestamp: row.timestamp,
    })),
  };
}

export async function getProjectionStatus() {
  const totalResult = await pool.query(`SELECT COUNT(*) FROM events`);
  const totalEventsInStore = parseInt(totalResult.rows[0].count, 10);

  const statusResult = await pool.query(`SELECT * FROM projection_status`);

  const projections = statusResult.rows.map((row) => ({
    name: row.projection_name,
    lastProcessedEventNumberGlobal: parseInt(
      row.last_processed_event_number_global,
      10,
    ),
    lag:
      totalEventsInStore - parseInt(row.last_processed_event_number_global, 10),
  }));

  return {
    totalEventsInStore,
    projections,
  };
}
