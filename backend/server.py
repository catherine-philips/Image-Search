from fastapi import FastAPI, APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse, FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from pathlib import Path
from pydantic import BaseModel
from typing import List, Dict, Any
import os
import logging
import requests
from PIL import Image
from io import BytesIO
import hashlib
import json
import time
import pickle
import gspread
from google.oauth2.service_account import Credentials
from datetime import datetime
from fastapi.staticfiles import StaticFiles

# -------------------- Setup ------------------------

ROOT_DIR = Path(__file__).parent
THUMBNAIL_DIR = ROOT_DIR / "thumbnails"
THUMBNAIL_DIR.mkdir(exist_ok=True)
LOG_FILE = ROOT_DIR / "llm_logs.jsonl"
load_dotenv(ROOT_DIR / '.env')
PLAYERS_DIR = ROOT_DIR / "player"
PLAYERS_DIR.mkdir(exist_ok=True)  # Ensure folder exists

# Google Sheets config
SHEET_ID = "1b6wdFmG_rTgLFD6srW-G-lYuQ1Ew8ite_S-fkpXbAG0"
GOOGLE_CREDS_FILE = "credentials.json"
CACHE_FILE = "sheets_cache.pkl"
CACHE_EXPIRY_HOURS = 2

# FastAPI app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Serve static player images
app.mount("/players", StaticFiles(directory=PLAYERS_DIR), name="players")

# -------------------- Data Model ------------------------

class ImageSearchResponse(BaseModel):
    main_data: List[Dict[str, Any]]
    reference_data: Dict[str, List[Dict[str, Any]]]
    total_images: int

class LLMLog(BaseModel):
    apiKey: str
    input: str
    output: str
    tokens: Dict[str, Any]
    timestamp: str

# -------------------- Caching Class ------------------------

class SheetCache:
    def __init__(self, cache_file: str, expiry_hours: int):
        self.cache_file = cache_file
        self.metadata_file = cache_file.replace('.pkl', '_metadata.json')
        self.expiry_seconds = expiry_hours * 3600

    def _get_sheet_metadata(self, client, sheet_id: str, worksheet_names: list) -> Dict[str, Any]:
        sheet = client.open_by_key(sheet_id)
        metadata = {'worksheets': {}}
        for name in worksheet_names:
            try:
                ws = sheet.worksheet(name)
                metadata['worksheets'][name] = {
                    'row_count': ws.row_count,
                    'col_count': ws.col_count
                }
            except:
                metadata['worksheets'][name] = {'row_count': 0, 'col_count': 0}
        return metadata

    def _save_metadata(self, metadata: Dict[str, Any]) -> None:
        with open(self.metadata_file, 'w') as f:
            json.dump(metadata, f)

    def _load_metadata(self) -> Dict[str, Any]:
        if os.path.exists(self.metadata_file):
            with open(self.metadata_file, 'r') as f:
                return json.load(f)
        return {}

    def _has_data_changed(self, old_metadata, new_metadata) -> bool:
        for ws in new_metadata['worksheets']:
            old_ws = old_metadata.get('worksheets', {}).get(ws, {})
            if old_ws.get('row_count') != new_metadata['worksheets'][ws]['row_count']:
                return True
        return False

    def is_cache_valid(self, client, sheet_id: str, worksheet_names: list) -> bool:
        if not os.path.exists(self.cache_file):
            return False
        if (time.time() - os.path.getmtime(self.cache_file)) > self.expiry_seconds:
            return False
        old_metadata = self._load_metadata()
        new_metadata = self._get_sheet_metadata(client, sheet_id, worksheet_names)
        return not self._has_data_changed(old_metadata, new_metadata)

    def load_cache(self):
        with open(self.cache_file, 'rb') as f:
            return pickle.load(f)

    def save_cache(self, data, client, sheet_id: str, worksheet_names: list):
        with open(self.cache_file, 'wb') as f:
            pickle.dump(data, f)
        metadata = self._get_sheet_metadata(client, sheet_id, worksheet_names)
        self._save_metadata(metadata)

# -------------------- Google Sheet Loader ------------------------

def load_sheets_optimized():
    cache = SheetCache(CACHE_FILE, CACHE_EXPIRY_HOURS)
    worksheet_names = ["finalTaggedData", "Players", "Action", "Event", "Mood", "Sublocation"]
    creds = Credentials.from_service_account_file(GOOGLE_CREDS_FILE, scopes=['https://www.googleapis.com/auth/spreadsheets.readonly'])
    client = gspread.authorize(creds)

    try:
        if cache.is_cache_valid(client, SHEET_ID, worksheet_names):
            logging.info("Loading data from cache")
            return cache.load_cache()

        sheet = client.open_by_key(SHEET_ID)
        worksheets = {}
        for name in worksheet_names:
            try:
                ws = sheet.worksheet(name)
                data = ws.get_all_records()
                worksheets[name] = data
                logging.info(f"Loaded {len(data)} records from {name}")
            except:
                worksheets[name] = []

        cache.save_cache(worksheets, client, SHEET_ID, worksheet_names)
        return worksheets
    except Exception as e:
        logging.error(f"Failed to load Google Sheets: {e}")
        try:
            return cache.load_cache()
        except:
            return {name: [] for name in worksheet_names}

# -------------------- API Logic ------------------------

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

@api_router.get("/")
async def root():
    return {"message": "AI Image Search API (Google Sheets Version)"}

@api_router.get("/images/data", response_model=ImageSearchResponse)
async def get_image_data():
    data = load_sheets_optimized()
    main_data = data.get("finalTaggedData", [])
    reference_data = {
        'players': data.get("Players", []),
        'action': data.get("Action", []),
        'event': data.get("Event", []),
        'mood': data.get("Mood", []),
        'sublocation': data.get("Sublocation", [])
    }
    return ImageSearchResponse(main_data=main_data, reference_data=reference_data, total_images=len(main_data))

# -------------------- Player JSON API ------------------------

@api_router.get("/players")
async def list_players():
    players = []
    for file_path in sorted(PLAYERS_DIR.glob("*")):
        if file_path.suffix.lower() in [".jpg", ".jpeg", ".png", ".webp"]:
            # Format player name: replace underscores/dashes with space, capitalize words
            formatted_name = " ".join([w.capitalize() for w in file_path.stem.replace("_", " ").replace("-", " ").split()])
            players.append({
                "name": formatted_name,
                "image": f"/players/{file_path.name}"
            })
    return {"players": players}

# -------------------- Thumbnail API ------------------------

@api_router.get("/thumbnail")
async def thumbnail(url: str):
    try:
        file_hash = hashlib.md5(url.encode('utf-8')).hexdigest()
        thumb_path = THUMBNAIL_DIR / f"{file_hash}.jpg"
        if thumb_path.exists():
            return FileResponse(thumb_path, media_type="image/jpeg")

        direct_url = convert_drive_url_to_direct(url)
        headers = {'User-Agent': 'Mozilla/5.0'}
        response = requests.get(direct_url, headers=headers, timeout=30)

        if response.status_code == 200:
            img = Image.open(BytesIO(response.content))
            img.thumbnail((400, 400))
            img.convert("RGB").save(thumb_path, "JPEG", quality=80)
            return FileResponse(thumb_path, media_type="image/jpeg")
        else:
            raise HTTPException(status_code=404, detail="Image not found")
    except Exception as e:
        logging.error(f"Thumbnail error: {str(e)}")
        raise HTTPException(status_code=500, detail="Error generating thumbnail")

# -------------------- Face Crop API ------------------------

@api_router.get("/face-crop")
async def face_crop(url: str, player: str = None):
    try:
        file_hash = hashlib.md5(f"{url}_{player}".encode('utf-8')).hexdigest()
        face_crop_path = THUMBNAIL_DIR / f"face_crop_{file_hash}.jpg"
        
        if face_crop_path.exists():
            return FileResponse(face_crop_path, media_type="image/jpeg")

        direct_url = convert_drive_url_to_direct(url)
        headers = {'User-Agent': 'Mozilla/5.0'}
        response = requests.get(direct_url, headers=headers, timeout=30)

        if response.status_code == 200:
            img = Image.open(BytesIO(response.content))
            width, height = img.size
            size = min(width, height)
            left = (width - size) // 2
            top = (height - size) // 2
            right = left + size
            bottom = top + size
            
            cropped_img = img.crop((left, top, right, bottom))
            cropped_img.thumbnail((300, 300))
            cropped_img.convert("RGB").save(face_crop_path, "JPEG", quality=90)
            return FileResponse(face_crop_path, media_type="image/jpeg")
        else:
            raise HTTPException(status_code=404, detail="Image not found")
    except Exception as e:
        logging.error(f"Face crop error: {str(e)}")
        raise HTTPException(status_code=500, detail="Error generating face crop")

# -------------------- New API Endpoint for LLM Logging ------------------------

@api_router.post("/log-llm")
async def log_llm(log: LLMLog):
    try:
        log_entry = {
            "timestamp": log.timestamp or datetime.utcnow().isoformat(),
            "apiKey": log.apiKey,
            "input": log.input,
            "output": log.output,
            "tokens": log.tokens,
        }
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write(json.dumps(log_entry) + "\n")
        return {"status": "logged"}
    except Exception as e:
        logging.error(f"Failed to log LLM entry: {e}")
        raise HTTPException(status_code=500, detail="Failed to log LLM data")

# -------------------- App Config ------------------------

app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
