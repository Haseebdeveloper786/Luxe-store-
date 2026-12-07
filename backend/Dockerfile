# LUXE backend (FastAPI)
FROM python:3.11-slim

WORKDIR /app

# Install system deps aiosqlite needs and keep the image small
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    && rm -rf /var/lib/apt/lists/*

# Install Python deps first (better layer caching)
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy source
COPY . .

# Runtime dirs
RUN mkdir -p uploads

EXPOSE 8000

# Run on 0.0.0.0 so containers / PaaS can reach it.
# (uvicorn is started by the platform's start command, or:
#   uvicorn app:app --host 0.0.0.0 --port 8000)
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
