"""The document kit is self-contained and cannot take over a page."""

import re
import subprocess
import sys

from conftest import DESIGN, ROOT


def test_document_export(tmp_path):
    command = [sys.executable, str(DESIGN / "embed.py"), str(tmp_path)]
    subprocess.run(command, check=True)
    first = {path.name: path.read_text() for path in tmp_path.iterdir()}
    assert set(first) == {"nextstep.js", "nextstep.css"}
    subprocess.run(command, check=True)
    for name, output in first.items():
        assert output == (tmp_path / name).read_text()
        assert (ROOT / "LICENSE").read_text() in output

    script = first["nextstep.js"]
    assert re.findall(r'customElements.define\("([^"]+)"', script) == [
        "nx-window", "nx-popup", "nx-table"]
    for forbidden in ("localStorage", "contextmenu", "selectstart", "nx-front", "fetch("):
        assert forbidden not in script
    css = first["nextstep.css"].split("*/", 1)[1]
    assert css.count("url(") == css.count("data:image/svg+xml") == 2
    assert "@font-face" not in css
    desktop, mobile = css.split("@media(max-width:767px){")
    for block, size, row, arrow in ((desktop, 17, 28, 10), (mobile, 15, 25, 9)):
        for name, pixels in (("text-size", size), ("row", row), ("branch-size", arrow)):
            assert re.search(rf"--{name}:\s*{pixels}px;", block)
    assert ":nth-child(2n of tr:not([hidden]))" in desktop
    assert "tbody button{min-width:44px;min-height:44px}" in desktop
    for selector in re.findall(r"([^{}]+)\{", desktop + mobile):
        assert selector.strip().startswith(("nx-window[embedded]", ".popup-list[data-nx-embedded]",
                                            ":is(nx-window[embedded]"))
