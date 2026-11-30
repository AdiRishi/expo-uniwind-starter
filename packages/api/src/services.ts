import { Layer } from "effect";

import { TaskRepo } from "./features/tasks/service";

/**
 * Every service the API uses, in memory, for tests. Each runtime built from it
 * starts empty.
 */
export const layerMemory = TaskRepo.layerMemory;

/**
 * In-memory services pre-populated with example data for local development.
 * Replace with a database layer before deploying.
 */
export const layerDevMemory = TaskRepo.layerSeededMemory;

/** The services a host's layer must provide. */
export type ApiServices = Layer.Success<typeof layerMemory>;
