This project uses the `release-please` GitHub Action to manage semantic versioning and release notes.

## How to release a new version of the package

### Step 1: Create a new feature or fix

Make changes to the codebase as needed for the new release.

### Step 2: Commit and push changes

Commit your changes to the repository and push them to the default branch.

### Step 3: Automatic Pull Request for versioning

The `release-please` GitHub Action will automatically create a pull request with the versioning changes and updated release notes. Review the changes and merge the pull request.

### Step 4: Publish the package

Once the pull request is merged, the `release-please` GitHub Action will automatically publish the package to the npm registry. The publish job uses npm trusted publishing with OpenID Connect (OIDC), so it does not use a stored npm token. npm automatically generates provenance for the package.

If the publish job fails because of a transient error or corrected GitHub/npm settings, use **Re-run failed jobs** on the original workflow run. A re-run uses the original workflow revision and release tag. A workflow fix committed after the failure requires a new release.

## Trusted publishing configuration

The release workflow depends on these repository and npm settings:

- The GitHub environment `npm` permits deployments from the `main` branch only.
- The npm trusted publisher for `@schie/epc` uses these values:
  - Provider: GitHub Actions
  - Organization or user: `schie`
  - Repository: `epc`
  - Workflow filename: `release.yml`
  - Environment name: `npm`
  - Allowed action: `npm publish`

Enter the workflow filename only, not `.github/workflows/release.yml`. A new trusted publisher must complete its first successful publish within two days or it expires.

After the first successful trusted publish:

1. Set the package's npm **Publishing access** to require two-factor authentication and disallow tokens.
2. Confirm that the existing npm token is not used by another project.
3. Delete the repository's `NPM_TOKEN` secret and revoke the token when it has no remaining users.
