# Third-party notices

The Face Landmarker model at `apps/web/public/models/face_landmarker.task` is the
float16 task file published by Google for MediaPipe Tasks, fetched from
`https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`.

MediaPipe is licensed under the Apache License, Version 2.0. Landmark index names
in `@gesso/schema` follow `mediapipe/python/solutions/face_mesh_connections.py`
from that project.

The vision WASM runtime under `apps/web/public/wasm/` is copied from the
`@mediapipe/tasks-vision` package, also Apache-2.0.
