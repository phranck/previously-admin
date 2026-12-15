"""The six catalogs, held against each other and against the code.

Six files answering the same question drift, and the way they drift is
invisible: a missing entry falls back to English, so the interface goes on
working and one line of it is in the wrong language. Nothing on the screen says
so. These tests are what says so.

They read the sources in `interface/lang/`, whatever shape the catalogs ship
in, and `test_web.py` holds what ships to those sources.
"""

import re

import pytest

from conftest import INTERFACE, LANGUAGES, ROOT, catalogue, page_source

#: What fills a place in a sentence, such as `{machine}`.
PLACE = re.compile(r"\{(\w+)\}")

#: A string asked for by its own name, so `t("info.disk")`. What is built from
#: a value at the moment of asking is caught by each backend's own tests, which
#: come at it from the service's side.
LOOKUP = re.compile(r'\bt\(\s*"([^"]+)"')


@pytest.fixture(scope="module")
def english():
    return catalogue("en")


def test_the_english_catalog_is_not_empty(english):
    """Every test below measures against English, so an English catalog that
    failed to parse would make all of them pass on nothing."""
    assert len(english) > 100


@pytest.mark.parametrize("language", [code for code in LANGUAGES if code != "en"])
def test_every_language_says_everything_english_says(language, english):
    other = catalogue(language)
    missing = sorted(set(english) - set(other))
    spare = sorted(set(other) - set(english))

    assert missing == [], f"{language} is missing these"
    assert spare == [], f"{language} has these and English does not"


@pytest.mark.parametrize("language", [code for code in LANGUAGES if code != "en"])
def test_every_sentence_has_the_same_places(language, english):
    """A place left out of one language drops the number or the name from that
    language alone, which is the kind of fault nobody sees until they read the
    interface in it."""
    other = catalogue(language)
    differ = {
        key: (sorted(PLACE.findall(english[key])), sorted(PLACE.findall(line)))
        for key, line in other.items()
        if key in english
        and sorted(PLACE.findall(english[key])) != sorted(PLACE.findall(line))
    }

    assert differ == {}


def test_the_markup_asks_for_strings_that_exist(english):
    """The interface's own labels, which carry a key and no words at all, so a
    key that is not in the catalog shows on the screen as itself."""
    markup = (INTERFACE / "index.html").read_text(encoding="utf-8")
    wanted = set(re.findall(r'data-t(?:-title)?="([^"]+)"', markup))

    assert sorted(wanted - set(english)) == []


def test_the_page_asks_for_strings_that_exist(english):
    """Every string the page looks up by name. Plurals are asked for without
    their ending, which the browser chooses, so both endings count as the key
    being there."""
    page = page_source()
    plurals = {key.rsplit(".", 1)[0] for key in english if key.endswith((".one", ".other"))}

    missing = [
        key for key in sorted(set(LOOKUP.findall(page)))
        if key not in english and key not in plurals
    ]

    assert missing == []


#: An answer the page finishes off with a value before looking it up, so the
#: catalog holds one sentence per value rather than one for the name. Each is
#: the name and the key of the value that follows it.
BUILT_FROM_A_VALUE = {
    "board.on-its-way": "action",
    "setup.asked": "job",
    "guest.still-shutting-down": "seconds",
    "machine.running": "lines",
    "machine.set-for-next-start": "lines",
    "disk.booting": "lines",
    "disc.inserted": "lines",
    "disc.ejected": "lines",
}


def test_every_answer_built_from_a_value_is_built_in_the_page(english):
    """A name the page looks up whole, where the catalog only holds it with
    something on the end, reaches the screen as `told.setup.asked`. That is
    what somebody saw the first time an installation was asked for."""
    page = page_source()
    said = page[page.index("function say("):page.index("\n}", page.index("function say("))]

    for reason in BUILT_FROM_A_VALUE:
        # Either the page finishes the key off itself, or the catalog answers
        # the bare name. One of the two, for every one of them.
        finished = f'"{reason}"' in said
        assert finished or f"told.{reason}" in english, reason


@pytest.mark.parametrize("language", LANGUAGES)
def test_the_about_panel_says_what_the_license_says(language):
    """Who holds the copyright is stated in `LICENSE`, and a browser cannot
    read that file. So the name is in the catalogs, and this is what stops
    the two drifting apart. The year is the current one, which the panel fills
    in when it opens, so every language has to leave a place for it."""
    licence = (ROOT / "LICENSE").read_text(encoding="utf-8")
    holder = re.search(r"^Copyright \(c\) (\d{4}) (.+)$", licence, re.M)

    assert holder, "LICENSE does not say who holds it"
    words = catalogue(language)

    assert "{year}" in words["about.copyright"], language
    assert "{holder}" in words["about.copyright"], language
    # The name alone, because the panel sets it as the mark is set and the
    # license sets it as a legal document does.
    assert holder.group(2).strip().lower() == words["about.holder"].lower(), language


#: One entry of the main menu, with whatever attributes it carries.
MENU_ITEM = re.compile(r"<nx-menu-item\b([^>]*)>")

#: What an entry says its letter and its words are called.
KEY_OF = re.compile(r'data-t-key="([^"]+)"')
WORDS_OF = re.compile(r'data-t="([^"]+)"')


#: Which application an entry belongs to, or nothing for the workspace's own.
OWNER_OF = re.compile(r'\bfor="([^"]+)"')


def menus():
    """@returns dict of owner to list of (letter key, words key or None).

    The main menu only, and one list per application whose entries live in it.
    A context menu's entries act on what was right clicked, and no key press
    reaches them.

    The main menu is one menu whose contents are replaced, so the letters have
    to be distinct within each application's set rather than across all of
    them: only one set is ever showing.
    """
    markup = (INTERFACE / "index.html").read_text(encoding="utf-8")
    menu = re.search(r'<nx-menu name="menu".*?</nx-menu>', markup, re.S)
    assert menu, "the main menu is not in the markup"

    found = {}
    for attributes in MENU_ITEM.findall(menu.group(0)):
        letter = KEY_OF.search(attributes)
        words = WORDS_OF.search(attributes)
        owner = OWNER_OF.search(attributes)
        assert letter, attributes
        found.setdefault(owner.group(1) if owner else "", []).append(
            (letter.group(1), words.group(1) if words else None))
    return found


def test_the_main_menu_has_entries_to_check():
    assert len(menus()[""]) >= 5
    assert len(menus()) > 1, "no application carries a menu of its own"


@pytest.mark.parametrize("language", LANGUAGES)
def test_no_two_menu_entries_share_a_letter(language):
    """The page acts on the first entry whose letter matches, so a letter used
    twice makes the second entry unreachable and says nothing about it. Within
    one application, because only one application's entries are ever up."""
    words = catalogue(language)
    for owner, entries in menus().items():
        letters = [words[key] for key, _ in entries if key in words]
        assert len(letters) == len(set(letters)), (owner, letters)


@pytest.mark.parametrize("language", LANGUAGES)
def test_the_entry_about_this_machine_carries_a_letter_of_its_own_word(language):
    """Its words are the page's rather than the markup's, because they hold the
    machine's own name, so the test below skips it. This is that check, made
    where the sentence actually is."""
    words = catalogue(language)

    assert words["menu.about.key"] in words["menu.about"].lower(), language


@pytest.mark.parametrize("language", LANGUAGES)
def test_the_entry_about_an_application_carries_a_letter_of_its_own_words(language):
    """Its words are the page's as well, because they hold the application's
    name in words. That name differs from one application to the next, so the
    letter comes from the words around it, which every application shares."""
    words = catalogue(language)
    around = words["menu.about-app"].replace("{app}", "").lower()

    assert words["menu.about-app.key"] in around, language


@pytest.mark.parametrize("language", LANGUAGES)
def test_every_menu_letter_is_in_the_word_beside_it(language):
    """A shortcut whose letter is not in its word is one nobody will guess,
    which is the thing this is for."""
    words = catalogue(language)
    for entries in menus().values():
        for key, shown in entries:
            if shown is None:
                continue
            assert key in words, key
            assert shown in words, shown
            assert words[key].lower() in words[shown].lower(), (
                key, words[key], words[shown])


#: The sentence of a part that unpacks, by key. A backend's own installer says
#: it too, word for word, so it has no place for a rate.
UNPACKING_SENTENCE = "installer.doing.unpacking"

#: The same sentence for a page that knows how fast the part goes, by key.
RATED_SENTENCE = "installer.doing.unpacking.rated"

#: The place the second one leaves for the rate.
RATE_PLACE = "{rate}"


@pytest.mark.parametrize("language", LANGUAGES)
def test_an_unpacking_line_says_its_rate_in_brackets_before_its_full_stop(language):
    """The page says one sentence or the other for the same part, depending on
    whether it knows a rate. So the one with a rate is the one without, with
    the rate in brackets in front of its full stop, and nothing else differs
    between them."""
    words = catalogue(language)
    without = words[UNPACKING_SENTENCE]

    assert without.endswith("."), language
    assert RATE_PLACE not in without, language
    assert words[RATED_SENTENCE] == "%s (%s)." % (without[:-1], RATE_PLACE), language


#: The strings that speak of downloading something, by key: a system, by
#: the Installer, and Previous, by the Update.
DOWNLOAD_KEYS = [
    "button.fetch",
    "ask.fetch.title",
    "installer.doing.fetching",
    "told.setup.asked.fetch",
    "told.setup.cannot-fetch",
    "ask.forget.again",
    "ask.install.system",
    "installer.emulator.what.update",
]

#: What each language says for a download.
DOWNLOAD_WORD = {
    "en": r"download",
    "de": r"download|herunter",
    "sv": r"ladda|laddar|laddas|nedladdning",
    "fr": r"télécharg",
    "it": r"scaric",
    "es": r"descarg",
}

#: What the same job was called before it was called a download.
FETCH_WORD = {
    "en": r"fetch|\bbrings\b",
    "de": r"(?<!herunter)(?<!herunterge)laden\b|\bbringt\b",
    "sv": r"hämt",
    "fr": r"\bapporte\b",
    "it": r"\bporta\b",
    "es": r"\btrae\b",
}


@pytest.mark.parametrize("language", sorted(DOWNLOAD_WORD))
def test_a_download_is_called_a_download(language):
    """Whatever the interface downloads, a system or Previous, it says
    download in each language's words, as the software directory's button
    does."""
    words = catalogue(language)

    for key in DOWNLOAD_KEYS:
        assert re.search(DOWNLOAD_WORD[language], words[key], re.I), (key, words[key])
        assert not re.search(FETCH_WORD[language], words[key], re.I), (key, words[key])


@pytest.mark.parametrize("language", LANGUAGES)
def test_boot_update_failures_have_distinct_local_messages(language, english):
    """The backend supplies the reason dynamically. Neither a raw key nor
    English fallback should obscure whether cleanup also failed."""
    words = catalogue(language)
    keys = ("told.setup.boot-switch-unavailable", "told.setup.boot-cleanup-failed")
    for key in keys:
        line = words[key].strip()
        assert line and key not in line
        assert PLACE.findall(line) == ["name"]
        if language != "en":
            assert line != english[key]
    outcomes = ("told.setup.boot-reverted", "told.setup.boot-repair")
    for key in outcomes:
        assert words[key].strip() and not PLACE.findall(words[key])
        if language != "en":
            assert words[key] != english[key]
    assert "config.txt" in words[outcomes[1]]
    assert len({words[key] for key in keys + outcomes}) == 4
