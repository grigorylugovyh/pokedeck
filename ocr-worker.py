# -*- coding: utf-8 -*-
"""Persistent RapidOCR worker. One JSON request per stdin line, one JSON reply per line."""

import json
import sys

def main():
    try:
        from rapidocr_onnxruntime import RapidOCR
    except Exception as err:
        sys.stdout.write(json.dumps({"ok": False, "error": "RapidOCR is unavailable: %s" % err}, ensure_ascii=False) + "\n")
        sys.stdout.flush()
        return

    ocr = RapidOCR()
    sys.stdout.write(json.dumps({"ok": True, "ready": True}, ensure_ascii=False) + "\n")
    sys.stdout.flush()

    for raw in sys.stdin:
        line = raw.strip()
        if not line:
            continue
        try:
            request = json.loads(line)
            path = request.get("path") or ""
            result, _elapsed = ocr(path)
            lines = []
            for item in result or []:
                text = item[1] if len(item) > 1 else ""
                score = item[2] if len(item) > 2 else 0
                try:
                    score = float(score)
                except (TypeError, ValueError):
                    score = 0.0
                if text:
                    lines.append({"text": str(text), "score": score})
            reply = {"ok": True, "lines": lines}
        except Exception as err:
            reply = {"ok": False, "error": str(err), "lines": []}
        sys.stdout.write(json.dumps(reply, ensure_ascii=False) + "\n")
        sys.stdout.flush()


if __name__ == "__main__":
    main()
