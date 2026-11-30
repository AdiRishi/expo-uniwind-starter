<div align="center">

# Expo Uniwind Starter

**An Expo app and a typed API in one repo, ready for foldables and coding agents.**

Two commands start a native app that talks to a tRPC API on your machine.<br>
You need no accounts and no database.

[![CI](https://github.com/AdiRishi/expo-uniwind-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/AdiRishi/expo-uniwind-starter/actions/workflows/ci.yml)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![Effect v4](https://img.shields.io/badge/Effect-v4-1d54de)
[![MIT license](https://img.shields.io/badge/license-MIT-1d54de)](LICENSE)

<img src="docs/media/hero.webp" width="820" alt="The starter running on an iPhone Duo simulator. The closed phone unfolds to half open and the layout changes from one column to two. The view turns to show the device from both sides, then the device opens flat. A request lights each layer of the stack on its way to the server and back. The device then folds into a laptop pose, and the Tasks example opens with its form on the upright half.">

<sub>Recorded on an iPhone Duo simulator in the T3 Code device panel, against the real API.</sub>

[Quick start](#quick-start) · [Why use it](#why-use-it) · [What is inside](#what-is-inside) · [Docs](#docs)

</div>

## What it is

Expo Uniwind Starter is a pnpm monorepo that you copy to start a mobile product. It gives you an Expo SDK 58 app, a tRPC API written with Effect v4, and a Nitro server that deploys the API to Cloudflare Workers.

The Home screen draws those layers as a stack. Press **Send a request** and a real API call lights each layer on its way down to the server and back, then shows the round trip time. When that works, every part of the starter is connected.

## Why use it

### It runs before you sign up for anything

`pnpm ios` and `pnpm dev:server` are the whole setup. The API keeps its data in memory behind an Effect layer, so a local run needs no Cloudflare account and no database.

When you choose a database, you write one layer and pass it in one file, `apps/server/routes/api/trpc/[...path].ts`. The procedures, the tests, and the app stay as they are.

### One layout for phones, tablets, and foldables

<table>
  <tr>
    <td><img src="docs/media/closed.webp" alt="The Home screen on a closed iPhone Duo, in one column with the tabs in the side rail."></td>
    <td><img src="docs/media/open.webp" alt="The Home screen on an open iPhone Duo, with the stack and the text in two columns."></td>
    <td><img src="docs/media/tabletop.webp" alt="The Tasks screen in dark mode on a half-open iPhone Duo, with the form on the upright half and the list on the flat half."></td>
  </tr>
  <tr>
    <td align="center"><sub>Closed. One column.</sub></td>
    <td align="center"><sub>Open. Two columns.</sub></td>
    <td align="center"><sub>Tabletop, in dark mode.</sub></td>
  </tr>
</table>

`AdaptiveSplit` arranges two panes from the hinge status and the window width. A phone shows one pane, a wide window shows two columns, and a half-open foldable shows a top half and a bottom half. In tabletop posture the Tasks form sits on the upright half, so the keyboard opens over the flat half.

Every layout renders the same component tree, so folding the device keeps the scroll position and a half-typed form. A test folds the device in the middle of an edit to protect the draft.

Navigation uses native tabs, stack headers, and form sheets. iOS moves the tab bar into the iPhone Duo side rail or the iPad sidebar without any code from you. The light and dark themes come from one set of tokens in `apps/mobile/src/global.css`.

### Types reach from the form field to the service

```ts
// packages/contracts: one Zod schema.
export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
});

// packages/api: the procedure validates its input with that schema and runs an Effect.
create: publicProcedure.input(createTaskSchema).mutation(({ ctx, input }) =>
  ctx.run(
    Effect.gen(function* () {
      const repo = yield* TaskRepo;
      const task = newTask(input.title);
      yield* repo.insert(task);
      return task;
    }),
  ),
),

// apps/mobile: the form uses the same schema. The router types the client.
const form = useForm({ validators: { onDynamic: createTaskSchema } });
const createTask = useMutation(trpc.tasks.create.mutationOptions());
```

The snippet is abridged from the Tasks example. The app imports only the router's type, so the repo has no code generation step.

Effect gives each service typed errors and tracing spans. One table maps each tagged error to a tRPC error code, and a procedure that can fail with an error missing from the table does not compile. An unexpected failure reaches the client as `INTERNAL_SERVER_ERROR` without its message.

### Coding agents can work in it from the first prompt

<img src="docs/media/t3-code.webp" alt="T3 Code with an agent thread on the left and the iPhone Duo simulator in a 3D view on the right. The agent reports that it sent a request, checked the layout in the laptop stand view, and tapped the Effect layer.">

<sub>An agent in T3 Code sends a request on the simulator, checks the folded layout, and reports what it sees.</sub>

- `AGENTS.md` and `apps/mobile/AGENTS.md` hold the rules that the code cannot show. Both files are short, because an agent loads them on every task.
- The Uniwind and HeroUI Native skills are vendored in `.agents/skills/` and pinned in `skills-lock.json`. `.claude/settings.json` enables Expo's plugin for Claude Code.
- The Effect v4 source is vendored in `.repos/effect/`. Effect v4 differs from the v3 in model training data, so agents read the real API there.
- Oxlint enforces the dependency direction between packages, and each rule's message states the rule. An agent that imports platform code into `@repo/api` reads the correction in the lint output.
- `pnpm bootstrap` prepares a new git worktree. T3 Code and Codex run it when they create one, and `t3.json` adds the dev, check, and test commands to T3 Code.
- `pnpm check` and `pnpm test` verify the whole repo, and Turbo's cache limits each run to the packages a change affects.

### Tests at three layers

- **Unit tests** cover the pure helpers and hooks.
- **Integration tests** use real collaborators. The app's tests render the real routes against the real router in memory. The API's tests call the router over HTTP. The server's tests run the built Worker in `workerd`.
- **Device tests** are deterministic TypeScript files that run on a simulator with `pnpm test:e2e:ios` or `pnpm test:e2e:android`. They make no LLM calls.

CI runs `pnpm check`, `pnpm test`, and `pnpm build` on every pull request. [ADR 0002](docs/adr/0002-layered-test-organization.md) explains the layout.

### You can delete the example feature

Tasks is one feature built across all four packages. It shows optimistic updates that roll back when the API fails, swipe to delete, a native form sheet, and field errors from the shared schema.

When you no longer need it, delete its folders. The repo passes `pnpm check`, `pnpm test`, and `pnpm build` with no feature. [Remove the Tasks example](docs/removing-tasks.md) lists the steps.

## Quick start

You need Node.js 26, pnpm 12, and either Xcode or Android Studio. Use Xcode 27.1 or later to build for iPhone Duo.

1. Copy the starter and name your project.

   ```sh
   npx degit AdiRishi/expo-uniwind-starter my-app
   cd my-app
   git init
   pnpm rename my-app
   pnpm install
   ```

   `pnpm rename` updates the package name, the app identity, the bundle identifiers, the Worker name, the Turbo remote cache `teamId`, and this README's title.

2. Build and launch the app.

   ```sh
   pnpm ios       # or: pnpm android
   ```

   To try the foldable layouts, run `pnpm ios --device "iPhone Duo"`.

3. In a second terminal, start the API.

   ```sh
   pnpm dev:server
   ```

4. Press **Send a request** on the Home screen. A round trip time means the app reached the API.

Then make it yours:

- Edit `apps/mobile/src/screens/home/home-screen.tsx` to replace the Home screen.
- Replace the icons and the splash image in `apps/mobile/assets/`.
- Change `BUNDLE_ID` in `apps/mobile/app.config.ts` before your first store build if you want a different reverse-domain prefix.

## What is inside

| Path                 | What it holds                                                                                                           |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `apps/mobile`        | The Expo app. Expo Router with native tabs, Uniwind (Tailwind CSS 4), HeroUI Native, TanStack Query, and TanStack Form. |
| `packages/api`       | The tRPC router and its Effect v4 services. It imports no host or platform code.                                        |
| `apps/server`        | A Nitro server that mounts the API and deploys to Cloudflare Workers.                                                   |
| `packages/contracts` | Zod schemas shared by the app's forms and the API's procedure inputs.                                                   |
| `tooling/oxlint`     | The vendored anti-slop Oxlint plugin. Its Effect rules run on the API and the server.                                   |
| `docs/adr`           | The architecture decisions and their trade-offs.                                                                        |

## Docs

- [Development](docs/development.md) covers every command, the Android emulator, and running two checkouts at once.
- [Deployment](docs/deployment.md) covers the database layer, Cloudflare Workers, and EAS builds.
- [Remove the Tasks example](docs/removing-tasks.md) lists what to delete.
- [Architecture decision records](docs/adr/README.md) explain why the API lives in its own package and how the tests are organized.
- For Expo's agent plugin, skills, and MCP server, see [Expo AI agents](https://docs.expo.dev/agents.md).

## License

[MIT](LICENSE)
