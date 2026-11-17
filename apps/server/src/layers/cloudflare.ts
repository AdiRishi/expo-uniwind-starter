import { D1Client } from "@effect/sql-d1";
import { env } from "cloudflare:workers";
import { Layer } from "effect";

import { TaskRepoSql } from "./tasks/task-repo-sql";

/** The api's services on Cloudflare, backed by the `DB` D1 binding. */
export const CloudflareServices = TaskRepoSql.pipe(Layer.provide(D1Client.layer({ db: env.DB })));
