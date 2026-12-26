# -*- coding: utf-8 -*-
"""Persistent RapidOCR worker. One JSON request per stdin line, one JSON reply per line."""

import json
import os
import re
import sys
import tempfile

NUMBER_RE = re.compile(r"\d{1,3}\s*[/／]\s*\d{2,3}")
SET_RE = re.compile(r"CS[A-Z0-9.]{2,10}", re.I)
COPY_RE = re.compile(r"nintendo|creatures|game\s*freak|pok[eé]mon|illus", re.I)
TOP_MARKERS = ("基础", "HP", "Hp", "hp")
BOTTOM_MARKERS = ("弱点", "抗性", "撤退", "全国图鉴")
READABLE_MARKERS = ("基础", "弱点", "抗性", "撤退", "全国图鉴", "宝可梦", "特性", "物品", "支援者")


def reply(payload):
    sys.stdout.write(json.dumps(payload, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def ocr_lines(ocr, path):
    result, _elapsed = ocr(path)
    lines = []
    for item in result or []:
        box = item[0] if len(item) > 0 else None
        text = item[1] if len(item) > 1 else ""
        score = item[2] if len(item) > 2 else 0
        try:
            score = float(score)
        except (TypeError, ValueError):
            score = 0.0
        if text:
            lines.append({"text": str(text), "score": score, "box": box})
    return lines


def public_lines(lines):
    return [{"text": line["text"], "score": line["score"]} for line in lines]


def box_size(box):
    if not box:
        return 0.0, 0.0
    xs = [float(point[0]) for point in box]
    ys = [float(point[1]) for point in box]
    return max(xs) - min(xs), max(ys) - min(ys)


def box_center_y(box, height):
    if not box or not height:
        return 0.5
    ys = [float(point[1]) for point in box]
    return ((min(ys) + max(ys)) / 2.0) / float(height)


def text_axis(lines):
    horiz = 0.0
    vert = 0.0
    for line in lines:
        width, height = box_size(line.get("box"))
        weight = max(width, height) * max(line.get("score") or 0.0, 0.1)
        if width >= height * 1.15:
            horiz += weight
        elif height >= width * 1.15:
            vert += weight
    if horiz + vert <= 0:
        return "unknown"
    if vert > horiz * 1.5 and vert >= 40:
        return "vertical"
    if horiz > vert * 1.5 and horiz >= 40:
        return "horizontal"
    return "unknown"


def layout_score(lines, height):
    score = 0
    votes = 0
    readable = 0
    for line in lines:
        text = line.get("text") or ""
        compact = re.sub(r"\s+", "", text)
        y = box_center_y(line.get("box"), height)
        if NUMBER_RE.search(text) or SET_RE.search(compact):
            votes += 1
            if y >= 0.62:
                score += 2
            elif y <= 0.38:
                score -= 2
        if COPY_RE.search(text):
            votes += 1
            if y >= 0.70:
                score += 2
            elif y <= 0.30:
                score -= 2
        if any(marker in compact for marker in TOP_MARKERS):
            votes += 1
            if y <= 0.28:
                score += 1
            elif y >= 0.72:
                score -= 1
        if any(marker in compact for marker in BOTTOM_MARKERS):
            votes += 1
            if y >= 0.55:
                score += 1
            elif y <= 0.35:
                score -= 1
        if any(marker in compact for marker in READABLE_MARKERS):
            readable += 1
    cjk = sum(1 for line in lines for char in line.get("text") or "" if "\u4e00" <= char <= "\u9fff")
    return {"score": score, "votes": votes, "readable": readable, "cjk": cjk}


def save_image(image, path):
    ext = os.path.splitext(path)[1].lower()
    directory = os.path.dirname(path) or "."
    fd, tmp_path = tempfile.mkstemp(prefix="orient-", suffix=ext or ".jpg", dir=directory)
    os.close(fd)
    try:
        if ext in (".jpg", ".jpeg"):
            image.convert("RGB").save(tmp_path, format="JPEG", quality=95)
        elif ext == ".png":
            image.save(tmp_path, format="PNG")
        elif ext == ".webp":
            image.save(tmp_path, format="WEBP", quality=95)
        elif ext == ".gif":
            image.convert("RGB").save(tmp_path, format="GIF")
        else:
            image.convert("RGB").save(tmp_path, format="JPEG", quality=95)
        os.replace(tmp_path, path)
    except Exception:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
        raise


def rotate_clockwise(image, degrees):
    if degrees == 90:
        return image.rotate(-90, expand=True)
    if degrees == 180:
        return image.rotate(180, expand=True)
    if degrees == 270:
        return image.rotate(90, expand=True)
    return image


def choose_upright(ocr, image, path_hint):
    work_dir = tempfile.mkdtemp(prefix="pokedeck-orient-")
    axis_path = os.path.join(work_dir, "axis.jpg")
    image.convert("RGB").save(axis_path, format="JPEG", quality=90)
    try:
        lines = ocr_lines(ocr, axis_path)
    finally:
        if os.path.exists(axis_path):
            os.remove(axis_path)

    axis = text_axis(lines)
    if axis == "unknown":
        try:
            os.rmdir(work_dir)
        except OSError:
            pass
        return 0, "unknown", lines

    candidates = [0, 180] if axis == "horizontal" else [90, 270]
    scored = []
    for degrees in candidates:
        candidate = rotate_clockwise(image, degrees) if degrees else image
        candidate_path = os.path.join(work_dir, "cand%d.jpg" % degrees)
        candidate.convert("RGB").save(candidate_path, format="JPEG", quality=90)
        try:
            candidate_lines = lines if degrees == 0 else ocr_lines(ocr, candidate_path)
        finally:
            if os.path.exists(candidate_path):
                os.remove(candidate_path)
        metrics = layout_score(candidate_lines, candidate.size[1])
        scored.append((degrees, metrics, candidate_lines))

    try:
        os.rmdir(work_dir)
    except OSError:
        pass

    scored.sort(key=lambda item: (item[1]["score"], item[1]["readable"], item[1]["cjk"]), reverse=True)
    best_degrees, best_metrics, best_lines = scored[0]
    runner_metrics = scored[1][1]
    margin = best_metrics["score"] - runner_metrics["score"]
    confident = best_metrics["votes"] >= 2 and best_metrics["score"] > 0 and margin >= 2
    if not confident:
        return 0, axis, lines
    return best_degrees, axis, best_lines


def orient_photo(ocr, path):
    try:
        from PIL import Image, ImageOps
    except Exception as err:
        return {"ok": False, "rotated": False, "degrees": 0, "error": "Pillow is unavailable: %s" % err}

    if not path or not os.path.exists(path):
        return {"ok": False, "rotated": False, "degrees": 0, "error": "Photo not found"}

    try:
        image = Image.open(path)
        image.load()
        orientation = image.getexif().get(274) if hasattr(image, "getexif") else None
        transposed = ImageOps.exif_transpose(image)
        exif_changed = orientation not in (None, 1) or transposed.size != image.size
        image = transposed.convert("RGB")
    except Exception as err:
        return {"ok": False, "rotated": False, "degrees": 0, "error": str(err)}

    degrees = 0
    reason = "unchanged"
    if ocr is not None:
        try:
            degrees, axis, _lines = choose_upright(ocr, image, path)
            reason = axis
        except Exception as err:
            if exif_changed:
                save_image(image, path)
                return {"ok": True, "rotated": True, "degrees": 0, "exif": True, "error": str(err)}
            return {"ok": False, "rotated": False, "degrees": 0, "error": str(err)}

    if degrees:
        image = rotate_clockwise(image, degrees)

    if degrees or exif_changed:
        save_image(image, path)
        return {"ok": True, "rotated": True, "degrees": degrees, "exif": bool(exif_changed), "reason": reason}
    return {"ok": True, "rotated": False, "degrees": 0, "exif": False, "reason": reason}


def main():
    try:
        from rapidocr_onnxruntime import RapidOCR
    except Exception as err:
        reply({"ok": False, "error": "RapidOCR is unavailable: %s" % err})
        return

    ocr = RapidOCR()
    reply({"ok": True, "ready": True})

    for raw in sys.stdin:
        line = raw.strip()
        if not line:
            continue
        try:
            request = json.loads(line)
            path = request.get("path") or ""
            if request.get("op") == "orient":
                payload = orient_photo(ocr, path)
            else:
                payload = {"ok": True, "lines": public_lines(ocr_lines(ocr, path))}
        except Exception as err:
            payload = {"ok": False, "error": str(err), "lines": []}
        reply(payload)


if __name__ == "__main__":
    main()
