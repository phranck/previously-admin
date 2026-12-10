"""Nothing in this repository names a backend that serves it.

Every backend serves the same interface, and it reads what a backend offers
from the backend's own answers (`interface/app/capabilities.js`). A comment or
a name that speaks of one particular backend is a promise about that backend
which nothing here can keep, and the next backend reads it as a rule. So the
code, its comments, the tools and the documents speak of "the backend".

Two things are not held to it, because they are what a backend sends rather
than what this repository says about one. The sentences of the catalogs are
what a person reads when a backend answers with a reason, in the words that
person knows the machine by. And the names of the reasons a backend answers
with are the wire format, which every backend and this interface share.
"""

import re

import pytest

from conftest import INTERFACE, ROOT, ENTRY

#: Every name that speaks of one particular backend or of where one lives, each
#: with the flags it is matched with. A word the interface uses for something
#: else, such as the CSS keyword `circle`, is told apart by its case.
NAMES = [
    re.compile(r"\bkernel", re.I),
    re.compile(r"\bforks?\b|\bforked\b", re.I),
    re.compile(r"\bF12\b"),
    re.compile(r"\bbare[ -]?metal\b", re.I),
    re.compile(r"\blinux\b", re.I),
    re.compile(r"\bCircle\b"),
    re.compile(r"\bprevious(?:ly)?[-_](?:bm|linux)\b", re.I),
    re.compile(r"\bphranck/previously(?![\w.-])"),
    re.compile(r"\bdpkg\b|\bapt\b|\bsystemd\b|\bDebian\b|\bRaspberry Pi OS\b"),
    re.compile(r"\bPython (?:service|admin|backend|code)\b", re.I),
    re.compile(r"\bC\+\+"),
    re.compile(r"(?<![\w-])admin/"),
    re.compile(r"\bkReason"),
]

#: The reasons a backend answers with whose names contain one of NAMES. They
#: are the wire format, as the docstring above says, and are taken out of a
#: text before it is read.
WIRE_NAMES = ["kernel.not-startable", "kernel.upload-not-kept"]

#: What is not read: what other people wrote and what is generated from a
#: source that is read. `web/` is built out of `interface/` and held to it by
#: test_web.py; `package-lock.json` names the packages npm resolved, one of
#: them built for each operating system. This file names every one of NAMES.
LEFT_OUT = {"node_modules", ".git", ".venv", "vendor", "__pycache__", ".pytest_cache"}
LEFT_OUT_FILES = {"package-lock.json", "test_neutral.py"}
GENERATED = ROOT / "web"

#: A picture or a face carried inside a text as base64, whose letters spell a
#: name now and then by chance.
CARRIED = re.compile(r"data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+")


def texts():
    """@returns list of pathlib.Path - Every file of this repository that is
    text and is read, sorted."""
    found = []
    for path in sorted(ROOT.rglob("*")):
        relative = path.relative_to(ROOT)
        if (not path.is_file() or LEFT_OUT & set(relative.parts)
                or path.name in LEFT_OUT_FILES or GENERATED in path.parents):
            continue
        try:
            path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        found.append(path)
    return found


def read(path):
    """One file as this test reads it.

    @param path - A file texts() found.
    @returns str - Its text with the pictures carried in it taken out, the
      names of WIRE_NAMES taken out, and, in a catalog, every sentence taken out
      and its key kept.
    """
    text = CARRIED.sub("", path.read_text(encoding="utf-8"))
    for name in WIRE_NAMES:
        text = text.replace(name, "")
    if path.parent == INTERFACE / "lang":
        text = "\n".join(
            ENTRY.sub(lambda match: '"%s": "",' % match.group(1), line)
            for line in text.splitlines())
    return text


def named_in(text):
    """@param text - What read() returns.
    @returns list of str - Each line that names a backend, with its number."""
    return ["%d: %s" % (number, line.strip())
            for number, line in enumerate(text.splitlines(), 1)
            if any(name.search(line) for name in NAMES)]


@pytest.mark.parametrize("path", texts(), ids=lambda path: str(path.relative_to(ROOT)))
def test_nothing_names_a_backend(path):
    assert named_in(read(path)) == []


def test_every_name_is_found():
    """The test above passes on a repository it cannot read, so this is what
    says each pattern finds what it is for, and leaves alone what it is not."""
    for sentence in ["the kernel's admin", "the bare metal fork", "the F12 menu",
                     "the Linux service", "Circle's sockets", "previously-bm",
                     "phranck/previously", "what dpkg has", "the Python service",
                     "the C++ admin", "admin/previously/server.py", "kReasonUpdate"]:
        assert named_in(sentence), sentence
    for sentence in ["radial-gradient(circle at top left", "phranck/previous.li",
                     "github.com/phranck/previously-admin/tags",
                     "the backend", "PREVIOUSLY"]:
        assert named_in(sentence) == [], sentence


def test_the_catalogs_keep_their_keys():
    """A catalog's sentences are left out, and its keys are still read."""
    catalog = INTERFACE / "lang" / "en.js"

    assert '"told.setup.wrong-release": ""' in read(catalog)


def test_there_is_something_to_read():
    assert len(texts()) > 100
