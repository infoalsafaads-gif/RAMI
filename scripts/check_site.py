#!/usr/bin/env python3
"""Dependency-free checks for deployable HTML, links, assets and metadata.

This is a source/build integrity check, not a browser accessibility audit or a
Lighthouse score. Use --strict-seo for the production publishing gate.
"""
from __future__ import annotations

import argparse
import base64
from collections import Counter
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import subprocess
import sys
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET

DOMAIN = "jamalghanem.co"
ORIGIN = f"https://{DOMAIN}"


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.elements = []
        self.ids = Counter()
        self.meta = {}
        self.title = ""
        self.in_title = False
        self.json_ld = []
        self.in_json = False
        self.current_json = ""
        self.in_body = False
        self.in_script = False
        self.in_style = False
        self.body_text = ""
        self.current_select = None
        self.in_option = False
        self.selects = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.elements.append((tag, attrs))
        if tag == "body":
            self.in_body = True
        if tag == "script":
            self.in_script = True
        if tag == "style":
            self.in_style = True
        if tag == "select":
            self.current_select = {"id": attrs.get("id", "(unnamed)"), "values": [], "stray_text": []}
        if tag == "option" and self.current_select is not None:
            self.in_option = True
            self.current_select["values"].append(attrs.get("value"))
        if attrs.get("id"):
            self.ids[attrs["id"]] += 1
        if tag == "meta":
            self.meta[attrs.get("name", attrs.get("property", ""))] = attrs.get("content", "")
        if tag == "title":
            self.in_title = True
        if tag == "script" and attrs.get("type") == "application/ld+json":
            self.in_json = True
            self.current_json = ""

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if tag == "body":
            self.in_body = False
        if tag == "script":
            self.in_script = False
        if tag == "style":
            self.in_style = False
        if tag == "option":
            self.in_option = False
        if tag == "select" and self.current_select is not None:
            self.selects.append(self.current_select)
            self.current_select = None
            self.in_option = False
        if tag == "title":
            self.in_title = False
        if tag == "script" and self.in_json:
            self.json_ld.append(self.current_json)
            self.in_json = False

    def handle_data(self, data):
        if self.in_body and not self.in_script and not self.in_style:
            self.body_text += data + " "
        if self.current_select is not None and not self.in_option and data.strip():
            self.current_select["stray_text"].append(data.strip())
        if self.in_title:
            self.title += data
        if self.in_json:
            self.current_json += data


def check(root: Path, strict_seo: bool = False):
    root = root.resolve()
    errors, warnings = [], []
    pages = {p.name: Page(p) for p in sorted(root.glob("*.html"))}
    counts = Counter(pages=len(pages))

    def error(file, message):
        errors.append(f"{file}: {message}")

    def local_reference(source, value, check_fragment=True):
        if not value or value.startswith(("data:", "tel:", "mailto:", "blob:")):
            return
        try:
            url = urlsplit(value)
        except ValueError:
            error(source.name, f"invalid URL: {value!r}")
            return
        if url.scheme and url.scheme not in {"http", "https"}:
            error(source.name, f"unsafe/unsupported resource scheme: {url.scheme}")
            return
        if url.netloc and url.netloc not in {DOMAIN, f"www.{DOMAIN}"}:
            return
        if url.netloc and url.scheme != "https":
            error(source.name, f"same-site URL must use HTTPS: {value}")
        if url.path.startswith("/"):
            target = root / unquote(url.path.lstrip("/"))
        elif url.path:
            target = source.parent / unquote(url.path)
        else:
            target = source
        target = target.resolve()
        if not target.is_relative_to(root):
            error(source.name, f"resource escapes site root: {value}")
            return
        if target.is_dir():
            target = target / "index.html"
        counts["local_references"] += 1
        if not target.is_file():
            error(source.name, f"missing local resource: {value}")
            return
        if check_fragment and url.fragment and target.suffix == ".html":
            destination = pages.get(target.name) or Page(target)
            if unquote(url.fragment) not in destination.ids:
                error(source.name, f"missing fragment target: {value}")

    if "index.html" not in pages:
        error("site", "index.html is missing")
    cname = root / "CNAME"
    if not cname.is_file() or cname.read_text().strip() != DOMAIN:
        error("CNAME", f"must preserve {DOMAIN}")

    titles, canonicals = [], []
    for name, page in pages.items():
        elements = page.elements
        tags = Counter(tag for tag, _ in elements)
        if not page.title.strip():
            error(name, "missing document title")
        titles.append(page.title.strip())
        if not page.meta.get("description", "").strip():
            error(name, "missing meta description")
        if "width=device-width" not in page.meta.get("viewport", ""):
            error(name, "missing responsive viewport")
        html = next((a for t, a in elements if t == "html"), {})
        if not html.get("lang") or html.get("dir") not in {"rtl", "ltr"}:
            error(name, "document needs explicit language and direction")
        if tags["h1"] != 1 or tags["main"] != 1:
            error(name, "each document needs one main landmark and one h1")
        for identifier, amount in page.ids.items():
            if amount > 1:
                error(name, f"duplicate id: {identifier}")
        for select in page.selects:
            if not select["values"] or select["stray_text"]:
                error(name, f"select {select['id']} has missing options or invalid plain text")
            if select["id"] == "inquiryService" and not {"import", "supply", "hatlo", "retail"}.issubset(set(select["values"])):
                error(name, "the inquiry form must offer all four supported service choices")
        canonical = [a.get("href", "") for t, a in elements if t == "link" and a.get("rel") == "canonical"]
        if name == "404.html":
            if "noindex" not in page.meta.get("robots", ""):
                error(name, "404 must declare noindex")
        else:
            expected = ORIGIN + ("/" if name == "index.html" else "/" + name)
            if canonical != [expected]:
                error(name, f"canonical must be {expected}")
            canonicals.extend(canonical)
            missing = [key for key in ("og:title", "og:description", "og:type", "og:url", "og:image", "twitter:card") if not page.meta.get(key)]
            if missing:
                (errors if strict_seo else warnings).append(f"{name}: missing share metadata: {', '.join(missing)}")
            if page.meta.get("og:url") and page.meta["og:url"] != expected:
                error(name, "og:url and canonical disagree")
            if page.meta.get("og:image"):
                local_reference(page.path, page.meta["og:image"], False)
        csp = next((a.get("content", "") for t, a in elements if t == "meta" and a.get("http-equiv", "").lower() == "content-security-policy"), "")
        if strict_seo and name != "404.html":
            if not page.json_ld:
                error(name, "missing structured data")
            if not csp or "'unsafe-inline'" in csp or "'unsafe-eval'" in csp:
                error(name, "primary pages need a CSP without unsafe-inline or unsafe-eval")
            if page.meta.get("referrer") != "strict-origin-when-cross-origin":
                error(name, "missing explicit cross-origin referrer policy")
        page_links = {attrs.get("href", "") for tag, attrs in elements if tag == "a"}
        visible_text = " ".join(page.body_text.split())
        for block in page.json_ld:
            try:
                value = json.loads(block)
                if not isinstance(value, (dict, list)):
                    raise ValueError("expected object or array")
                counts["json_ld_blocks"] += 1
                if csp:
                    digest = base64.b64encode(hashlib.sha256(block.encode("utf-8")).digest()).decode("ascii")
                    if f"'sha256-{digest}'" not in csp:
                        error(name, "JSON-LD must match its explicit CSP hash")
                    else:
                        counts["csp_hashes"] += 1
                nodes = value.get("@graph", [value]) if isinstance(value, dict) else value
                for node in nodes:
                    if not isinstance(node, dict):
                        continue
                    # This is a company presentation site: no public prices,
                    # reviews, ratings or stock levels have been supplied.
                    if any(key in node for key in ("aggregateRating", "review", "offers", "price", "priceRange")):
                        error(name, "structured data includes unverified pricing or review claims")
                    if node.get("@type") == "WebPage":
                        if node.get("url") not in canonical or node.get("name") != " ".join(page.title.split()):
                            error(name, "WebPage structured data disagrees with page title/canonical")
                    if node.get("@type") in {"Organization", "Brand"}:
                        if node.get("name", "") not in visible_text:
                            error(name, "structured entity name is not supported by visible page text")
                    if node.get("@type") == "Organization":
                        if node.get("telephone") and "tel:" + node["telephone"] not in page_links:
                            error(name, "structured telephone is not present in visible contact links")
                        if node.get("email") and "mailto:" + node["email"] not in page_links:
                            error(name, "structured email is not present in visible contact links")
                        if any(link not in page_links for link in node.get("sameAs", [])):
                            error(name, "structured social profile is not linked on the page")
            except (ValueError, TypeError) as exc:
                error(name, f"invalid JSON-LD: {exc}")
        label_targets = {a.get("for") for t, a in elements if t == "label"}
        for tag, attrs in elements:
            for attribute in ("href", "src", "poster"):
                if attribute in attrs:
                    local_reference(page.path, attrs[attribute])
            if attrs.get("srcset"):
                for candidate in attrs["srcset"].split(","):
                    if candidate.strip():
                        local_reference(page.path, candidate.strip().split()[0], False)
            if attrs.get("target") == "_blank" and "noopener" not in attrs.get("rel", "").split():
                error(name, "new-tab link is missing rel=noopener")
            for attribute in ("aria-labelledby", "aria-describedby", "aria-controls"):
                for target in attrs.get(attribute, "").split():
                    if target not in page.ids:
                        error(name, f"{attribute} refers to missing id: {target}")
            if tag == "img":
                counts["images"] += 1
                if "alt" not in attrs:
                    error(name, f"image lacks alt: {attrs.get('src', '(dynamic)')}")
                if attrs.get("src") and (not attrs.get("width") or not attrs.get("height")):
                    warnings.append(f"{name}: image has no intrinsic dimensions: {attrs['src']}")
            if tag in {"input", "select", "textarea"} and attrs.get("type") not in {"hidden", "submit", "button"}:
                counts["form_controls"] += 1
                if not (attrs.get("aria-label") or attrs.get("aria-labelledby") or attrs.get("id") in label_targets):
                    error(name, f"form control lacks an accessible label: {attrs.get('id', tag)}")
            if tag == "script" and attrs.get("src") and not ("defer" in attrs or "async" in attrs or attrs.get("type") == "module"):
                warnings.append(f"{name}: parser-blocking script: {attrs['src']}")
    if len(titles) != len(set(titles)):
        error("site", "duplicate page titles")
    if len(canonicals) != len(set(canonicals)):
        error("site", "duplicate canonicals")

    # Include nested font stylesheets, so a valid <link> cannot hide a broken
    # relative font URL after the static build copies assets/.
    css_files = sorted(set(root.glob("*.css")) | set((root / "assets").rglob("*.css")))
    for path in css_files:
        for value in re.findall(r"url\(\s*['\"]?([^'\")]+)", path.read_text()):
            local_reference(path, value.strip(), False)
    for path in sorted(root.glob("*.js")):
        result = subprocess.run(["node", "--check", str(path)], capture_output=True, text=True)
        counts["javascript_files"] += 1
        if result.returncode:
            error(path.name, result.stderr.strip())

    sitemap = root / "sitemap.xml"
    if sitemap.is_file():
        try:
            locations = [x.text for x in ET.parse(sitemap).getroot().iter() if x.tag.endswith("}loc")]
            if len(locations) != len(set(locations)):
                error("sitemap.xml", "duplicate URLs")
            for location in locations:
                if not location or not location.startswith(ORIGIN + "/"):
                    error("sitemap.xml", "URL outside canonical origin")
                else:
                    local_reference(sitemap, location)
            expected_locations = {ORIGIN + ("/" if p == "index.html" else "/" + p) for p in pages if p != "404.html" and "noindex" not in pages[p].meta.get("robots", "")}
            if set(locations) != expected_locations:
                error("sitemap.xml", "must list every indexable page exactly once")
            counts["sitemap_urls"] = len(locations)
        except ET.ParseError as exc:
            error("sitemap.xml", f"invalid XML: {exc}")
    elif strict_seo:
        error("sitemap.xml", "missing sitemap")
    robots = root / "robots.txt"
    if robots.is_file():
        content = robots.read_text()
        if f"Sitemap: {ORIGIN}/sitemap.xml" not in content:
            error("robots.txt", "missing canonical sitemap declaration")
        if re.search(r"Disallow:\s*/\s*$", content, re.M):
            error("robots.txt", "blocks the entire website")
    elif strict_seo:
        error("robots.txt", "missing crawler instructions")
    if strict_seo and "404.html" not in pages:
        error("404.html", "missing custom error page")
    return {"passed": not errors, "counts": dict(counts), "errors": errors, "warnings": warnings}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    parser.add_argument("--strict-seo", action="store_true")
    args = parser.parse_args()
    result = check(args.root, args.strict_seo)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0 if result["passed"] else 1


if __name__ == "__main__":
    sys.exit(main())
