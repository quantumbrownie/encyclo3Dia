# The woman's body

Working notes, like the other scripts here. Run them in order after `../parts.py`. They expect the downloads in these places:

- `/tmp/hra/latest.glb` and `/tmp/hra/v1.8.glb`: `https://cdn.humanatlas.io/digital-objects/ref-organ/united-female/<version>/assets/3d-vh-f-united.glb` (v1.10 was the newest on 29 December 2026)
- `/tmp/bp/`: the two BodyParts3D 4.0 folders and lists that `../parts.py` reads, and its `parts.json`

They need numpy, scipy, scikit-image and fast-simplification. `9-pack.py organ` makes one file, without a name it makes them all.
