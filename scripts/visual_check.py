"""Capture public entry screens on the local demo. No saved credentials."""
from pathlib import Path
from tempfile import mkdtemp
from playwright.sync_api import sync_playwright, Error

targets = [
    ("resident", 8081, [(360, 800), (390, 844)]),
    ("driver", 8082, [(320, 568), (390, 844)]),
    ("council", 3000, [(390, 844), (1024, 768), (1366, 768)]),
]


def run():
    output = Path(mkdtemp(prefix="cleenfleet-visual-"))
    print("Screenshots", output, flush=True)
    failures = 0
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        for name, port, sizes in targets:
            for width, height in sizes:
                label = f"{name}-{width}x{height}"
                page = browser.new_page(viewport={"width": width, "height": height})
                errors = []
                page.on("pageerror", lambda err: errors.append(str(err)[:120]))
                try:
                    response = page.goto(f"http://localhost:{port}/", timeout=20000)
                    if not response or not response.ok:
                        errors.append("Entry page HTTP error")
                    page.wait_for_function(
                        "document.body.innerText.trim().length > 15", timeout=12000
                    )
                    page.evaluate("document.fonts.ready")
                    page.wait_for_timeout(1200)  # Allow splash transitions to finish.
                    overflow = page.evaluate(
                        "document.documentElement.scrollWidth - window.innerWidth"
                    )
                    if overflow > 1:
                        errors.append(f"Horizontal overflow {overflow}px")
                    page.screenshot(path=output / f"{label}.png", animations="disabled")
                except Error as exc:
                    errors.append(str(exc).splitlines()[0])
                finally:
                    page.close()
                print(label, errors or "Captured. Review visually.")
                failures += bool(errors)
        browser.close()
    return int(failures > 0)


if __name__ == "__main__":
    raise SystemExit(run())
