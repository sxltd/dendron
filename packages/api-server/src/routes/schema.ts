import {
  SchemaDeleteRequest,
  SchemaQueryRequest,
  SchemaReadRequest,
  SchemaWriteRequest,
} from "@sxltd/common-all";
import { Request, Response, Router } from "express";
import asyncHandler from "express-async-handler";
import { SchemaController } from "../modules/schemas";

const router = Router();

router.get(
  "/get",
  // @ts-ignore
  asyncHandler(async (req: Request, res: Response) => {
    const resp = await SchemaController.instance().get(
      req.query as SchemaReadRequest
    );
    res.json(resp);
  })
);

router.post(
  "/delete",
  // @ts-ignore
  asyncHandler(async (req: Request, res: Response) => {
    const resp = await SchemaController.instance().delete(
      req.body as SchemaDeleteRequest
    );
    res.json(resp);
  })
);

router.post(
  "/query",
  // @ts-ignore
  asyncHandler(async (req: Request, res: Response) => {
    const resp = await SchemaController.instance().query(
      req.body as SchemaQueryRequest
    );
    res.json(resp);
  })
);

router.post(
  "/write",
  // @ts-ignore
  asyncHandler(async (req: Request, res: Response) => {
    const resp = await SchemaController.instance().create(
      req.body as SchemaWriteRequest
    );
    res.json(resp);
  })
);

export { router as schemaRouter };
