import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

supabase = create_client(url, key)

IMAGE_PATH = "animal_images/test.jpg"

with open(IMAGE_PATH, "rb") as f:
    result = supabase.storage.from_("animal-images").upload(
        "test.jpg",
        f,
        {"content-type": "image/jpeg"}
    )

print(result)

public_url = supabase.storage.from_("animal-images").get_public_url("test.jpg")

print("Public URL:")
print(public_url)