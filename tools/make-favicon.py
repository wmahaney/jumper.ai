"""Draws the John Henry favicon as pixel art and saves it to icons/.

Run from the repo root:  python3 tools/make-favicon.py   (needs Pillow)
Each letter in a grid below is one pixel; the colours match js/render.js.
"""
import os
from PIL import Image

PAL = {
    ".": None,
    "C": "#546e7a",  # railroad cap
    "S": "#cfd8dc",  # cap stripe
    "c": "#37474f",  # cap shadow / brim underside
    "K": "#6b4226",  # skin
    "k": "#4e2f1a",  # skin shadow
    "W": "#ffffff",  # human eye white
    "B": "#1b1b1b",  # pupil / socket
    "P": "#37474f",  # steel eye plate
    "L": "#546e7a",  # plate lower edge
    "R": "#ff1744",  # red lens slit
    "r": "#ffe0e0",  # lens bright centre
    "m": "#3b2314",  # mouth
    "T": "#b5532a",  # rust shirt
    "O": "#5b6236",  # olive overalls
    "Y": "#ffd54f",  # overall button
    "s": "#3e2723",  # sling strap
    "M": "#90a4ae",  # bionic arm
    "H": "#78909c",  # hammer head
    "D": "#455a64",  # hammer striking faces
    "h": "#8d6e63",  # hammer handle
    "#": "#1b1b1b",  # outline
}

ICON16 = [
    "................",
    "DHHHD..CCCCC....",
    "DHHHD.CSCSCSC...",
    "..h...CCCCCCCCCC",
    "..h..cccccccccc.",
    "..h..KKKKKKKKK..",
    ".....KWBKPPPPP..",
    ".....KWBKBRrRR..",
    ".....KKKKLLLLL..",
    ".....KKmmmmKKK..",
    "......KKKKKKK...",
    "..TTTTTsKKKTTT..",
    ".TTOOTTTsOOOMM..",
    ".TOOOOOOOsOOMMM.",
    ".TOOYOOOOOsOMMM.",
    ".TOOOOOOOOOsMMM.",
]

ICON32 = [
    "................................",
    "................................",
    "................................",
    "...............CCCCCCCCCC.......",
    ".............CCSSCCSSCCSSCC.....",
    "............CCCSSCCSSCCSSCCC....",
    "............CCCSSCCSSCCSSCCC....",
    "............CCCSSCCSSCCSSCCCCCCC",
    "............CCCCCCCCCCCCCCCCCCCC",
    "............cccccccccccccccccc..",
    "............KKKKKKKKKKKKKKKKKK..",
    "............KKKKKKKKKKKKKKKKKK..",
    "...........KKKKKKKKKKPPPPPPPPPP.",
    "...........KKWWWBKKKKPPPPPPPPPP.",
    "...........KKWWWBKKKKPBBBBBBBBP.",
    "...........KKWWWBKKKKPRRRRrRRRP.",
    "...........KKKKKKKKKKPBBBBBBBBP.",
    "...........KKKKKKKKKKPPPPPPPPPP.",
    "...........KKKKKKkKKKLLLLLLLLLL.",
    "...........KKKKKKKkKKKKKKKKKKK..",
    "...........KKKKKKKKKKKKKKKKKKK..",
    "...........KKKKKmmmmmmmmKKKKKK..",
    "............KKKKKKKKKKKKKKKKK...",
    ".............kkKKKKKKKKKKKkk....",
    "......TTTTTTTTTsKKKKKKKKTTTTTT..",
    "....TTTTTTTTTTTTsKKKKKTTTTTTTTT.",
    "...TTTTOOOOOTTTTTsTTTTTOOOOMMMMM",
    "..TTTTOOOOOOOOOOOOsOOOOOOOOMMMMM",
    "..TTTTOOOOOOOOOOOOOsOOOOOOOMMMMM",
    "..TTTTOOOYYOOOOOOOOOsOOOOOOMMMMM",
    "..TTTTOOOYYOOOOOOOOOOsOOOOOMMMMM",
    "..TTTTOOOOOOOOOOOOOOOOsOOOOMMMMM",
]


def add_hammer(grid, mid, half_len, thick, handle_end):
    """Lays the T-shaped sledgehammer over the grid: the handle runs down-right from the
    top-left corner toward his back, and the head crosses the top of it at a right angle."""
    rows = [list(r) for r in grid]
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                continue
            along, across = x - y, x + y
            if abs(across - mid) <= thick and abs(along) <= half_len:
                row[x] = "D" if abs(along) > half_len - 2 else "H"
            elif abs(along) <= 1 and mid + thick < across <= handle_end:
                row[x] = "h"
    return ["".join(r) for r in rows]


def draw(grid, scale=1, bg=None):
    h, w = len(grid), len(grid[0])
    for row in grid:
        assert len(row) == w, row
    img = Image.new("RGBA", (w, h), bg or (0, 0, 0, 0))
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            col = PAL[ch]
            if col:
                img.putpixel((x, y), Image.new("RGB", (1, 1), col).getpixel((0, 0)) + (255,))
    if scale != 1:
        img = img.resize((w * scale, h * scale), Image.NEAREST)
    return img


def main():
    out = os.path.join(os.path.dirname(__file__), "..", "icons")
    os.makedirs(out, exist_ok=True)
    icon16 = ICON16  # at 16px a tilted hammer turns to mush, so it stands upright here
    icon32 = add_hammer(ICON32, mid=10, half_len=8, thick=2, handle_end=22)
    draw(icon16).save(os.path.join(out, "favicon-16.png"))
    draw(icon32).save(os.path.join(out, "favicon-32.png"))
    # iPhone/iPad home-screen icon: no transparency allowed, so put him on the sunset orange.
    big = draw(icon32, scale=5, bg=(255, 167, 38, 255))
    tile = Image.new("RGBA", (180, 180), (255, 167, 38, 255))
    tile.alpha_composite(big, (10, 20))
    tile.convert("RGB").save(os.path.join(out, "apple-touch-icon.png"))


if __name__ == "__main__":
    main()
