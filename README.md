<div align="center">

[![release](https://img.shields.io/github/v/tag/phranck/previously-admin?style=flat&color=b266e6&label=release)](https://github.com/phranck/previously-admin/tags)
[![check](https://img.shields.io/github/actions/workflow/status/phranck/previously-admin/check.yml?branch=main&style=flat&color=6986ff&label=check)](https://github.com/phranck/previously-admin/actions/workflows/check.yml)
[![license](https://img.shields.io/github/license/phranck/previously-admin?style=flat&color=15c0ea&label=license)](https://layered.mit-license.org)
[![last commit](https://img.shields.io/github/last-commit/phranck/previously-admin/main?style=flat&color=00dfc0&label=last%20commit)](https://github.com/phranck/previously-admin/commits/main)
[![code size](https://img.shields.io/github/languages/code-size/phranck/previously-admin?style=flat&color=70e55a&label=code%20size)](https://github.com/phranck/previously-admin)

<img src="https://previous.li/site/shots/readme-hero.png" alt="A gray circuit board and the NeXT cube rushing at each other, each trailing a smear, with a pressed Merge button and the cursor that pressed it between them, over the name Previously and the line about a Raspberry Pi that boots directly into NeXTSTEP." width="860">

</div>

# Previously admin

Previously admin brings a NeXTSTEP-style workspace to your browser. Use it to configure the emulated NeXT, manage its disks and inspect the Raspberry Pi it runs on.

## Getting started

Open the admin page served by your Previously installation. On your first visit, close the About panel to explore the File Viewer. Double-click an application to open it.

To preview the design without a backend, open [the standalone mockup](design/mockup-nextstep.html) locally in a browser. The live interface needs a backend to read and change settings.

## Project guides

- [Backend integration](docs/backend.md) covers release tags, the files to serve and optional features.
- [Development](docs/development.md) explains where to edit the interface, how to rebuild it and which checks to run.
- [Design and controls](design/README.md) covers the component kit, keyboard shortcuts and [icon and font credits](design/README.md#a-note-on-the-icons-and-the-faces).

## License

This repository has been published under the [MIT](https://layered.mit-license.org) license.
