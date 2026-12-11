"""The interface's version is written once, in `interface/version.js`, and a
tag of this repository names the same version.

A backend pins this repository at a tag and serves what `web/` holds, which is
built from that file. So the number the About panel shows is the tag's only
where the two agree, and this is what holds them to each other.
"""

import pathlib
import re
import subprocess

HERE = pathlib.Path(__file__).resolve().parent.parent

#: The file that holds the version, from the repository's root.
VERSION_PATH = "interface/version.js"

#: How that file writes it, with the version as its one group.
WRITTEN = re.compile(r'^export const INTERFACE_VERSION = "([^"]*)";$', re.M)

#: A release: three numbers without leading zeros.
RELEASE = re.compile(r"^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$")

#: What a tag of this repository puts in front of the version.
TAG_PREFIX = "v"


def written_version(text):
    """@param text - The text of `interface/version.js`.
    @returns str, the version it holds."""
    found = WRITTEN.findall(text)
    assert len(found) == 1, "%s holds %d versions" % (VERSION_PATH, len(found))
    return found[0]


def git(*arguments):
    """@param arguments - What git is asked, in this repository.
    @returns str, what it printed, or None where it failed, as it does outside
      a git checkout."""
    answer = subprocess.run(["git", "-C", str(HERE), *arguments],
                            capture_output=True, text=True, check=False)
    return answer.stdout if answer.returncode == 0 else None


def test_the_version_is_a_release():
    version = written_version((HERE / VERSION_PATH).read_text(encoding="utf-8"))
    assert RELEASE.match(version), version


def test_a_tag_on_this_commit_names_the_version_it_holds():
    """A tag that says another number would pin a backend to an interface
    that calls itself something else. The file is read as the commit holds
    it, so a change not yet committed does not count, and a commit from
    before the file existed holds no version to compare."""
    committed = git("show", "HEAD:" + VERSION_PATH)
    if committed is None:
        return
    version = written_version(committed)
    for tag in (git("tag", "--points-at", "HEAD") or "").split():
        assert tag == TAG_PREFIX + version, (tag, version)
