import cv2
import os
import time
from ultralytics import YOLO
from supabase_client import supabase

# -----------------------------
# SETTINGS
# -----------------------------
CONFIDENCE_THRESHOLD = 0.85
VERIFY_TIME = 3        # seconds before capture
COOLDOWN = 30          # seconds before same animal uploads again

TARGETS = {"cow", "bird", "sheep"}

# -----------------------------
# CREATE FOLDER
# -----------------------------
os.makedirs("captures", exist_ok=True)

# -----------------------------
# LOAD MODEL
# -----------------------------
model = YOLO("yolov8n.pt")

cap = cv2.VideoCapture(0)

# Track timers
detection_start = {}
last_upload = {}

while True:

    ret, frame = cap.read()

    if not ret:
        break

    results = model(frame, verbose=False)

    current_labels = set()

    for result in results:

        for box in result.boxes:

            cls = int(box.cls[0])
            label = model.names[cls]
            conf = float(box.conf[0])

            if label not in TARGETS:
                continue

            if conf < CONFIDENCE_THRESHOLD:
                continue

            current_labels.add(label)

            x1, y1, x2, y2 = map(int, box.xyxy[0])

            cv2.rectangle(frame, (x1, y1), (x2, y2), (0,255,0), 2)

            cv2.putText(
                frame,
                f"{label} {conf*100:.1f}%",
                (x1, y1-10),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.7,
                (0,255,0),
                2
            )

            now = time.time()

            if label not in detection_start:
                detection_start[label] = now

            elapsed = now - detection_start[label]

            cv2.putText(
                frame,
                f"Verifying {elapsed:.1f}/3s",
                (x1, y2+25),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.6,
                (0,255,255),
                2
            )

            if elapsed >= VERIFY_TIME:

                if label not in last_upload or now-last_upload[label] > COOLDOWN:

                    filename = f"{label}_{int(now)}.jpg"
                    filepath = os.path.join("captures", filename)

                    cv2.imwrite(filepath, frame)

                    with open(filepath, "rb") as f:
                        supabase.storage.from_("animal-images").upload(
                            filename,
                            f,
                            {"content-type": "image/jpeg"}
                        )

                    image_url = supabase.storage.from_("animal-images").get_public_url(filename)

                    supabase.table("animal_detections").insert({
                        "animal_name": label,
                        "category": "Farm Animal",
                        "confidence": round(conf,3),
                        "image_url": image_url
                    }).execute()

                    print(f"{label} uploaded successfully")

                    last_upload[label] = now

                    detection_start[label] = now

    # Reset verification timer if animal disappears
    for animal in list(detection_start.keys()):
        if animal not in current_labels:
            del detection_start[animal]

    cv2.imshow("GREEN-AI Animal Detection", frame)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()