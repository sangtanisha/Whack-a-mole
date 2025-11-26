import { FilesetResolver, HandLandmarker, DrawingUtils } from "@mediapipe/tasks-vision";

export class VisionService {
  private handLandmarker: HandLandmarker | undefined;
  private runningMode: "IMAGE" | "VIDEO" = "VIDEO";
  
  async initialize() {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
    );
    
    this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
        delegate: "GPU"
      },
      runningMode: this.runningMode,
      numHands: 1
    });
  }

  detect(video: HTMLVideoElement) {
    if (!this.handLandmarker) return null;
    const startTimeMs = performance.now();
    const result = this.handLandmarker.detectForVideo(video, startTimeMs);
    return result;
  }
}

export const visionService = new VisionService();

// Helper to determine if a hand is a fist based on landmarks
export function isFist(landmarks: any[]): boolean {
  if (!landmarks || landmarks.length === 0) return false;
  
  // A simple heuristic: check if fingertips are close to the wrist (landmark 0)
  // Landmarks: 8 (Index tip), 12 (Middle tip), 16 (Ring tip), 20 (Pinky tip)
  // Landmark 0 is wrist.
  
  const wrist = landmarks[0];
  const tips = [8, 12, 16, 20];
  const threshold = 0.15; // Tunable value based on normalized coordinate distance

  let foldedFingers = 0;
  
  // Calculate Euclidean distance squared for efficiency
  const distSq = (p1: any, p2: any) => Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2);

  // We check distance from tip to wrist. If it's short, finger is curled.
  // Note: This is a basic check. A robust checker compares tip to MCP joints.
  // Let's compare Tip (8) to PIP (6) vs MCP (5).
  // If Tip is closer to Wrist than PIP, it's curled.
  
  // Index
  if (distSq(landmarks[8], wrist) < distSq(landmarks[5], wrist)) foldedFingers++;
  // Middle
  if (distSq(landmarks[12], wrist) < distSq(landmarks[9], wrist)) foldedFingers++;
  // Ring
  if (distSq(landmarks[16], wrist) < distSq(landmarks[13], wrist)) foldedFingers++;
  // Pinky
  if (distSq(landmarks[20], wrist) < distSq(landmarks[17], wrist)) foldedFingers++;

  return foldedFingers >= 3; // If 3 or more fingers are folded, it's a fist/punch
}