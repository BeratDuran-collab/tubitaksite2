"""ElevenLabs ses üretimi. Gizli anahtarlar yalnızca sunucu tarafında okunur."""
from __future__ import annotations

import hashlib
from collections.abc import Mapping
import requests
import streamlit as st

from config import secret, ELEVENLABS_VOICE_ID

FALLBACK_VOICE = "21m00Tcm4TlvDq8ikWAM"
DEFAULT_MODEL = "eleven_multilingual_v2"


def _nested_secret(name: str) -> str:
    """İsteğe bağlı [elevenlabs] TOML bölümünden tek bir alanı alır."""
    try:
        section = st.secrets.get("elevenlabs", {})
        if isinstance(section, Mapping):
            return str(section.get(name, "") or "").strip()
    except Exception:
        pass
    return ""


def _voice_value(primary: str, alias: str, nested: str, default: str = "") -> str:
    return secret(primary) or secret(alias) or _nested_secret(nested) or default


def voice_config() -> dict:
    """V2'de çalışan Secrets adlarını doğrudan destekler; alternatif TOML biçimleri de kabul edilir."""
    key = _voice_value("ELEVENLABS_API_KEY", "ELEVEN_LABS_API_KEY", "api_key")
    voice_id = _voice_value("ELEVENLABS_VOICE_ID", "ELEVEN_LABS_VOICE_ID", "voice_id", ELEVENLABS_VOICE_ID)
    model = _voice_value("ELEVENLABS_MODEL", "ELEVEN_LABS_MODEL", "model", DEFAULT_MODEL)
    return {
        "has_key": bool(key),
        "voice_id": voice_id or FALLBACK_VOICE,
        "has_voice_id": bool(voice_id),
        "model": model,
    }


def _explain(response: requests.Response) -> str:
    try:
        body = response.json()
        detail = body.get("detail", {}) if isinstance(body, dict) else {}
    except (ValueError, TypeError):
        detail = {}
    status = detail.get("status", "") if isinstance(detail, dict) else ""
    message = detail.get("message", "") if isinstance(detail, dict) else str(detail)
    if response.status_code == 401:
        return "ElevenLabs API anahtarı geçersiz veya yetkisiz. ELEVENLABS_API_KEY değerini kontrol edin."
    if response.status_code == 402 or status in ("payment_required", "paid_plan_required"):
        return ("ElevenLabs bu ses için hesap/plan yetkisi vermedi. Hesap kredilerini, aboneliği "
                "ve seçilen sesin API erişimini kontrol edin.")
    if response.status_code == 404 or status == "voice_not_found":
        return "Voice ID bulunamadı. ElevenLabs > Voices bölümünden Voice ID'yi yeniden kopyalayın."
    if response.status_code == 429 or "quota" in str(status).lower():
        return "ElevenLabs istek sınırına veya hesap kullanım kotasına ulaştı."
    return f"ElevenLabs HTTP {response.status_code}: {message or response.text[:180]}"


def _looks_like_mp3(data: bytes) -> bool:
    """ID3 etiketli veya ID3'siz MPEG audio frame başlangıcını tanır."""
    if data.startswith(b"ID3"):
        return True
    return any(data[i] == 0xFF and (data[i + 1] & 0xE0) == 0xE0
               for i in range(min(16, max(0, len(data) - 1))))


@st.cache_data(show_spinner=False, max_entries=48, ttl=24 * 60 * 60)
def _synthesize_cached(text: str, voice_id: str, model: str, key_fingerprint: str) -> bytes:
    """Önbellek anahtarı metin/ses/model/anahtar parmak izine bağlı; ham API anahtarı önbelleğe girmez."""
    del key_fingerprint  # Sadece cache anahtarı olarak kullanılır.
    api_key = _voice_value("ELEVENLABS_API_KEY", "ELEVEN_LABS_API_KEY", "api_key")
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY Secrets içinde tanımlı değil.")
    try:
        response = requests.post(
            f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}",
            params={"output_format": "mp3_44100_64"},
            headers={
                "xi-api-key": api_key,
                "Content-Type": "application/json",
                "Accept": "audio/mpeg",
            },
            json={
                "text": text[:2400],
                "model_id": model,
                "voice_settings": {
                    "stability": 0.5,
                    "similarity_boost": 0.8,
                    "style": 0.2,
                    "use_speaker_boost": True,
                },
            },
            timeout=40,
        )
    except requests.RequestException as exc:
        raise RuntimeError(f"ElevenLabs sunucusuna ulaşılamadı ({type(exc).__name__}).") from exc

    if not response.ok:
        raise RuntimeError(_explain(response))
    audio = response.content or b""
    if not audio:
        raise RuntimeError("ElevenLabs boş ses verisi döndürdü.")
    content_type = str(response.headers.get("Content-Type", "")).lower()
    # ElevenLabs bazen audio/mpeg yerine application/octet-stream döndürebilir.
    # Bu nedenle Content-Type tek başına reddetme ölçütü değildir; MP3 imzası da kontrol edilir.
    if "json" in content_type or (not content_type.startswith("audio/") and not _looks_like_mp3(audio)):
        try:
            preview_obj = response.json()
            preview = str(preview_obj.get("detail", preview_obj))[:180] if isinstance(preview_obj, dict) else str(preview_obj)[:180]
        except (ValueError, TypeError):
            preview = audio[:120].decode("utf-8", errors="replace")
        raise RuntimeError("ElevenLabs ses yerine hata yanıtı döndürdü: " + preview)
    return audio


def synthesize_turkish(text: str) -> bytes:
    """Belirlenmiş ElevenLabs Voice ID ile Türkçe MP3 üretir."""
    clean_text = str(text or "").strip()
    if not clean_text:
        raise RuntimeError("Seslendirme metni boş.")
    cfg = voice_config()
    api_key = _voice_value("ELEVENLABS_API_KEY", "ELEVEN_LABS_API_KEY", "api_key")
    if not api_key:
        raise RuntimeError("ELEVENLABS_API_KEY Secrets içinde tanımlı değil.")
    fingerprint = hashlib.sha256(api_key.encode("utf-8")).hexdigest()
    return _synthesize_cached(clean_text, cfg["voice_id"], cfg["model"], fingerprint)
