import { Layer } from "effect";

import { TaskRepo } from "./features/tasks/service";

/**
 * Every service the API uses, in memory, for tests and for hosts without a
 * database. Each runtime built from it starts empty.
 */
export const layerMemory = TaskRepo.layerMemory;

/** The services a host's layer must provide. */
export type ApiServices = Layer.Success<typeof layerMemory>;
