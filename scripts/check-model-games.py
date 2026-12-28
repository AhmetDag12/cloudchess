"""Match every published score against locally downloaded PGN Mentor player archives."""
from pathlib import Path
import json
import re
import sys
import zipfile

folder = Path(sys.argv[1])
models = Path(__file__).resolve().parents[1] / "web/src/data/models"
archives = {}
count = 0
for course in sorted(models.glob("course_*.json")):
    for game in json.loads(course.read_text(encoding="utf8")):
        name = game["source"].split("/")[-1]
        if name not in archives:
            with zipfile.ZipFile(folder / name) as archive:
                text = archive.read(archive.namelist()[0]).decode("latin1").replace("\r", "")
            archives[name] = re.split(r'(?=^\[Event ")', text, flags=re.M)
        tags = ["White", "Black", "Date", "Site", "Event", "Result", "ECO"]
        headers = [f'[{tag} "{game[tag.lower()]}"]' for tag in tags]
        candidates = [record for record in archives[name] if all(h in record for h in headers)]
        for record in candidates:
            moves = re.sub(r"\d+\.+", "", record.split("\n\n", 1)[1]).split()
            if moves == game["moves"].split() + [game["result"]]:
                count += 1
                break
        else:
            raise ValueError((course.name, headers))
if count != 28:
    raise ValueError(count)
print(f"Matched {count} games against {len(archives)} archives")
