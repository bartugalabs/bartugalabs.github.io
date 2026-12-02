# Releasing Bartuga

This site uses Semantic Versioning, with `package.json` as the single source of
truth for the version. Production deployments are triggered by annotated Git
tags, not by pushes to `main`.

## Versioning

| Change | Bump | Example |
| --- | --- | --- |
| Bug fixes, typo corrections, minor styling | `patch` | `1.0.0` → `1.0.1` |
| New pages, content sections, functionality | `minor` | `1.0.1` → `1.1.0` |
| Redesigns, architectural changes, restructuring | `major` | `1.1.0` → `2.0.0` |

Tags always use the `vMAJOR.MINOR.PATCH` form, for example `v1.0.1`.

The initial release is `v1.0.0`. Later releases are created with
`npm version`, which updates `package.json` and `package-lock.json`, commits the
change and creates the annotated tag in one step.

## Development workflow

`main` is the integration branch. Work on short-lived branches and open a pull
request when a change needs review:

```sh
git switch main
git pull
git switch -c feat/some-change
# edit, then
npm ci
npm run check
npm run build
git add -A
git commit
git push -u origin feat/some-change
```

Pull requests and pushes to `main` run `.github/workflows/ci.yml`: install from
the lockfile, type check and production build. They do **not** deploy.

Merge normal work to `main` without creating a release. A production deployment
only happens when a valid release tag is pushed.

## Create a release

Start from a clean, up-to-date `main`:

```sh
git switch main
git pull
npm ci
npm run check
npm run build
```

Choose one bump:

```sh
npm version patch -m "chore(release): v%s"
npm version minor -m "chore(release): v%s"
npm version major -m "chore(release): v%s"
```

`npm version` performs all of the following:

- updates `version` in `package.json` and `package-lock.json`;
- creates a release commit;
- creates the annotated tag, for example `v1.0.1`.

Push the commit and tag together:

```sh
git push origin main --follow-tags
```

The tag push starts `.github/workflows/deploy.yml`. That workflow:

1. checks out the tagged commit;
2. verifies that the tag matches `^v[0-9]+\.[0-9]+\.[0-9]+$`;
3. verifies that the tag version equals `package.json`'s version;
4. installs dependencies with `npm ci`;
5. type checks and builds the site;
6. uploads the `dist/` directory as the GitHub Pages artifact;
7. deploys through GitHub Pages.

If `main` is protected against direct pushes, push the release commit through a
pull request and push the tag separately after it merges:

```sh
git push origin main
git push origin v1.0.1
```

### Create a GitHub Release

Create the release after the tag has been pushed:

```sh
gh release create v1.0.1 --generate-notes
```

GitHub's generated notes list the changes since the previous release. You can
edit the notes in the repository's Releases page afterwards.

Creating a GitHub Release is optional for deployment. The tag push is what
deploys the site.

## Verify the deployed version

Wait for the Deploy workflow to finish, then check the metadata endpoint:

```sh
curl -s https://bartuga.com/version.json
```

Expected shape:

```json
{
  "version": "1.0.1",
  "commit": "abc1234",
  "buildTime": "2026-12-02T12:00:00Z"
}
```

Confirm that the reported commit matches the tag:

```sh
git rev-parse --short 'v1.0.1^{commit}'
```

Also check that the site itself loads and that the release appears under
**Actions → Deploy to GitHub Pages**. The `github-pages` environment shows the
deployed URL for the run.

GitHub Pages may serve a cached copy of `version.json` for a short time. If the
previous version is still visible, retry with a cache-busting query:

```sh
curl -s 'https://bartuga.com/version.json?cachebust=1'
```

## Roll back

### Redeploy a previous release

Use the manual trigger with the tag you want to restore:

```sh
gh workflow run deploy.yml -f tag=v1.0.0
```

Or open **Actions → Deploy to GitHub Pages → Run workflow** and enter the tag.
The workflow definition comes from the default branch, but it checks out and
builds the requested tag. This rebuilds the old source and republishes it; it
does not rewrite history or move tags.

Verify the rollback:

```sh
curl -s https://bartuga.com/version.json
```

### Restore a previous release in the source

A manual redeploy is a temporary rollback: the next tag release will publish
whatever is on `main` again. To make the rollback permanent without rewriting
history, revert the bad change and publish a new patch release:

```sh
git switch main
git pull
git revert <bad-commit>
npm version patch -m "chore(release): v%s"
git push origin main --follow-tags
gh release create vX.Y.Z --generate-notes
```

For a range of commits, use `git revert <oldest>..<newest>` or GitHub's Revert
button on the pull request. Do not force-push `main`, reset published history,
or delete and reuse a release tag. Once a tag is published, treat it as
immutable.

## First release

The repository starts at `1.0.0` with no tags. After this release-management
change is merged, create the first tag once:

```sh
git switch main
git pull
git tag -a v1.0.0 -m "v1.0.0"
git push origin v1.0.0
gh release create v1.0.0 --generate-notes
```

All later releases should use `npm version` as described above.

## GitHub repository configuration

The workflows assume the following repository settings.

1. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
2. **Custom domain:** `bartuga.com`. The committed `public/CNAME` binds Pages to
   the domain.
3. **Enforce HTTPS** once the certificate has been issued.
4. **Actions → General → Workflow permissions:** read-only is sufficient. Both
   workflows declare the permissions they need.
5. If the `github-pages` environment has deployment protection rules, allow the
   `v*` tag pattern so tag-triggered deployments are accepted.
6. Optional: protect `v*` tags under **Settings → Tags** to prevent accidental
   deletion or movement of release tags.
7. Optional: require the `Validate` workflow on `main` under **Settings →
   Branches**.

No additional secrets, services or repository variables are required.

## Runtime and reproducibility

- Node is pinned in `.node-version`; both workflows read it through
  `actions/setup-node`.
- Dependencies are installed with `npm ci` from the committed
  `package-lock.json`.
- Release builds always check out the exact tag.
- The build metadata in `/version.json` is public: version, short commit and UTC
  build time only.

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| Workflow fails with “does not match package.json version” | The tag and `package.json` disagree. Do not move the tag; fix forward with a new patch release. |
| `workflow_dispatch` fails to check out the tag | The tag does not exist on the remote, or the input is a branch name instead of a tag. |
| Deploy jobs queue behind each other | The `github-pages` concurrency group intentionally serialises production deployments. |
| `/version.json` is missing after a rollback | Releases published before this system was introduced do not contain the endpoint. `v1.0.0` and later do. |
| CI fails on an old tag during rollback | The deployment workflow uses `npm run check --if-present`, so tags without a check script still build. |
