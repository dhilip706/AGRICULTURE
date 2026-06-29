import time
import serial

from datetime import datetime, timezone
from serial import SerialException
from supabase import create_client

from config import *

# ==========================================
# SUPABASE
# ==========================================

supabase = create_client(
    SUPABASE_URL,
    SUPABASE_KEY
)

# ==========================================
# SERIAL SETTINGS
# ==========================================

ser = None

sensor_data = {
    "soil_moisture": 0,
    "temperature": 27.0,
    "humidity": 60.0,
    "rain_detected": False,
    "tank_level": 0,
    "pump_status": "OFF"
}

last_received = time.time()

# ==========================================
# CONNECT ESP32
# ==========================================

def connect_serial():

    global ser

    while True:

        try:

            ser = serial.Serial(
                SERIAL_PORT,
                BAUD_RATE,
                timeout=1
            )

            time.sleep(2)

            print("\n================================")
            print(" ESP32 CONNECTED")
            print("================================\n")

            return

        except SerialException:

            print("Waiting for ESP32...")
            time.sleep(3)
# ==========================================
# UPDATE SENSOR_DATA TABLE
# ==========================================

def upload_sensor_data():

    try:

        data = {

            "soil_moisture": sensor_data["soil_moisture"],

            "temperature": sensor_data["temperature"],

            "humidity": sensor_data["humidity"],

            "rain_detected": sensor_data["rain_detected"],

            "tank_level": sensor_data["tank_level"],

            "pump_status": sensor_data["pump_status"],

            "device_id": DEVICE_ID

        }

        supabase.table("sensor_data").insert(data).execute()

        print("✅ Sensor Data Uploaded")

    except Exception as e:

        print("Sensor Upload Error :", e)


# ==========================================
# UPDATE SYSTEM STATUS
# ==========================================

def update_system_status(online=True):

    try:

        now = datetime.now(timezone.utc).isoformat()

        status = "online" if online else "offline"

        hardware = [

            ("esp32", "ESP32"),

            ("soil_sensor", "Soil Sensor"),

            ("dht22", "DHT22"),

            ("rain_sensor", "Rain Sensor"),

            ("water_level_sensor", "Water Level Sensor"),

            ("relay", "Relay"),

            ("pump", f"Pump {sensor_data['pump_status']}")

        ]

        for component, message in hardware:

            supabase.table("system_status").upsert({

                "component": component,

                "status": status,

                "message": message,

                "updated_at": now

            }, on_conflict="component").execute()

        # Backend always online

        supabase.table("system_status").upsert({

            "component": "backend",

            "status": "online",

            "message": "Python Backend Running",

            "updated_at": now

        }, on_conflict="component").execute()

        # Database always online

        supabase.table("system_status").upsert({

            "component": "database",

            "status": "online",

            "message": "Supabase Connected",

            "updated_at": now

        }, on_conflict="component").execute()

    except Exception as e:

        print("Status Update Error :", e)
# ==========================================
# START SERIAL CONNECTION
# ==========================================

connect_serial()

# ==========================================
# MAIN LOOP
# ==========================================

while True:

    try:

        line = ser.readline().decode("utf-8").strip()

        # ----------------------------------
        # No Data Received
        # ----------------------------------

        if line == "":

            # If no data for 10 seconds,
            # mark hardware offline

            if time.time() - last_received > 10:

                update_system_status(False)

            continue

        # Data received

        last_received = time.time()

        print(line)

        # ----------------------------------
        # SOIL
        # ----------------------------------

        if line.startswith("SOIL:"):

            sensor_data["soil_moisture"] = float(
                line.split(":")[1]
            )

        # ----------------------------------
        # RAIN
        # ----------------------------------

        elif line.startswith("RAIN:"):

            sensor_data["rain_detected"] = (
                line.split(":")[1] == "YES"
            )

        # ----------------------------------
        # TANK
        # ----------------------------------

        elif line.startswith("TANK:"):

            sensor_data["tank_level"] = float(
                line.split(":")[1]
            )

        # ----------------------------------
        # PUMP
        # ----------------------------------

        elif line.startswith("PUMP:"):

            sensor_data["pump_status"] = (
                line.split(":")[1]
            )

        # ----------------------------------
        # END OF PACKET
        # ----------------------------------

        elif line == "END":

            upload_sensor_data()
            supabase.table("notifications").insert({
    "title": "Pump Started",
    "message": "Irrigation pump is now ON.",
    "type": "info"
}).execute()

            update_system_status(True)

            print("================================")
            print("Upload Complete")
            print("================================")

    except SerialException:

        print("ESP32 Disconnected")

        update_system_status(False)

        time.sleep(2)

        connect_serial()

    except Exception as e:

        print("Error :", e)

        time.sleep(2)
