import { appendEvent } from "../db/eventStore";
import { loadAccountAndSnapshot } from "../aggregates/accountLoader";
import { projectEvent } from "../projections/projector";
import { saveSnapshot } from "../db/snapshotStore";

const SNAPSHOT_THRESHOLD = 50;

export async function createAccount(
  accountId: string,
  ownerName: string,
  initialBalance: number,
  currency: string,
): Promise<void> {
  const state = await loadAccountAndSnapshot(accountId);

  if (state.accountId !== "") {
    throw { status: 409, message: "Account already exists" };
  }

  const event = await appendEvent(
    accountId,
    "BankAccount",
    "AccountCreated",
    { accountId, ownerName, initialBalance, currency },
    0,
  );

  await projectEvent(event);
}

export async function depositMoney(
  accountId: string,
  amount: number,
  description: string,
  transactionId: string,
): Promise<void> {
  const state = await loadAccountAndSnapshot(accountId);

  if (state.accountId === "") {
    throw { status: 404, message: "Account not found" };
  }

  if (state.status === "CLOSED") {
    throw { status: 409, message: "Account is closed" };
  }

  if (state.processedTransactionIds.includes(transactionId)) {
    return;
  }

  const event = await appendEvent(
    accountId,
    "BankAccount",
    "MoneyDeposited",
    { amount, description, transactionId },
    state.lastEventNumber,
  );

  await projectEvent(event);

  if (event.event_number % SNAPSHOT_THRESHOLD === 0) {
    const newState = await loadAccountAndSnapshot(accountId);
    await saveSnapshot(
      accountId,
      newState as unknown as Record<string, unknown>,
      event.event_number,
    );
  }
}

export async function withdrawMoney(
  accountId: string,
  amount: number,
  description: string,
  transactionId: string,
): Promise<void> {
  const state = await loadAccountAndSnapshot(accountId);

  if (state.accountId === "") {
    throw { status: 404, message: "Account not found" };
  }

  if (state.status === "CLOSED") {
    throw { status: 409, message: "Account is closed" };
  }

  if (state.balance < amount) {
    throw { status: 409, message: "Insufficient funds" };
  }

  if (state.processedTransactionIds.includes(transactionId)) {
    return;
  }

  const event = await appendEvent(
    accountId,
    "BankAccount",
    "MoneyWithdrawn",
    { amount, description, transactionId },
    state.lastEventNumber,
  );

  await projectEvent(event);

  if (event.event_number % SNAPSHOT_THRESHOLD === 0) {
    const newState = await loadAccountAndSnapshot(accountId);
    await saveSnapshot(
      accountId,
      newState as unknown as Record<string, unknown>,
      event.event_number,
    );
  }
}

export async function closeAccount(
  accountId: string,
  reason: string,
): Promise<void> {
  const state = await loadAccountAndSnapshot(accountId);

  if (state.accountId === "") {
    throw { status: 404, message: "Account not found" };
  }

  if (state.status === "CLOSED") {
    throw { status: 409, message: "Account is already closed" };
  }

  if (state.balance !== 0) {
    throw {
      status: 409,
      message: "Account balance must be zero before closing",
    };
  }

  const event = await appendEvent(
    accountId,
    "BankAccount",
    "AccountClosed",
    { reason },
    state.lastEventNumber,
  );

  await projectEvent(event);
}
