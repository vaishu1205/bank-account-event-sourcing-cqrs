import { Router, Request, Response } from "express";
import {
  createAccount,
  depositMoney,
  withdrawMoney,
  closeAccount,
} from "../commands/accountCommands";
import {
  getAccountSummary,
  getAccountEvents,
  getBalanceAt,
  getTransactionHistory,
} from "../queries/accountQueries";

const router = Router();

router.post("/", async (req: Request, res: Response) => {
  try {
    const { accountId, ownerName, initialBalance, currency } = req.body;

    if (!accountId || !ownerName || initialBalance === undefined || !currency) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (initialBalance < 0) {
      return res
        .status(400)
        .json({ message: "Initial balance cannot be negative" });
    }

    await createAccount(
      accountId as string,
      ownerName as string,
      initialBalance as number,
      currency as string,
    );
    return res
      .status(202)
      .json({ message: "Account creation command accepted" });
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Internal server error" });
  }
});

router.post("/:accountId/deposit", async (req: Request, res: Response) => {
  try {
    const accountId = req.params["accountId"] as string;
    const { amount, description, transactionId } = req.body;

    if (!amount || !transactionId) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (amount <= 0) {
      return res.status(400).json({ message: "Amount must be positive" });
    }

    await depositMoney(
      accountId,
      amount as number,
      description as string,
      transactionId as string,
    );
    return res.status(202).json({ message: "Deposit command accepted" });
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Internal server error" });
  }
});

router.post("/:accountId/withdraw", async (req: Request, res: Response) => {
  try {
    const accountId = req.params["accountId"] as string;
    const { amount, description, transactionId } = req.body;

    if (!amount || !transactionId) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    if (amount <= 0) {
      return res.status(400).json({ message: "Amount must be positive" });
    }

    await withdrawMoney(
      accountId,
      amount as number,
      description as string,
      transactionId as string,
    );
    return res.status(202).json({ message: "Withdrawal command accepted" });
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Internal server error" });
  }
});

router.post("/:accountId/close", async (req: Request, res: Response) => {
  try {
    const accountId = req.params["accountId"] as string;
    const { reason } = req.body;

    if (!reason) {
      return res.status(400).json({ message: "Missing required fields" });
    }

    await closeAccount(accountId, reason as string);
    return res.status(202).json({ message: "Close account command accepted" });
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Internal server error" });
  }
});

router.get("/:accountId", async (req: Request, res: Response) => {
  try {
    const accountId = req.params["accountId"] as string;
    const account = await getAccountSummary(accountId);

    if (!account) {
      return res.status(404).json({ message: "Account not found" });
    }

    return res.status(200).json(account);
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Internal server error" });
  }
});

router.get("/:accountId/events", async (req: Request, res: Response) => {
  try {
    const accountId = req.params["accountId"] as string;
    const events = await getAccountEvents(accountId);

    if (!events) {
      return res.status(404).json({ message: "Account not found" });
    }

    return res.status(200).json(events);
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Internal server error" });
  }
});

router.get(
  "/:accountId/balance-at/:timestamp",
  async (req: Request, res: Response) => {
    try {
      const accountId = req.params["accountId"] as string;
      const timestamp = req.params["timestamp"] as string;
      const result = await getBalanceAt(
        accountId,
        decodeURIComponent(timestamp),
      );

      if (!result) {
        return res
          .status(404)
          .json({
            message: "Account not found or no events before this timestamp",
          });
      }

      return res.status(200).json(result);
    } catch (err: unknown) {
      const error = err as { status?: number; message?: string };
      return res
        .status(error.status || 500)
        .json({ message: error.message || "Internal server error" });
    }
  },
);

router.get("/:accountId/transactions", async (req: Request, res: Response) => {
  try {
    const accountId = req.params["accountId"] as string;
    const page = parseInt(req.query["page"] as string) || 1;
    const pageSize = parseInt(req.query["pageSize"] as string) || 10;

    const result = await getTransactionHistory(accountId, page, pageSize);
    return res.status(200).json(result);
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Internal server error" });
  }
});

export default router;
