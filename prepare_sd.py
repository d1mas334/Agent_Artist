"""Подготовить локальную модель и Windows x64 CPU-сборку для эскиза."""
from hashlib import file_digest
from pathlib import Path
from shutil import copyfileobj
from urllib.request import urlopen
from zipfile import ZipFile

CACHE = Path(__file__).resolve().parent / ".artist-cache"
MODEL = CACHE / "sd_turbo_q4_0.gguf"
CLI = CACHE / "bin" / "sd-cli.exe"


def download(path, url, expected):
    if not path.exists():
        temp = path.with_suffix(".part")
        print("Загрузка", path.name, flush=True)
        with urlopen(url, timeout=90) as response, temp.open("wb") as target:
            copyfileobj(response, target, 1024 * 1024)
    else:
        temp = path
    with temp.open("rb") as source:
        if file_digest(source, "sha256").hexdigest() != expected:
            raise ValueError(f"Контрольная сумма не совпала: {temp}")
    if temp != path:
        temp.replace(path)
    print("SHA-256 проверена", path.name, flush=True)


if __name__ == "__main__":
    CACHE.mkdir(exist_ok=True)
    archive = CACHE / "sd.zip"
    download(archive,
             "https://github.com/leejet/stable-diffusion.cpp/releases/download/"
             "master-1254-25168e5/sd-master-25168e5-bin-win-cpu-x64.zip",
             "ccf45bdcad86a219dc382bec0b161bfde914e953d8bcbb5d9339315d5e78c73a")
    CLI.parent.mkdir(exist_ok=True)
    with ZipFile(archive) as package:
        for item in package.infolist():
            name = Path(item.filename).name
            if name == CLI.name or name.endswith(".dll"):
                with package.open(item) as src, (CLI.parent / name).open("wb") as dst:
                    copyfileobj(src, dst)
    if not CLI.exists():
        raise FileNotFoundError(CLI)
    download(MODEL,
             "https://huggingface.co/samoudi/sd-turbo-gguf/resolve/"
             "0b5ee51e9a43b33b2d32865781719a85a2248c12/sd_turbo_q4_0.gguf",
             "d069ef2b2d3d5c2465662d706c242a1016db56163c109bd7e3008a94cdd00359")
