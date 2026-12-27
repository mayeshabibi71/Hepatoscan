import os
import json
import uuid
import cv2
import numpy as np
import torch
import torch.nn as nn
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import mysql.connector
from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
from openai import OpenAI
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".env"))

BASE_URL = "http://localhost:8000"
UPLOAD_DIR = "uploads"
OUTPUT_DIR = "outputs"
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(OUTPUT_DIR, exist_ok=True)

app = FastAPI(title="AI Tumor Detector API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")
app.mount("/outputs", StaticFiles(directory=OUTPUT_DIR), name="outputs")


def get_db():
    return mysql.connector.connect(
        host="127.0.0.1",
        user="root",
        password="",
        database="ai_tumor_detector",
    )


class MultiScaleBlock(nn.Module):
    def __init__(self, in_c, out_c):
        super().__init__()
        branch_c = out_c // 4
        rem_c = out_c - (branch_c * 3)
        self.b1 = nn.Sequential(nn.Conv2d(in_c, branch_c, 1, bias=False), nn.BatchNorm2d(branch_c), nn.ReLU(True))
        self.b3 = nn.Sequential(nn.Conv2d(in_c, branch_c, 3, padding=1, bias=False), nn.BatchNorm2d(branch_c), nn.ReLU(True))
        self.b5 = nn.Sequential(nn.Conv2d(in_c, branch_c, 3, padding=2, dilation=2, bias=False), nn.BatchNorm2d(branch_c), nn.ReLU(True))
        self.b7 = nn.Sequential(nn.Conv2d(in_c, rem_c, 3, padding=3, dilation=3, bias=False), nn.BatchNorm2d(rem_c), nn.ReLU(True))
        self.fuse = nn.Sequential(nn.Conv2d(out_c, out_c, 1, bias=False), nn.BatchNorm2d(out_c), nn.ReLU(True))

    def forward(self, x):
        return self.fuse(torch.cat([self.b1(x), self.b3(x), self.b5(x), self.b7(x)], dim=1))


class AttentionGate(nn.Module):
    def __init__(self, F_g, F_l, F_int):
        super().__init__()
        self.W_g = nn.Sequential(nn.Conv2d(F_g, F_int, 1, bias=True), nn.BatchNorm2d(F_int))
        self.W_x = nn.Sequential(nn.Conv2d(F_l, F_int, 1, bias=True), nn.BatchNorm2d(F_int))
        self.psi = nn.Sequential(nn.Conv2d(F_int, 1, 1, bias=True), nn.BatchNorm2d(1), nn.Sigmoid())
        self.relu = nn.ReLU(inplace=True)

    def forward(self, g, x):
        return x * self.psi(self.relu(self.W_g(g) + self.W_x(x)))


class MSANet(nn.Module):
    def __init__(self):
        super().__init__()
        self.pool = nn.MaxPool2d(2)
        self.e1 = MultiScaleBlock(1, 32)
        self.e2 = MultiScaleBlock(32, 64)
        self.e3 = MultiScaleBlock(64, 128)
        self.b = MultiScaleBlock(128, 256)
        self.u3 = nn.ConvTranspose2d(256, 128, 2, stride=2)
        self.att3 = AttentionGate(128, 128, 64)
        self.d3 = MultiScaleBlock(256, 128)
        self.u2 = nn.ConvTranspose2d(128, 64, 2, stride=2)
        self.att2 = AttentionGate(64, 64, 32)
        self.d2 = MultiScaleBlock(128, 64)
        self.u1 = nn.ConvTranspose2d(64, 32, 2, stride=2)
        self.att1 = AttentionGate(32, 32, 16)
        self.d1 = MultiScaleBlock(64, 32)
        self.out = nn.Conv2d(32, 1, 1)

    def forward(self, x):
        e1 = self.e1(x)
        e2 = self.e2(self.pool(e1))
        e3 = self.e3(self.pool(e2))
        b = self.b(self.pool(e3))
        g3 = self.u3(b)
        d3 = self.d3(torch.cat([g3, self.att3(g3, e3)], dim=1))
        g2 = self.u2(d3)
        d2 = self.d2(torch.cat([g2, self.att2(g2, e2)], dim=1))
        g1 = self.u1(d2)
        d1 = self.d1(torch.cat([g1, self.att1(g1, e1)], dim=1))
        return self.out(d1)


device = torch.device("cpu")
model = MSANet().to(device)
model.load_state_dict(torch.load("models/msa_net.pth", map_location=device))
model.eval()


def generate_pdf_report(pdf_path, patient_name, category, tumor_pixels, overlay_path):
    c = canvas.Canvas(pdf_path, pagesize=letter)
    c.setFont("Helvetica-Bold", 18)
    c.drawString(50, 740, "AI Liver Tumor Segmentation Report (MSA-Net)")
    c.setFont("Helvetica", 11)
    c.drawString(50, 715, "University of Mianwali - Department of Computer Science & IT")
    c.line(50, 705, 560, 705)

    c.setFont("Helvetica-Bold", 12)
    c.drawString(50, 675, f"Patient Identifier: {patient_name}")
    c.drawString(50, 655, f"Segmentation Status: {'Tumor Detected' if tumor_pixels > 0 else 'No Tumor Detected'}")
    c.drawString(50, 635, f"Tumor Size Category: {category}")
    c.drawString(50, 615, f"Segmented Area (Pixels): {tumor_pixels} px (256x256 resolution)")

    c.drawImage(overlay_path, 50, 340, width=510, height=220, preserveAspectRatio=True)

    c.setFont("Helvetica-Oblique", 9)
    c.drawString(50, 80, "Disclaimer: This system is a computer-aided research and visualization tool, not a clinical diagnosis.")
    c.save()


@app.get("/api/metrics")
def get_metrics():
    with open("models/model_comparison.json", "r") as f:
        return json.load(f)


@app.post("/api/scans", status_code=201)
async def create_scan(scan: UploadFile = File(...), patient_name: str = Form("Anonymous")):
    if scan.content_type not in ("image/jpeg", "image/png"):
        raise HTTPException(status_code=400, detail="Only JPG and PNG CT images are allowed.")

    contents = await scan.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File size must be 5 MB or less.")

    img = cv2.imdecode(np.frombuffer(contents, np.uint8), cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise HTTPException(status_code=400, detail="Could not decode uploaded image.")

    clean_name = patient_name.strip() or "Anonymous"
    uid = str(uuid.uuid4())[:8]
    ext = ".png" if scan.content_type == "image/png" else ".jpg"
    original_filename = f"scan_{uid}{ext}"
    overlay_filename = f"overlay_{uid}.png"
    pdf_filename = f"report_{uid}.pdf"

    with open(os.path.join(UPLOAD_DIR, original_filename), "wb") as f:
        f.write(contents)

    img_resized = cv2.resize(img, (256, 256))
    tensor = torch.tensor(img_resized / 255.0, dtype=torch.float32).unsqueeze(0).unsqueeze(0)
    with torch.no_grad():
        probs = torch.sigmoid(model(tensor))
        mask = (probs > 0.5).squeeze().numpy().astype(np.uint8) * 255

    tumor_pixels = int(np.sum(mask > 0))
    if tumor_pixels == 0:
        category = "No Tumor"
    elif tumor_pixels < 400:
        category = "Small Tumor"
    else:
        category = "Large Tumor"

    overlay_path = os.path.join(OUTPUT_DIR, overlay_filename)
    pdf_path = os.path.join(OUTPUT_DIR, pdf_filename)

    fig, ax = plt.subplots(1, 3, figsize=(12, 4))
    ax[0].imshow(img_resized, cmap="gray")
    ax[0].set_title("Original CT")
    ax[0].axis("off")
    ax[1].imshow(mask, cmap="gray")
    ax[1].set_title("Predicted Mask")
    ax[1].axis("off")
    ax[2].imshow(img_resized, cmap="gray")
    ax[2].imshow(mask, cmap="Reds", alpha=0.45)
    ax[2].set_title("Tumor Overlay")
    ax[2].axis("off")
    plt.tight_layout()
    plt.savefig(overlay_path, dpi=150)
    plt.close(fig)

    generate_pdf_report(pdf_path, clean_name, category, tumor_pixels, overlay_path)

    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO scans
            (patient_name, original_image, overlay_image, pdf_report, tumor_detected, tumor_pixels, tumor_category)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            """,
            (
                clean_name,
                original_filename,
                overlay_filename,
                pdf_filename,
                int(tumor_pixels > 0),
                tumor_pixels,
                category,
            ),
        )
        conn.commit()
        scan_id = cursor.lastrowid
    finally:
        conn.close()

    return {
        "id": scan_id,
        "patient_name": clean_name,
        "tumor_detected": tumor_pixels > 0,
        "tumor_pixels": tumor_pixels,
        "tumor_category": category,
        "original_url": f"{BASE_URL}/uploads/{original_filename}",
        "overlay_url": f"{BASE_URL}/outputs/{overlay_filename}",
        "pdf_url": f"{BASE_URL}/outputs/{pdf_filename}",
    }


@app.get("/api/scans")
def list_scans():
    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM scans ORDER BY created_at DESC")
        rows = cursor.fetchall()
    finally:
        conn.close()

    for row in rows:
        row["tumor_detected"] = bool(row["tumor_detected"])
        row["original_url"] = f"{BASE_URL}/uploads/{row['original_image']}"
        row["overlay_url"] = f"{BASE_URL}/outputs/{row['overlay_image']}"
        row["pdf_url"] = f"{BASE_URL}/outputs/{row['pdf_report']}"
    return rows

@app.get("/api/health")
def health_check():
    conn = get_db()
    try:
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM scans")
        total_scans = cursor.fetchone()[0]
    finally:
        conn.close()
    return {"status": "online", "model": "MSA-Net", "total_scans": total_scans}


@app.delete("/api/scans/{scan_id}")
def delete_scan(scan_id: int):
    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute(
            "SELECT original_image, overlay_image, pdf_report FROM scans WHERE id = %s",
            (scan_id,),
        )
        row = cursor.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Scan record not found.")

        cursor.execute("DELETE FROM scans WHERE id = %s", (scan_id,))
        conn.commit()
    finally:
        conn.close()

    for folder, fname in (
        (UPLOAD_DIR, row["original_image"]),
        (OUTPUT_DIR, row["overlay_image"]),
        (OUTPUT_DIR, row["pdf_report"]),
    ):
        fpath = os.path.join(folder, fname)
        if os.path.exists(fpath):
            os.remove(fpath)

    return {"deleted": True, "id": scan_id}

# @app.post("/api/explain/{scan_id}")
# def explain_scan(scan_id: int):
#     api_key = os.getenv("OPENAI_API_KEY")
#     if not api_key:
#         raise HTTPException(
#             status_code=400,
#             detail="OPENAI_API_KEY is not set in the Backend terminal.",
#         )

#     conn = get_db()
#     try:
#         cursor = conn.cursor(dictionary=True)
#         cursor.execute("SELECT * FROM scans WHERE id = %s", (scan_id,))
#         scan = cursor.fetchone()
#     finally:
#         conn.close()

#     if not scan:
#         raise HTTPException(status_code=404, detail="Scan record not found.")

#     with open("models/model_comparison.json", "r") as f:
#         metrics = json.load(f)

#     client = OpenAI(api_key=api_key)
#     prompt = (
#         f"Explain this research liver CT segmentation result from MSA-Net in 4 short bullet points "
#         f"(plain language, non-diagnostic research tool disclaimer at the end):\n"
#         f"- Patient/Case: {scan['patient_name']}\n"
#         f"- Category: {scan['tumor_category']}\n"
#         f"- Tumor detected: {bool(scan['tumor_detected'])}\n"
#         f"- Segmented area on 256x256 slice: {scan['tumor_pixels']} pixels (small threshold < 400 px)\n"
#         f"- Test-set Small Tumor Dice: MSA-Net {metrics['MSA-Net']['small_dice']}% vs U-Net {metrics['U-Net']['small_dice']}%\n"
#         f"- Test-set Precision: MSA-Net {metrics['MSA-Net']['precision']}% vs U-Net {metrics['U-Net']['precision']}%\n"
#         f"Explain how multi-scale convolutions (1x1, 3x3, dilated 3x3) and skip-connection attention gates shaped this output."
#     )

#     response = client.responses.create(
#         model="gpt-4o-mini",
#         input=prompt,
#     )
#     return {
#         "scan_id": scan_id,
#         "model_used": "gpt-4o-mini",
#         "explanation": response.output_text,
#     }

@app.post("/api/explain/{scan_id}")
def explain_scan(scan_id: int):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=400,
            detail="GEMINI_API_KEY is not set in the Backend terminal.",
        )

    conn = get_db()
    try:
        cursor = conn.cursor(dictionary=True)
        cursor.execute("SELECT * FROM scans WHERE id = %s", (scan_id,))
        scan = cursor.fetchone()
    finally:
        conn.close()

    if not scan:
        raise HTTPException(status_code=404, detail="Scan record not found.")

    with open("models/model_comparison.json", "r") as f:
        metrics = json.load(f)

    client = OpenAI(
        api_key=api_key,
        base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
    )
    prompt = (
        f"Explain this research liver CT segmentation result from MSA-Net in 4 short bullet points "
        f"(plain language, non-diagnostic research tool disclaimer at the end):\n"
        f"- Patient/Case: {scan['patient_name']}\n"
        f"- Category: {scan['tumor_category']}\n"
        f"- Tumor detected: {bool(scan['tumor_detected'])}\n"
        f"- Segmented area on 256x256 slice: {scan['tumor_pixels']} pixels (small threshold < 400 px)\n"
        f"- Test-set Small Tumor Dice: MSA-Net {metrics['MSA-Net']['small_dice']}% vs U-Net {metrics['U-Net']['small_dice']}%\n"
        f"- Test-set Precision: MSA-Net {metrics['MSA-Net']['precision']}% vs U-Net {metrics['U-Net']['precision']}%\n"
        f"Explain how multi-scale convolutions (1x1, 3x3, dilated 3x3) and skip-connection attention gates shaped this output."
    )

    try:
        response = client.chat.completions.create(
            model="gemini-3.5-flash-lite",
            messages=[{"role": "user", "content": prompt}],
        )
    except Exception as e:
        raise HTTPException(
            status_code=502,
            detail=f"Gemini API error: {e}",
        )
    return {
        "scan_id": scan_id,
        "model_used": "gemini-3.5-flash-lite",
        "explanation": response.choices[0].message.content,
    }

