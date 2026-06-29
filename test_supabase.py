import os
from supabase import create_client
from dotenv import load_dotenv

# Load .env
load_dotenv()

# Read values
url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

# Connect
supabase = create_client(url, key)

print("✅ Connected Successfully!")

# Test database
response = supabase.table("animal_detections").select("*").limit(1).execute()

print(response)