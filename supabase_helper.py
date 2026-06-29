import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)


def upload_animal(image_path, animal_name, confidence):

    filename = os.path.basename(image_path)

    # Upload Image
    with open(image_path, "rb") as f:

        supabase.storage.from_("animal-images").upload(
            filename,
            f,
            {"content-type": "image/jpeg"}
        )

    # Get Public URL
    public_url = supabase.storage.from_("animal-images").get_public_url(filename)

    # Insert Database Record
    supabase.table("animal_detections").insert({

        "animal_name": animal_name,

        "confidence": float(confidence),

        "image_url": public_url,

        "category": "Wild Animal"

    }).execute()

    print("✅ Uploaded to Supabase")