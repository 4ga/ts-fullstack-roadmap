import { NextFunction, Router, type Request, type Response } from "express";
import { validate } from "../middleware/validate";
import { HttpError } from "../middleware/httpError";
import { Widget } from "./widgets.types";
import {
  createWidgetBodySchema,
  listWidgetsQuerySchema,
  widgetIdParamsSchema,
  updateWidgetBodySchema,
} from "./widgets.schemas";

type WidgetsListResult = {
  items: Widget[];
  total: number;
  limit: number;
  offset: number;
};

export type WidgetsStore = {
  create: (name: string) => Widget;
  list: (limit: number, offset: number) => WidgetsListResult;
  getById: (id: string) => Widget | null;
  update: (id: string, patch: { name?: string }) => Widget | null;
  remove: (id: string) => boolean;
};

export function widgetsRouter(store: WidgetsStore) {
  const router = Router();

  // POST /widgets
  router.post(
    "/",
    validate({ body: createWidgetBodySchema }),
    (req: Request, res: Response) => {
      const { name } = req.validated.body as { name: string };
      const created = store.create(name);
      return res.status(201).json(created);
    },
  );

  router.get(
    "/",
    validate({ query: listWidgetsQuerySchema }),
    (req: Request, res: Response) => {
      const { limit, offset } = req.validated.query as {
        limit: number;
        offset: number;
      };
      return res.status(200).json(store.list(limit, offset));
    },
  );

  router.get(
    "/:id",
    validate({ params: widgetIdParamsSchema }),
    (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.validated.params as { id: string };
      const found = store.getById(id);
      if (!found) return next(new HttpError(404));
      return res.status(200).json(found);
    },
  );

  router.patch(
    "/:id",
    validate({ params: widgetIdParamsSchema, body: updateWidgetBodySchema }),
    (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.validated.params as { id: string };
      const patch = req.validated.body as { name?: string };
      const updated = store.update(id, patch);
      if (!updated) return next(new HttpError(404));
      return res.status(200).json(updated);
    },
  );

  router.delete(
    "/:id",
    validate({ params: widgetIdParamsSchema }),
    (req: Request, res: Response, next: NextFunction) => {
      const { id } = req.validated.params as { id: string };
      const ok = store.remove(id);
      if (!ok) return next(new HttpError(404));
      return res.status(204).end();
    },
  );

  return router;
}
