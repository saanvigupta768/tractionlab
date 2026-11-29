import urllib.parse
from typing import Dict, Any, List

def generate_video_assets(app: Dict[str, Any]) -> Dict[str, Any]:
    """
    Generates a 3-scene cinematic photorealistic vertical video storyboard
    tailored specifically to the app's category, name, and value proposition.
    Uses ultra-detailed generative prompts for 9:16 vertical reels.
    """
    app_name = app.get("name", "Vibe App")
    category = app.get("category", "Productivity & SaaS")
    summary = app.get("summary", "Autonomous workflow engine")
    target_user = app.get("target_user", "Founders and operators")
    features = app.get("features", ["Instant automated sync", "Deterministic privacy"])
    price = app.get("price", 499)

    feat_1 = features[0] if len(features) > 0 else "Instant Setup"
    feat_2 = features[1] if len(features) > 1 else "Zero Manual Friction"

    # Seed for deterministic visual generation
    safe_seed = abs(hash(app_name)) % 100000

    def make_prompt(scene_description: str) -> str:
        full_prompt = (
            f"photorealistic 8k cinematic vertical 9:16, {scene_description}, "
            f"ultra high detail, modern luxury tech aesthetic, Hasselblad H6D camera, "
            f"cinematic ambient warm light, 4k 60fps editorial, shallow depth of field"
        )
        encoded = urllib.parse.quote(full_prompt)
        return f"https://image.pollinations.ai/prompt/{encoded}?width=1080&height=1920&seed={safe_seed}&nologo=true"

    # Scene 1: The Problem / The Viral Hook
    scene1_prompt = f"modern executive frustrated with manual computer tasks in luxury architectural office, soft cinematic lighting, tech startup context, {category}"
    # Scene 2: The Breakthrough / Autonomous Machine
    scene2_prompt = f"sleek minimalist laptop displaying futuristic AI software interface with glowing data graphs, clean modern desk, beautiful plant, warm sunlight"
    # Scene 3: The Triumph & High-Stakes Result
    scene3_prompt = f"confident young tech founder smiling looking out of high-rise glass window at sunrise, cinematic rim light, success and optimism"

    scenes = [
        {
            "id": 1,
            "timestamp": "0.0s - 5.0s",
            "time_range": [0, 5],
            "phase": "VIRAL HOOK",
            "headline": f"Still doing manual {category.lower()} in 2026?",
            "subheadline": f"How to eliminate 15+ hours of repetitive work for {target_user.lower()}.",
            "badge": "POV: THE MANUAL ERA IS OVER",
            "camera_movement": "Slow cinematic push-in (Ken Burns Zoom)",
            "visual_url": make_prompt(scene1_prompt),
            "audio_track": "Deep ambient techno bassline with heartbeat riser",
        },
        {
            "id": 2,
            "timestamp": "5.0s - 10.0s",
            "time_range": [5, 10],
            "phase": "PRODUCT REVEAL",
            "headline": f"Meet {app_name}.",
            "subheadline": summary,
            "badge": f"AUTONOMOUS {feat_1.upper()}",
            "camera_movement": "Smooth lateral tracking across interface",
            "visual_url": make_prompt(scene2_prompt),
            "audio_track": "Crisp futuristic synthesizer chime & electronic pulse",
        },
        {
            "id": 3,
            "timestamp": "10.0s - 15.0s",
            "time_range": [10, 15],
            "phase": "LAUNCH PRE-ORDER",
            "headline": f"Pre-order now at ₹{price}/mo",
            "subheadline": f"Early access tier open. 95% Wilson verified demand score.",
            "badge": "LIMITED FOUNDER TIER",
            "camera_movement": "Dynamic reveal with golden ambient light sweep",
            "visual_url": make_prompt(scene3_prompt),
            "audio_track": "Triumphant electronic crescendo & bass drop",
        },
    ]

    return {
        "app_id": str(app.get("id", "")),
        "app_name": app_name,
        "aspect_ratio": "9:16",
        "duration": 15,
        "fps": 60,
        "style": "Hasselblad 4K Vertical Commercial",
        "soundtrack_title": f"Original Sound — {app_name} Launch Mix",
        "scenes": scenes,
        "editorial_still": make_prompt(f"ultra luxury editorial portrait of modern professional with sleek tech tablet, soft daylight, {app_name} launch poster"),
    }
