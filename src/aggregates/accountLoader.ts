import { getEvents } from "../db/eventStore";
import { getSnapshot, saveSnapshot } from "../db/snapshotStore";
import {
  BankAccountState,
  createInitialState,
  applyEvent,
  rebuildState,
} from "./BankAccount";

const SNAPSHOT_THRESHOLD = 50;

export async function loadAccount(
  accountId: string,
): Promise<BankAccountState> {
  const snapshot = await getSnapshot(accountId);

  let state = createInitialState();
  let fromEventNumber = 0;

  if (snapshot) {
    state = snapshot.snapshot_data as unknown as BankAccountState;
    fromEventNumber = snapshot.last_event_number;
  }

  const events = await getEvents(accountId, fromEventNumber);

  if (events.length === 0 && !snapshot) {
    return state;
  }

  state = rebuildState(events, state);

  return state;
}

export async function loadAccountAndSnapshot(
  accountId: string,
): Promise<BankAccountState> {
  const state = await loadAccount(accountId);

  if (
    state.lastEventNumber > 0 &&
    state.lastEventNumber % SNAPSHOT_THRESHOLD === 0
  ) {
    await saveSnapshot(
      accountId,
      state as unknown as Record<string, unknown>,
      state.lastEventNumber,
    );
  }

  return state;
}
