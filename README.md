<div align="center">

# Expo Uniwind Starter

**Everything a new mobile project needs, already set up and working together.**

[![CI](https://github.com/AdiRishi/expo-uniwind-starter/actions/workflows/ci.yml/badge.svg)](https://github.com/AdiRishi/expo-uniwind-starter/actions/workflows/ci.yml)
![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-000020?logo=expo&logoColor=white)
![Effect v4](https://img.shields.io/badge/Effect-v4-1d54de)
[![MIT license](https://img.shields.io/badge/license-MIT-1d54de)](LICENSE)

<img src="docs/media/hero.webp" width="820" alt="The starter running on an iPhone Duo simulator. The closed phone unfolds to half open and the layout changes from one column to two. The view turns to show the device from both sides, then the device opens flat. A request lights each layer of the stack on its way to the server and back. The device then folds into a laptop pose, and the Tasks example opens with its form on the upright half.">

[What it is](#-what-it-is) · [Quick start](#-quick-start) · [Agent ready](#-agent-ready) · [What's inside](#-whats-inside)

</div>

## 🚀 What it is

A starter for building a mobile app with a real backend. It's an [Expo](https://expo.dev) app, a typed API, and the server that hosts it, in one monorepo.

`create-expo-app` gives you a good app to start from. This picks up where it leaves off. The API, the shared types, the styling, the linting, and the deployment are set up too.

**What's wired in**

- **[Expo](https://expo.dev) SDK 58** with [Expo Router](https://docs.expo.dev/router/introduction/) and native tabs, headers, and sheets.
- **[Uniwind](https://uniwind.dev)** and **[HeroUI Native](https://heroui.com/docs/native/getting-started)** for [Tailwind CSS](https://tailwindcss.com) styling and ready-made components, in light and dark.
- **[tRPC](https://trpc.io)**, so the app calls the API with full types and no codegen.
- **[Effect](https://effect.website) v4** for services, typed errors, and tracing behind every procedure.
- **[Nitro](https://nitro.build)** to serve it from [Cloudflare Workers](https://workers.cloudflare.com). It keeps its data in memory until you give it a database, so you need no accounts to get started.
- **[TanStack Query](https://tanstack.com/query)** and **[TanStack Form](https://tanstack.com/form)**, with [Zod](https://zod.dev) schemas that the form and the API share.
- **[expo-hinge](https://docs.expo.dev/versions/latest/sdk/hinge/)** layouts that follow the screen on phones, tablets, and foldables like the iPhone Duo.
- **[Turborepo](https://turborepo.com)**, **[pnpm](https://pnpm.io)**, and **[Oxlint and Oxfmt](https://oxc.rs)** for cached builds, linting, and formatting.

**Why start here?** It's a mature starting point. These tools take real time to set up well together. Here that work is already done, in a structure that holds up as the app grows, so you can get straight to building.

## ⚡ Quick start

You need Node.js 26, pnpm, and Xcode or Android Studio.

```sh
npx degit AdiRishi/expo-uniwind-starter my-app
cd my-app
git init
pnpm rename my-app
pnpm install
```

Then start the app and the API, each in its own terminal:

```sh
pnpm ios          # or: pnpm android
```

```sh
pnpm dev:server
```

Press **Send a request** on the Home screen. When a round trip time comes back, the app and the API are talking.

> [!TIP]
> **And that's it 🎉🎉 Now go build your own thing.**

## 🤖 Agent ready

<img src="docs/media/t3-code.webp" alt="T3 Code with an agent thread on the left and the iPhone Duo simulator in a 3D view on the right. The agent reports that it sent a request, checked the layout in the laptop stand view, and tapped the Effect layer.">

The repo is set up so coding agents can work in it well. Short `AGENTS.md` files hold what the code can't show. Skills for Uniwind and HeroUI Native ship in the repo. pnpm links the skills that tRPC and e2e ship with each installed version, and the repo includes the Effect v4 source, because v4 is newer than most models' training data. Lint errors explain the package boundaries. `pnpm bootstrap` readies a fresh worktree in one command.

Open it in [Claude Code](https://claude.com/product/claude-code), [Codex](https://openai.com/codex), or [T3 Code](https://t3.codes) and ask for a feature.

## 📦 What's inside

| Path                 | What lives there                                                          |
| -------------------- | ------------------------------------------------------------------------- |
| `apps/mobile`        | The Expo app: screens, navigation, styling, and the tRPC client.          |
| `apps/server`        | The Nitro server that hosts the API and deploys to Cloudflare Workers.    |
| `packages/api`       | The tRPC router and its Effect services. It knows nothing about its host. |
| `packages/contracts` | The Zod schemas that the app's forms and the API's inputs share.          |

The Tasks example runs through all four, so there's a working feature to copy from.

## 📝 License

[MIT](LICENSE)

---

<div align="center">

Made with ❤️

</div>
