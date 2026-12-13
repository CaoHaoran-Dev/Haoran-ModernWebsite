# optimize-images.py — 把 public/assets/images 下的 PNG 转成同名 WebP
#
#   python scripts/optimize-images.py            # 只处理缺失/过期的 .webp
#   python scripts/optimize-images.py --force    # 全部重转
#
# 用途：页面里用 <picture> 优先给 WebP（通常能省 60–80% 体积），
# 原始 PNG 保留给 og:image 和极老的浏览器兜底。

from pathlib import Path
import sys

from PIL import Image

# Windows 控制台默认是 GBK，输出 ✓ / → 会炸，先固定成 UTF-8
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except AttributeError:  # pragma: no cover
    pass

ROOT = Path(__file__).resolve().parent.parent
IMAGE_DIR = ROOT / "public" / "assets" / "images"
QUALITY = 85
METHOD = 6  # 0–6，越大压缩越慢但越小


def optimize(source: Path, force: bool) -> tuple[int, int] | None:
    target = source.with_suffix(".webp")
    if target.exists() and not force and target.stat().st_mtime >= source.stat().st_mtime:
        return None

    image = Image.open(source)
    if image.mode not in ("RGB", "RGBA"):
        image = image.convert("RGBA")
    image.save(target, "WEBP", quality=QUALITY, method=METHOD)
    return source.stat().st_size, target.stat().st_size


def main() -> None:
    if not IMAGE_DIR.is_dir():
        print(f"找不到目录：{IMAGE_DIR}")
        sys.exit(1)

    force = "--force" in sys.argv
    saved = 0
    for source in sorted(IMAGE_DIR.glob("*.png")):
        if source.name.startswith("app-icon"):
            continue
        result = optimize(source, force)
        if result is None:
            print(f"· 跳过 {source.name}（已是最新）")
            continue
        before, after = result
        saved += before - after
        print(f"✓ {source.name} → {source.with_suffix('.webp').name}  {before // 1024}KB → {after // 1024}KB")

    print(f"共节省 {saved // 1024}KB")


if __name__ == "__main__":
    main()
