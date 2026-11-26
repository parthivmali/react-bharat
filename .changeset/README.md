# Changesets

Run `npx changeset` in a pull request to describe a change and pick the version bump
(patch / minor / major). On merge to `main`, the release workflow opens a
"Version Packages" PR that updates `package.json` and `CHANGELOG.md`; merging that PR
publishes to npm (once the `NPM_TOKEN` secret is configured).
