# MuzMesh ember icon, animated

Concept, not yet an approved brand asset. Brand v2 (Ember edge look).

- Source image: `muzmesh-icon-ember@2x.png` (1254 x 1254). Frame 0 of the video is this image, untouched.
- Video: `muzmesh-icon-ember-animated.mp4`, 6 s loop, 30 fps, 1254 x 1254, no audio.
- Motion: rising flame-like curtain (travelling waves), rim breathe, a glance to the right, one double blink.
- Rebuild: `python3 muzmesh-icon-ember-animated.py <source.png> <frames_dir>` (needs Pillow and numpy), then
  `ffmpeg -framerate 30 -i <frames_dir>/f%04d.png -c:v libx264 -crf 12 -pix_fmt yuv420p out.mp4`.
