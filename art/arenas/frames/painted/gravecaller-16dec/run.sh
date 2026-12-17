# final gravecaller candidate
cd /tmp/claude-1000/s/175909133383/scratchpad/repaint
uv run -q --with pillow python build.py gravecaller '{"refs":{"gc-new.png":[144,788]},"cells":{"7":["gc-new.png",926,1844],"8":["gc-new.png",1844,2702]}}'
uv run -q --with pillow python gravecaller/ward.py  # run from gravecaller/ ; then preview.py gravecaller 60 40 7,8
