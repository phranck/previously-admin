<div align="center">

[![release](https://img.shields.io/github/v/tag/phranck/previously-admin?style=flat&color=b266e6&label=release)](https://github.com/phranck/previously-admin/tags)
[![check](https://img.shields.io/github/actions/workflow/status/phranck/previously-admin/check.yml?branch=main&style=flat&color=6986ff&label=check)](https://github.com/phranck/previously-admin/actions/workflows/check.yml)
[![license](https://img.shields.io/github/license/phranck/previously-admin?style=flat&color=15c0ea&label=license)](https://layered.mit-license.org)
[![last commit](https://img.shields.io/github/last-commit/phranck/previously-admin/main?style=flat&color=00dfc0&label=last%20commit)](https://github.com/phranck/previously-admin/commits/main)
[![code size](https://img.shields.io/github/languages/code-size/phranck/previously-admin?style=flat&color=70e55a&label=code%20size)](https://github.com/phranck/previously-admin)

<img src="https://previous.li/site/shots/readme-hero.png" alt="A gray circuit board and the NeXT cube rushing at each other, each trailing a smear, with a pressed Merge button and the cursor that pressed it between them, over the name Previously and the line about a Raspberry Pi that boots directly into NeXTSTEP." width="860">

</div>

# Previously admin

The admin of Previously is a NeXTSTEP workspace in a browser. It configures the emulated NeXT, its disks and the board it runs on, and it looks like the machine it configures.

This repository holds that interface and everything it is made of. A backend serves it and answers its requests. Every backend takes it from here at a tagged version, so every one of them serves the same interface.

## What is in it

| Folder or file | What it holds |
|---|---|
| `interface/` | The interface as it is written: one module per subject in `app/`, the markup, the stylesheets, the catalogs of its six languages in `lang/`, and the type declarations. |
| `interface/version.js` | The interface's version, the one place it is written. |
| `interface/answers.d.ts` | What a backend answers, one type per route of its JSON API. |
| `interface/events.d.ts` | The events the kit and the page raise. |
| `web/` | What a backend serves. `make web` builds it out of `interface/`, and nothing in it is written by hand. |
| `design/` | The kit, one source per component in `design/kit/`, and the tools that draw the pictures and fetch the faces. `design/README.md` says what each tool does. |
| `tests/` | The Python tests that hold the generated files to their sources and the catalogs to the code, and the kit's and the page's tests in Node in `tests/kit/` and `tests/page/`. |
| `build_web.py` | The build of `web/` out of `interface/`. |

## Serving it

A backend mounts this repository as a git submodule at a tag and serves the files of `web/`. The interface asks the backend what it offers through the `capabilities` member of `GET /api/status` (`interface/app/capabilities.js`), and it shows only what the backend offers. It has no branch for any particular backend.

```bash
git submodule add https://github.com/phranck/previously-admin.git previously-admin
git -C previously-admin checkout v1.1.0
```

A newer version is a new tag here and a new pin there. The version is written once, in `interface/version.js`, and the tag names the same number, which `tests/test_version.py` checks. The About panel shows it as "Web Admin 1.1.0", the same in every language, under the product and its version, which a backend names in the `product` and `version` members of `GET /api/pi`.

## Working on it

The checks need Node, at the version `.nvmrc` names, and Python, at the version `.python-version` names. `make venv` puts what the Python tests need into `.venv`, and the first target that needs Node's packages installs the versions `package-lock.json` pins.

```bash
make venv
make check PYTHON=.venv/bin/python3
```

A change to a component in `design/kit/` is followed by `make kit`, and a change to anything in `interface/` by `make web`. Both write files that are committed, and `make check` fails where either has drifted from its sources.

| Target | What it does |
|---|---|
| `make kit` | Puts `design/kit/` together into `interface/nextstep.css`, `interface/nextstep.js` and `interface/elements.d.ts`, and bakes the mockup. |
| `make web` | Builds `web/` out of `interface/`. |
| `make test` | The Python tests and the Node tests. |
| `make lint` | flake8 on the Python and Oxlint on the interface. |
| `make types` | The type check of the interface. |
| `make check` | Lint, types and tests, which is what a commit needs. |

Nothing in this repository names a backend. The interface, its comments, the tools and the documents speak of "the backend", and `tests/test_neutral.py` fails on a name that speaks of one in particular.

## License

This repository has been published under the [MIT](https://layered.mit-license.org) license.
