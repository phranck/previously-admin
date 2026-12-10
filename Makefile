# One way to do each thing, so none of it lives in anybody's memory.
#
#   make kit     design/kit/ into interface/nextstep.css, nextstep.js and
#                elements.d.ts, and into the mockup (design/build.py)
#   make web     interface/ into web/, what a backend serves (build_web.py)
#   make test    the Python tests, and the kit's and the page's tests in Node
#                against happy-dom
#   make lint    flake8 on the Python, Oxlint on the interface
#   make types   the type check of the interface
#   make check   lint, types and test, which is what a commit needs
#   make venv    .venv with what the checks need, from requirements-check.txt
#   make lock    requirements-check.in resolved into requirements-check.txt
#
# The generated files are committed. `make kit` and `make web` write them, and
# `make test` fails where either has drifted from its sources.
#
# Node's packages come from package-lock.json and are put into node_modules
# the first time a target needs them.

# The Python the checks run under. `PYTHON=.venv/bin/python3` after `make venv`
# gives them the packages requirements-check.txt pins.
PYTHON ?= python3
# The Python the checks are written for, as .python-version names it.
PYTHON_VERSION := $(shell cat .python-version)
# How pytest reports, `-q` by default.
PYTEST_FLAGS ?= -q
NODE_MODULES := node_modules
OXLINT := $(NODE_MODULES)/.bin/oxlint
TSC := $(NODE_MODULES)/.bin/tsc

.PHONY: kit web test test-python test-dom lint lint-python lint-interface types check venv lock

kit:
	$(PYTHON) design/build.py

web: $(NODE_MODULES)
	$(PYTHON) build_web.py

$(NODE_MODULES): package-lock.json
	npm ci --no-audit --no-fund --loglevel=error
	@touch $@

test: test-python test-dom

test-python: $(NODE_MODULES)
	$(PYTHON) -m pytest tests $(PYTEST_FLAGS)

# The kit's elements and the page's own modules, run in Node against
# happy-dom with the kit's own stylesheet on the page.
test-dom: $(NODE_MODULES)
	node --test tests/kit/*.test.js tests/page/*.test.js

lint: lint-python lint-interface

lint-python:
	$(PYTHON) -m flake8 build_web.py design tests

# `no-undef` is what matters most, because the interface is modules: a name
# that is not imported bundles without a word and fails when somebody presses
# the thing that needs it. A warning fails it as well.
lint-interface: $(NODE_MODULES)
	$(OXLINT) --deny-warnings interface tests/kit tests/page

# What the documentation comments say, read as types under the strict rules.
types: $(NODE_MODULES)
	$(TSC) -p tsconfig.json

check: lint types test

# pip refuses any file whose hash requirements-check.txt does not hold, and
# installs nothing the file does not name.
venv:
	python$(PYTHON_VERSION) -m venv --clear .venv
	.venv/bin/pip install --quiet --require-hashes --no-deps -r requirements-check.txt

# Every package the checks need, what each of them needs in turn, and the hash
# of each of their files, for every platform. Needs uv.
lock:
	uv pip compile --quiet --universal --generate-hashes --python-version $(PYTHON_VERSION) \
		--custom-compile-command 'make lock' --output-file requirements-check.txt requirements-check.in
