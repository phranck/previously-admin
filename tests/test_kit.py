"""The files the interface is built and checked from are the kit, put together.

They are generated, and a generated file that somebody edits by hand is a
change that the next build throws away without saying so. This is what says
so, and it is the reason the kit can be one source again: the copies cannot
drift, because a drifted copy fails here.
"""

import importlib.util
import re

import pytest
from PIL import Image

from conftest import DESIGN, INTERFACE, KIT

#: The builder, loaded from where it lives rather than installed. It writes
#: nothing when it is imported.
BUILDER = DESIGN / "build.py"


@pytest.fixture(scope="module")
def build():
    spec = importlib.util.spec_from_file_location("build", BUILDER)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_the_builder_is_where_the_tests_look_for_it():
    assert BUILDER.is_file()


def test_the_stylesheet_is_what_the_kit_says(build):
    served = (INTERFACE / "nextstep.css").read_text(encoding="utf-8")

    assert served == build.stylesheet(), "run design/build.py"


def test_the_script_is_what_the_kit_says(build):
    served = (INTERFACE / "nextstep.js").read_text(encoding="utf-8")

    assert served == build.script(), "run design/build.py"


def test_the_tag_map_is_what_the_kit_says(build):
    """Which tag is which element, for the type checker. A tag the kit defines
    that is missing here is one `querySelector` answers as a bare Element."""
    served = (INTERFACE / "elements.d.ts").read_text(encoding="utf-8")

    assert served == build.elements(), "run design/build.py"


#: A picture the kit's stylesheet points at, by the name of its file.
NAMED_PICTURE = re.compile(r'url\("parts/([^"]+)"\)')


def test_every_picture_the_kit_names_is_served(build):
    """The kit names its pictures by hand, and the admin serves them from
    web/parts. A name with no file there is an icon that never appears and a
    404 on every load, and nothing else in the suite would notice."""
    named = NAMED_PICTURE.findall(build.stylesheet())
    assert len(named) > 20, "the stylesheet names no pictures this can read"

    missing = [name for name in named if not (build.PARTS / name).is_file()]
    assert missing == []


#: A length in whole pixels, as the kit's tokens state one.
PIXELS = re.compile(r"\s*(\d+)px\s*")

#: The edges a box's height runs between: its top one and its bottom one.
EDGES_ACROSS = 2


def test_the_slider_knob_is_as_large_as_its_picture(build):
    """The knob is NeXTSTEP's picture laid as its background, so the width the
    kit gives it, and the slot inside the slider's edge that it fills, are the
    picture's own size. A picture cut again at another size would be cropped
    or tiled, and the travel the script works out from the width would run
    past the end of the trough."""
    tokens = dict(TOKEN.findall(stylesheets(build)))

    def pixels(name):
        return int(PIXELS.fullmatch(tokens[name]).group(1))

    inside = pixels("--slider-height") - EDGES_ACROSS * pixels("--edge-border")
    laid = (pixels("--slider-knob-width"), inside)
    assert laid == Image.open(build.PARTS / "slider-knob.png").size


#: A face a stylesheet ships, by the family its `@font-face` rule gives it.
SHIPPED_FAMILY = re.compile(r'@font-face\s*\{[^}]*font-family:\s*"([^"]+)"', re.S)

#: A `@font-face` rule, which names the family it ships rather than one a rule
#: draws in.
FONT_FACE_RULE = re.compile(r"@font-face\s*\{[^}]*\}", re.S)

#: Where a rule sets a face: a `font` shorthand or a `font-family`. The
#: lookbehind keeps out a custom property such as `--font`, which is a token
#: rather than a rule.
SETS_A_FACE = re.compile(r"(?<![\w-])font(-family)?\s*:\s*([^;}]+)")

#: A custom property and its value, as the stylesheets declare them.
TOKEN = re.compile(r"(--[\w-]+)\s*:\s*([^;}]+)")

#: A whole value that is one custom property and nothing else.
ONE_TOKEN = re.compile(r"var\((--[\w-]+)\)")


def stylesheets(build):
    """@returns the kit's stylesheet and this interface's own, without comments."""
    both = build.stylesheet() + (INTERFACE / "app.css").read_text(encoding="utf-8")
    return re.sub(r"/\*.*?\*/", "", both, flags=re.S)


def families(shorthand, value):
    """The list of families a declaration sets, or None where it sets none.

    @param shorthand - True for `font`, False for `font-family`.
    @param value - What the declaration says.
    @returns str or None.

    The `font` shorthand ends in the families and states a size before them,
    so they are what follows the first word that is a size. A shorthand with
    no size, such as `font: inherit`, takes the face from elsewhere.
    """
    if not shorthand:
        return value.strip()
    words = value.split()
    for index, word in enumerate(words):
        if re.search(r"\d|var\(", word):
            return " ".join(words[index + 1:])
    return None


def first_family(listed, tokens):
    """@returns the family a list draws in, following a token to its value."""
    first = listed.split(",")[0].strip()
    while (token := ONE_TOKEN.fullmatch(first)):
        first = tokens[token.group(1)].split(",")[0].strip()
    return first.strip('"')


def test_every_face_the_interface_draws_in_is_one_it_ships(build):
    """A face named from the machine, such as Helvetica, is a different face on
    every machine, and Arial or a browser's own sans stands in where there is
    none. So the face a rule draws in, the first of its list, is one the
    stylesheets ship themselves. What follows it in the list is there for a
    file that failed to load."""
    css = stylesheets(build)
    shipped = set(SHIPPED_FAMILY.findall(css))
    assert "Inconsolata" in shipped, "the stylesheets ship no face this can read"
    tokens = dict(TOKEN.findall(css))

    drawn = set()
    for prefix, value in SETS_A_FACE.findall(FONT_FACE_RULE.sub("", css)):
        listed = families(not prefix, value)
        if listed:
            drawn.add(first_family(listed, tokens))
    assert len(drawn) > 1, "no rule sets a face this can read"

    assert sorted(drawn - shipped) == []


#: A custom property a script names in a style it writes, without a fallback.
NAMED_BY_A_SCRIPT = re.compile(r"var\((--[\w-]+)\)")

#: A custom property a script sets on an element itself.
SET_BY_A_SCRIPT = re.compile(r"setProperty\(\s*[\"'](--[\w-]+)[\"']")


def test_every_property_a_script_names_is_declared(build):
    """The kit's scripts write `var(--name)` into the styles they set, where the
    stylesheets never see it. One that nothing declares makes the whole value
    invalid and says nothing, so a slider's knob and ticks would all stand at
    the start of its trough."""
    script = build.script()
    named = set(NAMED_BY_A_SCRIPT.findall(script))
    assert named, "the scripts name no property this can read"

    declared = set(dict(TOKEN.findall(stylesheets(build)))) | set(SET_BY_A_SCRIPT.findall(script))
    assert sorted(named - declared) == []


#: A length counted in a size container's own measure, such as `100cqw`.
CONTAINER_LENGTH = re.compile(r"(?<![\w-])\d*\.?\d+cq(?:w|h|i|b|min|max)\b")


def test_nothing_is_placed_in_a_containers_units(build):
    """The desk is drawn larger with CSS zoom, and WebKit 27.2 puts that zoom
    into a length in container units twice: at 125% a trough 404 px wide
    answers `100cqw` with 505 of the same pixels, where `100%` answers 404. A
    slider's knob placed by such a length stands past the end of its trough at
    every size but 100%. So the stylesheets and the styles the scripts write
    measure in per cent of a box, which zoom reaches once."""
    written = stylesheets(build) + build.script()
    assert "nx-slider" in written, "the kit holds nothing this can read"

    assert CONTAINER_LENGTH.findall(written) == []


#: The rule that lays out the shortcut letter of a menu's entry, by its selector.
SHORTCUT_LETTER = "nx-menu-item .key"

#: The column a menu's shortcut letters stand centered in, and the least
#: distance between an entry's words and that column.
SHORTCUT_COLUMN = "--shortcut-column"
SHORTCUT_GAP = "--shortcut-gap"

#: The body of a `:root` rule, where the kit declares its measures.
ROOT_RULE = re.compile(r":root\s*\{([^}]*)\}")


def declared_by(css, selector):
    """What the rules for exactly one selector declare.

    @param css - Stylesheets without comments.
    @param selector - A rule's whole selector, as the stylesheet writes it.
    @returns dict from each property to its value, empty where no rule has
        that selector.
    """
    found = {}
    for block in css.split("}"):
        head, _, body = block.partition("{")
        if head.strip() != selector:
            continue
        for declaration in body.split(";"):
            name, colon, value = declaration.partition(":")
            if colon:
                found[name.strip()] = value.strip()
    return found


def test_a_menus_shortcut_letters_stand_centered_in_a_column_of_their_own(build):
    """A letter's box that is as wide as its letter and pushed against the
    entry's inside leaves nothing between the words and the letter in the
    entry that decides the menu's width, which reads `About NeXTstation Turbo
    Colora`, and puts every letter's center half its own width before one
    shared right edge. So the box is as wide as the column whatever its letter
    is, centers the letter, and keeps the gap on the side of the words.

    Both lengths are whole pixels in `:root`, because a backend that draws
    the menu itself reads the kit's measures there and reads nothing else."""
    css = stylesheets(build)
    letter = declared_by(css, SHORTCUT_LETTER)
    assert letter, "the stylesheet lays out no shortcut letter this can read"

    assert letter.get("width") == f"var({SHORTCUT_COLUMN})"
    assert letter.get("justify-content") == "center"
    assert letter.get("padding-left") == f"var({SHORTCUT_GAP})"

    measures = dict(TOKEN.findall(" ".join(ROOT_RULE.findall(css))))
    for name in (SHORTCUT_COLUMN, SHORTCUT_GAP):
        pixels = PIXELS.fullmatch(measures.get(name, ""))
        assert pixels and int(pixels.group(1)) > 0, name


def test_menu_separator_uses_the_kits_grays_and_whole_pixels(build):
    css = stylesheets(build)
    tokens = dict(TOKEN.findall(" ".join(ROOT_RULE.findall(css))))
    gap = declared_by(css, "nx-menu-separator")
    assert gap["height"] == "var(--menu-separator-height)"
    assert tokens["--menu-separator-height"] == "4px"
    assert gap["background"] == "var(--menu-separator-face)"

    light, black = (bytes.fromhex(tokens[name][1:]) for name in ("--light", "--black"))
    mixed = bytes(round((9 * a + b) / 10) for a, b in zip(light, black))
    assert tokens["--menu-separator-face"] == "#" + mixed.hex()


def test_every_part_of_the_kit_has_a_source(build):
    """A part named in the table with neither a stylesheet nor a script is a
    line nobody ever sees fail."""
    for name, _, _ in build.KIT_PARTS:
        assert build.source(name, "css") or build.source(name, "js"), name


def test_every_element_it_defines_is_in_its_own_part(build):
    """The definitions are written from the same table that orders the
    sources, so a class named there has to be in the source named beside it."""
    for name, tags, _ in build.KIT_PARTS:
        script = build.source(name, "js")
        for _, class_name in tags:
            assert f"class {class_name} " in script, (name, class_name)


#: What the kit's own scripts build, by the class they put on it. Those are the
#: kit's inner structure rather than names an interface is meant to use.
BUILT_BY_THE_KIT = re.compile(r'class(?:Name)?\s*=\s*"([a-z][a-z0-9 -]*)"')

#: The first thing a rule matches on, which is what decides whether it reaches
#: into somebody else's element or only into its own.
FIRST_OF_A_SELECTOR = re.compile(r"^\s*([.#\w\[][^\s,{>+~]*)", re.M)


def kit_classes():
    """@returns set of every class the kit's scripts put on an element."""
    found = set()
    for source in (KIT).glob("*.js"):
        for names in BUILT_BY_THE_KIT.findall(source.read_text(encoding="utf-8")):
            found.update(names.split())
    return found


def test_the_kit_builds_things_this_can_name():
    """Both tests below pass on an empty set, so this is what says they were
    measuring anything at all."""
    assert len(kit_classes()) > 10
    assert "panel" in kit_classes()


def test_this_interface_names_nothing_the_kit_builds(build):
    """A bare rule for a class the kit puts on its own elements reaches inside
    them. `.panel { padding: 10px }` here, meant for one module of Preferences,
    moved the attention panel's title bar thirteen pixels off its frame, and
    nothing in either file said the two were the same name.

    Only where the rule begins with it. `.module .art` is this interface
    reaching into its own module, which is its business.
    """
    ours = (INTERFACE / "app.css").read_text(encoding="utf-8")
    # The rules alone, so a class named inside a comment or a value is not read
    # as a selector.
    ours = re.sub(r"/\*.*?\*/", "", ours, flags=re.S)

    theirs = kit_classes()
    reaching = set()
    for block in ours.split("}"):
        selector = block.split("{")[0]
        if not selector.strip():
            continue
        for first in FIRST_OF_A_SELECTOR.findall(selector):
            if first.startswith(".") and first[1:] in theirs:
                reaching.add(first)

    assert sorted(reaching) == []


#: One selector of a rule that gives a button its pressed look.
PRESSED_BUTTON = re.compile(r"\bbutton\b[^,{]*:active")


def test_a_disabled_button_never_looks_pressed(build):
    """WebKit and Chromium both match `:active` on a disabled button while the
    mouse is held on it, though no click follows. A pressed look there says the
    button took the click when it did not, so every rule that presses a button
    leaves a disabled one out."""
    pressing = []
    for block in stylesheets(build).split("}"):
        selector = block.split("{")[0]
        pressing += [one.strip() for one in selector.split(",") if PRESSED_BUTTON.search(one)]
    assert pressing, "no rule presses a button this can read"

    assert [one for one in pressing if ":not(:disabled)" not in one] == []


def test_a_tile_that_can_be_carried_carries_a_name():
    """The dock remembers where a tile was put under that tile's name, so one
    without a name goes back to where the markup has it at every reload, and
    nothing says why."""
    markup = (INTERFACE / "index.html").read_text(encoding="utf-8")
    dock = re.search(r"<nx-dock\b[^>]*>(.*?)</nx-dock>", markup, re.S)
    assert dock, "the dock is not in the markup"

    for tile in re.findall(r"<nx-tile\b[^>]*>", dock.group(1), re.S):
        if re.search(r"\bfixed\b", tile):
            continue
        assert re.search(r'\bname="[^"]+"', tile), tile
