# Backend integration

Add the interface as a Git submodule in the backend repository. Choose a compatible [release tag](https://github.com/phranck/previously-admin/tags). This example pins v1.2.4.

```bash
git submodule add https://github.com/phranck/previously-admin.git previously-admin
git -C previously-admin checkout v1.2.4
git add .gitmodules previously-admin
```

Commit the staged files in the backend repository. To upgrade, check out the new tag in the submodule and commit the updated submodule reference.

Serve the entire [web directory](../web/) alongside the backend’s API. It includes the built page, scripts, styles, translations and assets. The backend can serve these files directly from the pinned checkout.

## Optional features

The interface reads `capabilities` from responses to `/api/status` and `/api/setup`. The `terminal`, `software` and `dimension_rom` flags control access to the Terminal, software catalog and bundled NeXTdimension ROM. The `setup` list names the jobs the Installer can request.

See the [API response types](../interface/answers.d.ts) and [capability handling](../interface/app/capabilities.js) for the expected values and compatibility behavior.

## Versions

The [About panel](../interface/app/about.js) reads the product name and version from `GET /api/pi` and displays the [Web Admin version](../interface/version.js) separately. The [version test](../tests/test_version.py) checks that each tag on the current commit matches the interface version prefixed with `v`.
