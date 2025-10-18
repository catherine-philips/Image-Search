import os
import hashlib
import pandas as pd
import requests
from PIL import Image
from io import BytesIO
from pathlib import Path
from dotenv import load_dotenv
from concurrent.futures import ThreadPoolExecutor, as_completed

# Load .env variables
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# Paths
EXCEL_PATH = ROOT_DIR / "data.xlsx"
THUMBNAIL_DIR = ROOT_DIR / "thumbnails"
THUMBNAIL_DIR.mkdir(exist_ok=True)

# Threading config
MAX_WORKERS = 10  # You can increase depending on your internet speed

# Google Drive URL converter
def convert_drive_url_to_direct(drive_url: str) -> str:
    if "drive.google.com" in drive_url:
        if "open?id=" in drive_url:
            file_id = drive_url.split("open?id=")[1]
        elif "/file/d/" in drive_url:
            file_id = drive_url.split("/file/d/")[1].split("/")[0]
        else:
            return drive_url
        return f"https://drive.google.com/uc?export=download&id={file_id}"
    return drive_url

# Image processing
def process_image(url):
    try:
        if not url or url.strip() == '':
            return

        file_hash = hashlib.md5(url.encode('utf-8')).hexdigest()
        thumb_path = THUMBNAIL_DIR / f"{file_hash}.jpg"

        if thumb_path.exists():
            print(f"[SKIP] Thumbnail exists: {thumb_path}")
            return

        direct_url = convert_drive_url_to_direct(url)
        headers = {'User-Agent': 'Mozilla/5.0'}
        response = requests.get(direct_url, headers=headers, timeout=30)

        if response.status_code == 200:
            img = Image.open(BytesIO(response.content))
            img.thumbnail((400, 400))
            img.convert("RGB").save(thumb_path, "JPEG", quality=80)
            print(f"[DONE] Thumbnail saved: {thumb_path}")
        else:
            print(f"[FAIL] Failed to download image: {url}")

    except Exception as e:
        print(f"[ERROR] {url}: {str(e)}")

def main():
    # Load Excel data
    try:
        df = pd.read_excel(EXCEL_PATH, sheet_name='finalTaggedData').fillna('')
    except Exception as e:
        print(f"Failed to read Excel: {str(e)}")
        return

    # Replace 'URL' with your actual column name in Excel
    if 'URL' not in df.columns:
        print("Error: 'URL' column not found in Excel. Please update column name.")
        return

    urls = df['URL'].tolist()

    # Use multithreading for faster downloads
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as executor:
        futures = [executor.submit(process_image, url) for url in urls]
        for _ in as_completed(futures):
            pass  # just wait for all tasks to complete

    print("\n✅ All thumbnails processed.")

if __name__ == "__main__":
    main()
