"""world_map.py [OUT_DIR]: the two pictures of the map on X (design map-screen, approved 8 Dec 2026): the approved world painting
(board/designs/world-roads/ref/world36-4K.png, 5056 x 3392, card CK-129) reduced to the world page's size, 300 x 204 (6 x 6 cells of
50 x 34; the painting's cells are 842.67 x 565.33, so the reduction squashes it by about 1.3%, accepted in the design), in colour
and in grey (luminance, Rec. 709), as cinderking/data/world.json names them. ImageMagick only; free, no generation.
Writes OUT_DIR/aldermoor.png and OUT_DIR/aldermoor-grey.png (default OUT_DIR: cinderking/assets/world)."""
import os, subprocess, sys

CK = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(CK, 'board', 'designs', 'world-roads', 'ref', 'world36-4K.png')
W, H = 300, 204

def main():
    out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(CK, 'cinderking', 'assets', 'world')
    os.makedirs(out, exist_ok=True)
    colour, grey = os.path.join(out, 'aldermoor.png'), os.path.join(out, 'aldermoor-grey.png')
    # a box filter for the big reduction (every source pixel counts), then a light sharpen so the coast and roads read at 50 x 34
    subprocess.run(['magick', SRC, '-filter', 'Box', '-resize', f'{W}x{H}!', '-unsharp', '0x0.6+0.6+0', '-strip', colour], check=True)
    subprocess.run(['magick', colour, '-colorspace', 'Gray', '-intensity', 'Rec709Luminance', '-strip', grey], check=True)
    for p in (colour, grey):
        print(p, subprocess.run(['magick', 'identify', '-format', '%wx%h', p], capture_output=True, text=True).stdout)

if __name__ == '__main__':
    main()
