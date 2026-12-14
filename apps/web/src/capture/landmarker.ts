import { FACE_LANDMARK_COUNT, type ImagePoint } from "@gesso/schema";
import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";

let pending: Promise<FaceLandmarker> | null = null;

async function create(delegate: "GPU" | "CPU"): Promise<FaceLandmarker> {
  const files = await FilesetResolver.forVisionTasks("/wasm");
  return FaceLandmarker.createFromOptions(files, {
    runningMode: "IMAGE",
    numFaces: 1,
    baseOptions: {
      modelAssetPath: "/models/face_landmarker.task",
      delegate,
    },
  });
}

export function loadLandmarker(): Promise<FaceLandmarker> {
  if (!pending) {
    pending = create("GPU").catch(() => create("CPU")).catch((error: unknown) => {
      pending = null;
      throw error;
    });
  }
  return pending;
}

export async function detectFace(image: HTMLImageElement): Promise<ImagePoint[] | null> {
  const landmarker = await loadLandmarker();
  const face = landmarker.detect(image).faceLandmarks[0];
  if (!face || face.length !== FACE_LANDMARK_COUNT) return null;
  return face.map((point) => ({
    x: point.x * image.naturalWidth,
    y: point.y * image.naturalHeight,
  }));
}

export function readImage(blob: Blob): Promise<{ image: HTMLImageElement; url: string }> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => resolve({ image, url });
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image."));
    };
    image.src = url;
  });
}

export async function captureFrame(facingMode: "user" | "environment"): Promise<Blob> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("This browser has no camera API. Use the file button instead.");
  }
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode, width: { ideal: 1280 }, height: { ideal: 1700 } },
  });
  try {
    const video = document.createElement("video");
    video.playsInline = true;
    video.muted = true;
    video.srcObject = stream;
    await video.play();
    if (video.videoWidth === 0) {
      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => resolve();
      });
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const context = canvas.getContext("2d");
    if (!context || canvas.width === 0) throw new Error("Could not read the camera frame.");
    context.drawImage(video, 0, 0);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.92));
    if (!blob) throw new Error("Could not save the camera frame.");
    return blob;
  } finally {
    for (const track of stream.getTracks()) track.stop();
  }
}
