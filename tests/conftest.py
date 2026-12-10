"""What more than one test file needs: where the parts of this repository are,
and how the catalogs and the page's own code are read.
"""

import json
import pathlib
import re

#: The root of this repository, which holds `interface/`, `web/` and `design/`.
ROOT = pathlib.Path(__file__).resolve().parent.parent

#: Where the interface is written, which is not where it is served from. The
#: tests read the sources, because that is what somebody edits; what ships is
#: built out of them and is held to them by test_web.py.
INTERFACE = ROOT / "interface"

#: What the backend serves, which `make web` builds out of INTERFACE and
#: `make kit` and the tools in DESIGN write pictures and faces into.
WEB_ROOT = ROOT / "web"

#: The tools that draw the pictures and put the kit together.
DESIGN = ROOT / "design"

#: The kit, one source per component, which design/build.py puts together.
KIT = DESIGN / "kit"

#: Every language the interface speaks, by the name of its catalog, English
#: first because it is the one the others are measured against.
LANGUAGES = ["en", "de", "fr", "it", "es", "sv"]

#: One entry of a catalog: a quoted key, a colon, a quoted sentence, whose
#: escapes, such as `\n` for a line break, are those of a JSON string.
ENTRY = re.compile(r'^\s*"([^"]+)":\s*("(?:[^"\\]|\\.)*"),\s*$')


def catalogue(language):
    """Every entry in one language, read out of its catalog in `interface/lang/`.

    @param language - One of LANGUAGES.
    @returns dict of each key to its sentence, in the order the catalog holds
      them.

    The catalogs are read as text rather than run, because this suite has no
    JavaScript in it and one entry per line is all that needs to be understood.
    """
    text = (INTERFACE / "lang" / f"{language}.js").read_text(encoding="utf-8")
    found = {}
    for line in text.splitlines():
        match = ENTRY.match(line)
        if match:
            found[match.group(1)] = json.loads(match.group(2))
    return found


def page_source():
    """Everything this application's own code is written in, as one text.

    @returns str

    The interface is one module per subject under `interface/app/`, and a test
    that asked only `app.js` would read the twenty lines that start the page
    and none of what it starts.
    """
    modules = sorted((INTERFACE / "app").glob("*.js"))
    return "\n".join(path.read_text(encoding="utf-8")
                     for path in [INTERFACE / "app.js", *modules])
