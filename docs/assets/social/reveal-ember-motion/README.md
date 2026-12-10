# Animated Post Template 2, Ember edge (draft)

LinkedIn video: `muzmesh-reveal-ember.mp4`, 1080x1350, 30 fps, 7 s, silent. Thumbnail: `muzmesh-reveal-ember-cover.png`.

The motion is not part of Brand v2 yet. Copy on the post is the template's example copy.

Editable source: `muzmesh-reveal-ember.html` (plays in a browser). Rebuild from a static reveal post:
`python3 animate.py post.html anim.html`, `python3 frames.py anim.html frames all` (needs playwright and Chrome), then
`ffmpeg -framerate 30 -i frames/f%04d.png -c:v libx264 -crf 16 -pix_fmt yuv420p out.mp4`
