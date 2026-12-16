# Developing the interface

Use the Node.js version in [.nvmrc](../.nvmrc) and the Python version in [.python-version](../.python-version). From a fresh checkout, run these commands at the repository root.

```bash
make venv
make check PYTHON=.venv/bin/python3
```

`make venv` clears and recreates the local `.venv`. The first target that needs Node.js packages installs them with `npm ci` from [package-lock.json](../package-lock.json).

## Editing and rebuilding

| Change | Source | Run in order |
|---|---|---|
| Application logic, markup or styles | [interface/](../interface/) and [application modules](../interface/app/) | `make web` |
| Translations | [Language catalogs](../interface/lang/) | `make web` |
| Shared components | [Component kit](../design/kit/) | `make kit` then `make web` |

`make kit` regenerates the kit’s stylesheet, script and element declarations in `interface/` and updates the [standalone mockup](../design/mockup-nextstep.html). See the [design guide](../design/README.md) for asset generation.

`make web` runs [build_web.py](../build_web.py) to bundle the page, scripts, styles and catalogs in [web/](../web/). Commit generated changes with their sources.

## Checking changes

Run `make check PYTHON=.venv/bin/python3` after rebuilding. The [Makefile](../Makefile) groups the checks into three targets.

- `make lint` runs flake8 and Oxlint.
- `make types` checks the interface against its types, including [API responses](../interface/answers.d.ts) and [events](../interface/events.d.ts).
- `make test` runs the [Python tests](../tests/) and the Node.js tests for the [kit](../tests/kit/) and [page](../tests/page/). The tests catch stale generated files.

Keep code, comments and documentation independent of any particular backend. The [neutrality test](../tests/test_neutral.py) enforces this rule.
