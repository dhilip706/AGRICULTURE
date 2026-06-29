from ultralytics import YOLO
import cv2
import os
import time
from datetime import datetime

# -----------------------
# Load Model
# -----------------------

model = YOLO("yolov8n.pt")

# -----------------------
# Camera
# -----------------------

cap = cv2.VideoCapture(0)

# -----------------------
# Folder
# -----------------------

SAVE_FOLDER = "animal_images"
os.makedirs(SAVE_FOLDER, exist_ok=True)

# -----------------------
# Settings
# -----------------------

CONFIDENCE_THRESHOLD = 0.85
SAVE_INTERVAL = 20  # seconds
BLUR_THRESHOLD = 100

# -----------------------
# Animals
# -----------------------

animal_classes = {
    "bird",
    "cat",
    "dog",
    "horse",
    "sheep",
    "cow"
}

# -----------------------
# Last Save Time
# -----------------------

last_saved = {}

print("GreenFarm AI Started")
print("Press Q to Quit")


def is_blurry(image):
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    value = cv2.Laplacian(gray, cv2.CV_64F).var()
    return value < BLUR_THRESHOLD


while True:

    ret, frame = cap.read()

    if not ret:
        break

    results = model(frame, verbose=False)

    annotated = results[0].plot()

    for result in results:

        for box in result.boxes:

            cls = int(box.cls[0])

            confidence = float(box.conf[0])

            name = model.names[cls]

            if name not in animal_classes:
                continue

            if confidence < CONFIDENCE_THRESHOLD:
                continue

            now = time.time()

            if name in last_saved:

                if now - last_saved[name] < SAVE_INTERVAL:
                    continue

            x1, y1, x2, y2 = map(int, box.xyxy[0])

            crop = frame[y1:y2, x1:x2]

            if crop.size == 0:
                continue

            if is_blurry(crop):
                continue

            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

            filename = os.path.join(
                SAVE_FOLDER,
                f"{name}_{timestamp}.jpg"
            )

            cv2.imwrite(filename, crop)

            last_saved[name] = now

            print("=" * 40)
            print("Animal :", name)
            print("Confidence :", round(confidence * 100, 2), "%")
            print("Saved :", filename)
            print("=" * 40)

    cv2.imshow("GreenFarm Animal Detection", annotated)

    if cv2.waitKey(1) & 0xFF == ord("q"):
        break

cap.release()
cv2.destroyAllWindows()