Welcome to your new TanStack Start app!

# Getting Started

To run this application:

```bash
npm install
npm run dev
```

# Building For Production

To build this application for production:

```bash
npm run build
```

The application calls its API through the same-origin `/api` path. In development, Vite proxies these requests to `http://localhost:3000`.

## CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every push, on all branches and tags: `npm run typecheck`, `npm run lint`, `npm run check` (Prettier), `npm run coverage` (tests with coverage) and `npm run build` (Node 22, like the Docker image), then checks that the Docker image builds. On `main` and on version tags, the image is built for `linux/amd64` and `linux/arm64` and published to GitHub Container Registry:

| Image                                | Content                                                   |
| ------------------------------------ | --------------------------------------------------------- |
| `ghcr.io/rhaven3/coloc:2.1.0`        | a released version (tag `v2.1.0`): **used in production** |
| `ghcr.io/rhaven3/coloc:2.1`, `:2`    | latest release of the 2.1 line, of the 2 line             |
| `ghcr.io/rhaven3/coloc:latest`       | latest commit of `main` (testing)                         |
| `ghcr.io/rhaven3/coloc:sha-<commit>` | a given commit                                            |

Run the same checks locally before pushing; `npm run format` fixes the formatting. Dependabot (`.github/dependabot.yml`) opens weekly update PRs for npm, the Docker base image (Node major versions excluded) and GitHub Actions.

Formatting-only commits are listed in `.git-blame-ignore-revs`: GitHub skips them in blame views, and `git config blame.ignoreRevsFile .git-blame-ignore-revs` does the same locally.

## Releases

Versions follow [semantic versioning](https://semver.org/) `MAJOR.MINOR.PATCH`, independently of the API's: **major** for a breaking change (for example a new major version of the API to follow), **minor** for a new feature, **patch** for a bug fix.

The version comes only from the Git tag `vX.Y.Z` (no `version` field in `package.json`). To release, from an up-to-date `main` whose CI is green:

```bash
gh release create v2.1.0 --target main --generate-notes
```

The GitHub release lists the pull requests merged since the previous version, and the tag triggers the CI that publishes the `2.1.0` image. Deploy it from [coloc-deploy](https://github.com/Rhaven3/coloc-deploy), where Dependabot proposes the new version.

## Tests

Unit and component tests use [Vitest](https://vitest.dev/) with [Testing Library](https://testing-library.com/) in jsdom (`vitest.config.ts`, separate from the Vite config). Test files sit next to the code they test (`*.test.ts`, `*.test.tsx`).

```bash
npm test            # run once
npx vitest          # watch mode
npm run coverage    # run once with coverage: summary in the terminal, report in coverage/index.html
```

## API types

`src/api/schema.d.ts` is generated from the OpenAPI spec of [colocapi-v2](../colocapi-v2) and committed, so the app builds without the API repository. Import the short names from `#/api/types.ts` (`Task`, `ProductCategory`, `Problem`…) rather than declaring API shapes by hand.

When the API changes, regenerate the file from the spec exported by `./mvnw verify` in `../colocapi-v2` (`target/openapi.json`):

```bash
npm run generate-api-types
```

The CI job « Types de l'API à jour » downloads the `openapi` artifact of the latest green `main` run of colocapi-v2, regenerates the file and fails if it differs. It is not required to merge: it flags an API change to bring over, without blocking unrelated pull requests.

The generator runs through `npx` with a pinned version instead of being a dev dependency: `openapi-typescript` 7 declares a TypeScript 5 peer dependency, while the app uses TypeScript 6.

## Logo and icons

The logo sources are `assets/logo/logo.svg` (default: ink background) and `assets/logo/logo-dark.svg` (for dark backgrounds), with the letters drawn as paths so no font is needed. The header shows them through `src/shared/components/logo.tsx`.

The favicon and app icons in `public/` (`favicon.svg`, which switches to the dark variant with the browser, `favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`) are generated from `logo.svg` and committed. After any change to the logo, regenerate and commit them (Node ≥ 22.18, which runs the TypeScript script directly):

```bash
npm run icons
```

## Installable app (PWA)

`public/manifest.webmanifest` makes the app installable on the home screen (required on iPhone for push notifications). `public/sw.js` is the service worker: it shows Web Push notifications (`{ title, body, url, tag }` sent by the API) and opens their page on click. It has no offline cache. It is served as is, without bundling, and `server.mjs` serves it with `no-cache` so updates reach devices. `src/lib/service-worker.ts` registers it in the browser only, and never in the demo build (`VITE_DEMO=true`), where MSW owns the service worker.

## Docker

The `Dockerfile` builds the production image published by the CI (see [CI](#ci)). The container serves the app on port 5174 and proxies `/api` to `API_BASE_URL`, so browser requests stay same-origin and avoid CORS.

Production runs from the private [coloc-deploy](https://github.com/Rhaven3/coloc-deploy) repository: Docker Compose with Caddy (HTTPS), this image, [colocapi-v2](https://github.com/Rhaven3/colocapi-v2) and PostgreSQL. HTTPS is required: the API sets its access cookie with the `Secure` attribute.

For local development, use `npm run dev` with the API started from `../colocapi-v2` (`./mvnw spring-boot:run`).

## Styling

This project uses [Tailwind CSS](https://tailwindcss.com/) for styling.

### Removing Tailwind CSS

If you prefer not to use Tailwind CSS:

1. Remove the demo pages in `src/routes/demo/`
2. Replace the Tailwind import in `src/styles.css` with your own styles
3. Remove `tailwindcss()` from the plugins array in `vite.config.ts`
4. Remove `@tailwindcss/vite` and `tailwindcss` from `package.json`

## Linting & Formatting

This project uses [eslint](https://eslint.org/) and [prettier](https://prettier.io/) for linting and formatting. Eslint is configured using [tanstack/eslint-config](https://tanstack.com/config/latest/docs/eslint). The following scripts are available:

```bash
npm run lint
npm run format
npm run check
```

## Shadcn

Add components using the latest version of [Shadcn](https://ui.shadcn.com/).

```bash
pnpm dlx shadcn@latest add button
```

## Routing

This project uses [TanStack Router](https://tanstack.com/router) with file-based routing. Routes are managed as files in `src/routes`.

### Adding A Route

To add a new route to your application just add a new file in the `./src/routes` directory.

TanStack will automatically generate the content of the route file for you.

Now that you have two routes you can use a `Link` component to navigate between them.

### Adding Links

To use SPA (Single Page Application) navigation you will need to import the `Link` component from `@tanstack/react-router`.

```tsx
import { Link } from "@tanstack/react-router";
```

Then anywhere in your JSX you can use it like so:

```tsx
<Link to="/about">About</Link>
```

This will create a link that will navigate to the `/about` route.

More information on the `Link` component can be found in the [Link documentation](https://tanstack.com/router/v1/docs/framework/react/api/router/linkComponent).

### Using A Layout

In the File Based Routing setup the layout is located in `src/routes/__root.tsx`. Anything you add to the root route will appear in all the routes. The route content will appear in the JSX where you render `{children}` in the `shellComponent`.

Here is an example layout that includes a header:

```tsx
import { HeadContent, Scripts, createRootRoute } from "@tanstack/react-router";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "My App" },
    ],
  }),
  shellComponent: ({ children }) => (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <header>
          <nav>
            <Link to="/">Home</Link>
            <Link to="/about">About</Link>
          </nav>
        </header>
        {children}
        <Scripts />
      </body>
    </html>
  ),
});
```

More information on layouts can be found in the [Layouts documentation](https://tanstack.com/router/latest/docs/framework/react/guide/routing-concepts#layouts).

## Server Functions

TanStack Start provides server functions that allow you to write server-side code that seamlessly integrates with your client components.

```tsx
import { createServerFn } from "@tanstack/react-start";

const getServerTime = createServerFn({
  method: "GET",
}).handler(async () => {
  return new Date().toISOString();
});

// Use in a component
function MyComponent() {
  const [time, setTime] = useState("");

  useEffect(() => {
    getServerTime().then(setTime);
  }, []);

  return <div>Server time: {time}</div>;
}
```

## API Routes

You can create API routes by using the `server` property in your route definitions:

```tsx
import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";

export const Route = createFileRoute("/api/hello")({
  server: {
    handlers: {
      GET: () => json({ message: "Hello, World!" }),
    },
  },
});
```

## Data Fetching

There are multiple ways to fetch data in your application. You can use TanStack Query to fetch data from a server. But you can also use the `loader` functionality built into TanStack Router to load the data for a route before it's rendered.

For example:

```tsx
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/people")({
  loader: async () => {
    const response = await fetch("https://swapi.dev/api/people");
    return response.json();
  },
  component: PeopleComponent,
});

function PeopleComponent() {
  const data = Route.useLoaderData();
  return (
    <ul>
      {data.results.map((person) => (
        <li key={person.name}>{person.name}</li>
      ))}
    </ul>
  );
}
```

Loaders simplify your data fetching logic dramatically. Check out more information in the [Loader documentation](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading#loader-parameters).

# Learn More

You can learn more about all of the offerings from TanStack in the [TanStack documentation](https://tanstack.com).

For TanStack Start specific documentation, visit [TanStack Start](https://tanstack.com/start).
