import { Event } from "../db/eventStore";

export interface BankAccountState {
  accountId: string;
  ownerName: string;
  balance: number;
  currency: string;
  status: "OPEN" | "CLOSED";
  version: number;
  lastEventNumber: number;
  processedTransactionIds: string[];
}

export function createInitialState(): BankAccountState {
  return {
    accountId: "",
    ownerName: "",
    balance: 0,
    currency: "USD",
    status: "OPEN",
    version: 0,
    lastEventNumber: 0,
    processedTransactionIds: [],
  };
}

export function applyEvent(
  state: BankAccountState,
  event: Event,
): BankAccountState {
  const data = event.event_data as Record<string, unknown>;

  switch (event.event_type) {
    case "AccountCreated":
      return {
        ...state,
        accountId: data.accountId as string,
        ownerName: data.ownerName as string,
        balance: data.initialBalance as number,
        currency: data.currency as string,
        status: "OPEN",
        version: event.event_number,
        lastEventNumber: event.event_number,
      };

    case "MoneyDeposited":
      return {
        ...state,
        balance: state.balance + (data.amount as number),
        version: event.event_number,
        lastEventNumber: event.event_number,
        processedTransactionIds: [
          ...state.processedTransactionIds,
          data.transactionId as string,
        ],
      };

    case "MoneyWithdrawn":
      return {
        ...state,
        balance: state.balance - (data.amount as number),
        version: event.event_number,
        lastEventNumber: event.event_number,
        processedTransactionIds: [
          ...state.processedTransactionIds,
          data.transactionId as string,
        ],
      };

    case "AccountClosed":
      return {
        ...state,
        status: "CLOSED",
        version: event.event_number,
        lastEventNumber: event.event_number,
      };

    default:
      return state;
  }
}

export function rebuildState(
  events: Event[],
  initialState?: BankAccountState,
): BankAccountState {
  const base = initialState || createInitialState();
  return events.reduce((state, event) => applyEvent(state, event), base);
}
