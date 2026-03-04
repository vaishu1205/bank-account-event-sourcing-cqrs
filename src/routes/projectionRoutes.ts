import { Router, Request, Response } from "express";
import { rebuildAllProjections } from "../projections/projector";
import { getProjectionStatus } from "../queries/accountQueries";

const router = Router();

router.post("/rebuild", async (req: Request, res: Response) => {
  try {
    await rebuildAllProjections();
    return res.status(202).json({ message: "Projection rebuild initiated." });
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Internal server error" });
  }
});

router.get("/status", async (req: Request, res: Response) => {
  try {
    const status = await getProjectionStatus();
    return res.status(200).json(status);
  } catch (err: unknown) {
    const error = err as { status?: number; message?: string };
    return res
      .status(error.status || 500)
      .json({ message: error.message || "Internal server error" });
  }
});

export default router;
