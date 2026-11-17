import { Effect, Layer, Option, Schema } from "effect";
import { SqlClient, SqlSchema } from "effect/sql";

import { TaskNotFoundError, TaskRepo } from "@repo/api";

const TaskRow = Schema.Struct({
  id: Schema.String,
  title: Schema.String,
  completed: Schema.BooleanFromBit,
  createdAt: Schema.String,
}).pipe(Schema.encodeKeys({ createdAt: "created_at" }));

const DeletedRow = Schema.Struct({ id: Schema.String });

/**
 * `TaskRepo` on the `tasks` table from `migrations/`. It needs a SQLite
 * `SqlClient`, such as the D1 client. A failing query or a row that does not
 * decode is a defect.
 */
export const TaskRepoSql = Layer.effect(
  TaskRepo,
  Effect.gen(function* () {
    const sql = yield* SqlClient.SqlClient;

    const selectAll = SqlSchema.findAll({
      Request: Schema.Void,
      Result: TaskRow,
      execute: () => sql`SELECT id, title, completed, created_at FROM tasks ORDER BY created_at DESC, rowid DESC`,
    });

    const insertRow = SqlSchema.void({
      Request: TaskRow,
      execute: (row) => sql`INSERT INTO tasks ${sql.insert(row)}`,
    });

    const toggleRow = SqlSchema.findOneOption({
      Request: Schema.String,
      Result: TaskRow,
      execute: (id) =>
        sql`UPDATE tasks SET completed = 1 - completed WHERE id = ${id} RETURNING id, title, completed, created_at`,
    });

    const deleteRow = SqlSchema.findOneOption({
      Request: Schema.String,
      Result: DeletedRow,
      execute: (id) => sql`DELETE FROM tasks WHERE id = ${id} RETURNING id`,
    });

    const list = selectAll().pipe(Effect.orDie, Effect.withSpan("TaskRepo.list"));

    const insert = Effect.fn("TaskRepo.insert")(function* (task: typeof TaskRow.Type) {
      yield* insertRow(task).pipe(Effect.orDie);
    });

    const toggle = Effect.fn("TaskRepo.toggle")(function* (id: string) {
      const row = yield* toggleRow(id).pipe(Effect.orDie);
      if (Option.isNone(row)) {
        return yield* new TaskNotFoundError({ id });
      }
      return row.value;
    });

    const remove = Effect.fn("TaskRepo.remove")(function* (id: string) {
      const row = yield* deleteRow(id).pipe(Effect.orDie);
      if (Option.isNone(row)) {
        return yield* new TaskNotFoundError({ id });
      }
    });

    return TaskRepo.of({ list, insert, toggle, remove });
  }),
);
