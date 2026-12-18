import json
import re
from datetime import datetime
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree


FEED_URL = "https://www.youtube.com/feeds/videos.xml?channel_id=UC4kjBPwlUFO4Q9hoIOKcpjw"
NAMESPACES = {
    "atom": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
}


def main():
    with urlopen(FEED_URL, timeout=30) as response:
        feed = ElementTree.parse(response)

    uploads = []
    for entry in feed.findall("atom:entry", NAMESPACES):
        video_id = entry.findtext("yt:videoId", "", NAMESPACES)
        title = entry.findtext("atom:title", "", NAMESPACES)
        published_at = entry.findtext("atom:published", "", NAMESPACES)
        if re.fullmatch(r"[\w-]{11}", video_id) and title and published_at:
            uploads.append({"id": video_id, "title": title, "publishedAt": published_at})

    if not uploads:
        raise RuntimeError("YouTube returned no valid uploads")
    latest = max(uploads, key=lambda upload: datetime.fromisoformat(upload["publishedAt"]))
    target = Path(__file__).resolve().parent.parent / "latest-video.json"
    target.write_text(json.dumps(latest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
